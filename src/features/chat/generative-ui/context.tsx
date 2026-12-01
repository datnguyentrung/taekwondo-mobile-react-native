import React from 'react';
import type { UiNode, UiValue, InteractionEvent, InteractionEventType } from './types';
import { initialValue, record, str, flag } from './utils';
export type NativeRequest = {
    kind: 'file' | 'image';
    node: UiNode;
};
export type Capabilities = {
    pickFile?: (request: NativeRequest) => Promise<UiValue | undefined>;
    renderVideo?: (node: UiNode) => React.ReactNode;
    renderAudio?: (node: UiNode) => React.ReactNode;
    renderMap?: (node: UiNode) => React.ReactNode;
    renderMarkdown?: (text: string) => React.ReactNode;
};
export type Runtime = {
    messageId: string;
    surfaceId?: string;
    values: Record<string, UiValue>;
    errors: Record<string, string>;
    setValue: (id: string, value: UiValue) => void;
    setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    dispatch: (node: UiNode, event: InteractionEventType, value: UiValue, overrides?: Record<string, unknown>) => Promise<boolean>;
    busy: boolean;
    capabilities?: Capabilities;
};
export const RuntimeContext = React.createContext<Runtime | null>(null);
export const FormContext = React.createContext(false);
export const FormFieldContext = React.createContext(false);
export function useRuntime() { const v = React.useContext(RuntimeContext); if (!v)
    throw Error('Missing A2UI runtime'); return v; }
export function useField(node: UiNode) { const r = useRuntime(); const inForm = React.useContext(FormContext); const p = node.props; const value = Object.prototype.hasOwnProperty.call(r.values, node.id) ? r.values[node.id] : initialValue(node); const change = (v: UiValue, event: InteractionEventType = 'change') => { r.setValue(node.id, v); if (!inForm && (p.dispatchOnChange === true || (event !== 'change' && (p.__a2uiActionName || p.actionName))) && !flag(p.disabled))
    void r.dispatch(node, event, v); }; return { value, change, error: r.errors[node.id], disabled: flag(p.disabled) || r.busy, r }; }
export function buildEvent(
  messageId: string,
  node: UiNode,
  eventType: InteractionEventType,
  value: UiValue,
  override: Record<string, unknown> = {},
): InteractionEvent {
  const p = node.props;
  const byEvent = record(p.__a2uiActionsByEvent);
  const eventSpecific = record(byEvent[eventType]);
  const action = record(override.action ?? p.action);
  const event = record(override.event ?? action.event);

  const actionName =
    str(
      event.name ??
        override.actionName ??
        eventSpecific.name ??
        p.__a2uiActionName ??
        p.actionName ??
        (typeof p.action === 'string' ? p.action : undefined),
    ) || undefined;

  const userMessage =
    str(
      event.userMessage ??
        override.userMessage ??
        eventSpecific.userMessage ??
        p.__a2uiUserMessage ??
        p.userMessage,
    ) || undefined;

  const actionContext = {
    ...record(eventSpecific.context ?? p.__a2uiActionContext ?? p.context),
    ...record(event.context ?? override.context),
  };

  return {
    messageId,
    surfaceId: str(p.__a2uiSurfaceId) || undefined,
    componentId: node.id,
    componentType: node.type,
    eventType,
    value,
    actionName,
    userMessage,
    actionContext,
    submittedAt: new Date().toISOString(),
  };
}
