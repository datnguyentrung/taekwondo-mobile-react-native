import { z } from 'zod';

import {
  COMPONENT_TYPES,
  type InteractionEventType,
  type UiMessage,
  type UiNode,
} from './types';

export const TBOT_CATALOG_ID =
  'https://taeklink.vn/a2ui/catalogs/tbot-generative-ui/v2/catalog.json';

const schema = z.object({
  version: z.literal('1.0'),
  createSurface: z.object({
    surfaceId: z.string().min(1).max(200),
    catalogId: z.literal(TBOT_CATALOG_ID),
    components: z
      .array(
        z
          .object({
            id: z.string().min(1).max(200),
            component: z.enum(COMPONENT_TYPES),
          })
          .passthrough(),
      )
      .min(1)
      .max(120),
    dataModel: z.record(z.string(), z.unknown()).optional(),
  }),
});

const unsafe = new Set(['__proto__', 'constructor', 'prototype']);
const own = (o: object, k: string) =>
  Object.prototype.hasOwnProperty.call(o, k);

// Chỉ các container này mới nhận child component IDs qua children/child theo catalog.json.
const CONTAINER_CHILDREN_KEYS = new Set(['children', 'child']);
const LEGACY_CHILD_KEYS = new Set(['fields']);

export function resolvePointer(data: unknown, pointer: string): unknown {
  if (pointer === '') return data;
  if (!pointer.startsWith('/')) return undefined;
  return pointer
    .slice(1)
    .split('/')
    .reduce<unknown>((v, t) => {
      const k = t.replace(/~1/g, '/').replace(/~0/g, '~');
      return v && typeof v === 'object' && !unsafe.has(k) && own(v, k)
        ? (v as Record<string, unknown>)[k]
        : undefined;
    }, data);
}

function resolve(value: unknown, data: unknown, depth = 0): unknown {
  if (depth > 24) return undefined;
  if (Array.isArray(value)) return value.map((v) => resolve(v, data, depth + 1));
  if (value && typeof value === 'object') {
    const r = value as Record<string, unknown>;
    if (Object.keys(r).length === 1 && typeof r['@path'] === 'string') {
      return resolvePointer(data, r['@path']);
    }
    return Object.fromEntries(
      Object.entries(r)
        .filter(([k]) => !unsafe.has(k))
        .map(([k, v]) => [k, resolve(v, data, depth + 1)]),
    );
  }
  return value;
}

type ResolvedEventMeta = {
  name: string;
  userMessage?: string;
  context?: Record<string, unknown>;
};

function extractEvent(candidate: unknown): ResolvedEventMeta | undefined {
  if (!candidate || typeof candidate !== 'object') return undefined;
  const rec = candidate as Record<string, unknown>;
  const event = rec.event;
  if (
    event &&
    typeof event === 'object' &&
    typeof (event as Record<string, unknown>).name === 'string'
  ) {
    const ev = event as Record<string, unknown>;
    return {
      name: String(ev.name),
      userMessage:
        typeof ev.userMessage === 'string' ? ev.userMessage : undefined,
      context:
        ev.context && typeof ev.context === 'object' && !Array.isArray(ev.context)
          ? (ev.context as Record<string, unknown>)
          : undefined,
    };
  }
  return undefined;
}

/** Phân giải action metadata theo từng loại sự kiện thay vì gộp chung một action đầu tiên. */
function resolveActionsByEvent(
  p: Record<string, unknown>,
): Partial<Record<InteractionEventType, ResolvedEventMeta>> {
  const generic = extractEvent(p.action) ?? extractEvent(p) ?? extractEvent(p.onAction);
  const map: Partial<Record<InteractionEventType, ResolvedEventMeta>> = {};

  const pick = (candidates: unknown[]): ResolvedEventMeta | undefined => {
    for (const c of candidates) {
      const ev = extractEvent(c);
      if (ev) return ev;
    }
    return undefined;
  };

  const clickEv = pick([p.onClick, p.clickAction, p.onPress, generic]);
  if (clickEv) map.click = clickEv;

  const submitEv = pick([p.onSubmit, p.submitAction, generic]);
  if (submitEv) map.submit = submitEv;

  const selectEv = pick([p.onSelect, generic]);
  if (selectEv) map.select = selectEv;

  const changeEv = pick([p.onChange, generic]);
  if (changeEv) map.change = changeEv;

  const confirmEv = pick([p.onConfirm, p.confirmAction, generic]);
  if (confirmEv) map.confirm = confirmEv;

  // Cancel không fallback sang confirmAction hoặc generic action để tránh xác nhận nhầm.
  const cancelEv = pick([p.onCancel, p.cancelAction]);
  if (cancelEv) map.cancel = cancelEv;

  const uploadEv = pick([p.onUpload, generic]);
  if (uploadEv) map.upload = uploadEv;

  const feedbackEv = pick([p.onFeedback, generic]);
  if (feedbackEv) map.feedback = feedbackEv;

  return map;
}

function devWarn(message: string) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[A2UI Adapter] ${message}`);
  }
}

export function adaptA2uiMessages(
  messages: Record<string, unknown>[],
  messageId: string,
): UiMessage[] {
  return messages.flatMap((raw) => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      devWarn(
        `Invalid A2UI surface payload for message ${messageId}: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
      );
      return [];
    }
    const { surfaceId, components, dataModel = {} } = parsed.data.createSurface;
    const byId = new Map(components.map((c) => [c.id, c]));
    if (byId.size !== components.length) {
      devWarn(`Duplicate component IDs detected in surface ${surfaceId}`);
      return [];
    }

    const visiting = new Set<string>();
    let budget = 500;

    function build(id: string, depth = 0): UiNode | null {
      if (depth > 12 || visiting.has(id) || --budget < 0) return null;
      const source = byId.get(id);
      if (!source) return null;
      visiting.add(id);
      const props: Record<string, unknown> = {};
      const childIds: string[] = [];

      for (const [key, rawValue] of Object.entries(source)) {
        if (
          key === 'id' ||
          key === 'component' ||
          key.startsWith('@') ||
          key.startsWith('__a2ui') ||
          unsafe.has(key)
        ) {
          continue;
        }
        const value = resolve(rawValue, dataModel);
        const isRef = (v: unknown): v is string =>
          typeof v === 'string' && byId.has(v);

        if (CONTAINER_CHILDREN_KEYS.has(key) || LEGACY_CHILD_KEYS.has(key)) {
          if (isRef(value)) {
            childIds.push(value);
            continue;
          }
          if (Array.isArray(value) && value.length && value.every(isRef)) {
            childIds.push(...value);
            continue;
          }
        }
        props[key] = value;
      }

      const binding = source.value;
      if (binding && typeof binding === 'object' && !Array.isArray(binding)) {
        const pointer = (binding as Record<string, unknown>)['@path'];
        if (typeof pointer === 'string' && pointer.startsWith('/form/')) {
          props.name = pointer.slice('/form/'.length);
        }
      }
      const actionsByEvent = resolveActionsByEvent(props);
      const fallbackAction =
        actionsByEvent.click ??
        actionsByEvent.submit ??
        actionsByEvent.select ??
        actionsByEvent.confirm ??
        actionsByEvent.change ??
        actionsByEvent.upload ??
        actionsByEvent.feedback ??
        actionsByEvent.cancel;

      props.__a2uiSurfaceId = surfaceId;
      props.__a2uiActionsByEvent = actionsByEvent;
      if (fallbackAction) {
        props.__a2uiActionName = fallbackAction.name;
        props.__a2uiUserMessage = fallbackAction.userMessage;
        props.__a2uiActionContext = fallbackAction.context;
      }

      const children = [...new Set(childIds)]
        .map((c) => build(c, depth + 1))
        .filter((c): c is UiNode => c !== null);

      visiting.delete(id);
      return {
        id,
        type: source.component,
        props,
        children: children.length ? children : undefined,
      };
    }

    const root = build('root');
    if (!root) {
      devWarn(`Missing or invalid root component in surface ${surfaceId}`);
      return [];
    }
    return [
      {
        messageId: `${messageId}:${surfaceId}`,
        role: 'assistant',
        schemaVersion: '1.0',
        content: [root],
      },
    ];
  });
}
