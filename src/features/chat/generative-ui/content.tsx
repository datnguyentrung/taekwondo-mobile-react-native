import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { FormFieldContext, useRuntime } from './context';
import type { NodeProps } from './controls';
import {
  Button,
  Card,
  Empty,
  Heading,
  Txt,
  layout,
  useOpenUrl,
  useUiTheme,
} from './primitives';
import { DataTable } from './table';
import { array, clamp, flag, format, label, num, record, str, urlOf } from './utils';

export function Section({ node, render }: NodeProps) {
  const p = node.props;
  const body = str(p.text ?? p.content);
  return (
    <View style={layout.section}>
      <Heading
        title={str(p.title)}
        description={str(p.subtitle ?? p.description)}
      />
      {body ? <Txt>{body}</Txt> : null}
      {node.children?.map(render)}
    </View>
  );
}

export function Stack({ node, render }: NodeProps) {
  const p = node.props;
  const gap = clamp(num(p.gap, 12), 0, 32);
  const horizontal = p.direction === 'row' || p.direction === 'horizontal';
  const align =
    p.align === 'center'
      ? 'center'
      : p.align === 'end'
        ? 'flex-end'
        : p.align === 'start'
          ? 'flex-start'
          : 'stretch';
  return (
    <View
      style={{
        width: '100%',
        minWidth: 0,
        gap,
        flexDirection: horizontal ? 'row' : 'column',
        flexWrap: horizontal && p.wrap !== false ? 'wrap' : 'nowrap',
        alignItems: align,
      }}
    >
      {node.children?.map((c) => (
        <View
          key={c.id}
          style={
            horizontal
              ? {
                  flexGrow: 1,
                  flexShrink: 1,
                  minWidth: Math.min(140, Math.max(80, num(p.minChildWidth, 110))),
                }
              : { minWidth: 0 }
          }
        >
          {render(c)}
        </View>
      ))}
    </View>
  );
}

function Tile({ item }: { item: unknown }) {
  const o = record(item);
  const source = urlOf(o.imageUrl ?? o.image);
  const body = str(o.description ?? o.text ?? o.content);
  return (
    <Card>
      {source ? <Picture uri={source} alt={str(o.alt)} /> : null}
      <Heading title={label(item)} description={str(o.subtitle)} />
      {body ? <Txt kind="small">{body}</Txt> : null}
      {o.value !== undefined ? (
        <Txt kind="title">{format(o.value, o.format, o.currency)}</Txt>
      ) : null}
    </Card>
  );
}

export function Grid({ node, render }: NodeProps) {
  const [width, setWidth] = React.useState(0);
  const p = node.props;
  const gap = clamp(num(p.gap, 12), 4, 24);
  const min = clamp(num(p.minChildWidth, 150), 120, 400);
  const count = Math.max(
    1,
    Math.min(
      clamp(Math.floor(num(p.columns, 2)), 1, 4),
      Math.floor((width + gap) / (min + gap)) || 1,
    ),
  );
  const cell = width ? (width - (count - 1) * gap) / count : undefined;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={layout.column}
    >
      <Heading title={str(p.title)} description={str(p.description)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {node.children?.map((c) => (
          <View key={c.id} style={{ width: cell ?? '100%', minWidth: 0 }}>
            {render(c)}
          </View>
        ))}
        {array(p.items ?? p.cards).map((v, i) => (
          <View key={i} style={{ width: cell ?? '100%', minWidth: 0 }}>
            <Tile item={v} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function Divider() {
  const t = useUiTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: t.border,
        width: '100%',
        marginVertical: 4,
      }}
    />
  );
}

export function InfoCard({ node, render }: NodeProps) {
  const p = node.props;
  const r = useRuntime();
  const source = urlOf(p.imageUrl ?? p.image);
  const title = str(p.title ?? p.label);
  const body = str(p.description ?? p.text ?? p.content);
  const hasCtaAction =
    node.type === 'cta_card' &&
    Boolean(
      p.action ||
        p.actionName ||
        p.__a2uiActionName ||
        p.submitLabel ||
        p.buttonLabel ||
        p.ctaLabel,
    );
  const ctaButtonLabel = str(
    p.submitLabel ?? p.buttonLabel ?? p.ctaLabel,
    'Tìm hiểu thêm',
  );

  return (
    <Card>
      {source ? <Picture uri={source} alt={str(p.alt)} /> : null}
      <Heading title={title} description={str(p.subtitle)} />
      {body ? <Txt>{body}</Txt> : null}
      {node.children?.map(render)}
      {hasCtaAction ? (
        <Button
          label={ctaButtonLabel}
          disabled={r.busy || flag(p.disabled)}
          onPress={() =>
            void r.dispatch(node, 'click', null, {
              userMessage: str(
                p.userMessage ?? p.__a2uiUserMessage,
                ctaButtonLabel || title,
              ),
            })
          }
        />
      ) : null}
    </Card>
  );
}

export function CardList({ node, render }: NodeProps) {
  return (
    <View style={layout.column}>
      <Heading
        title={str(node.props.title)}
        description={str(node.props.description)}
      />
      {node.children?.map(render)}
      {array(node.props.items ?? node.props.cards).map((v, i) => (
        <Tile key={i} item={v} />
      ))}
    </View>
  );
}

export function Carousel({ node, render }: NodeProps) {
  const [width, setWidth] = React.useState(0);
  const w = Math.min(320, Math.max(180, (width || 320) * 0.83));
  return (
    <View
      style={layout.column}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <Heading title={str(node.props.title)} />
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator
        snapToInterval={w + 12}
        decelerationRate="fast"
        contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
      >
        {node.children?.map((c) => (
          <View key={c.id} style={{ width: w }}>
            {render(c)}
          </View>
        ))}
        {array(node.props.items ?? node.props.cards).map((v, i) => (
          <View key={i} style={{ width: w }}>
            <Tile item={v} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function Accordion({ node, render }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const items = array(p.items ?? p.sections);
  const entries = items
    .map((v, i) => ({
      key: `i${i}`,
      title: label(v),
      content: str(
        record(v).content ?? record(v).description ?? record(v).text,
      ),
      child: undefined as typeof node | undefined,
    }))
    .concat(
      (node.children ?? []).map((c) => ({
        key: c.id,
        title: str(c.props.title ?? c.props.label, c.id),
        content: '',
        child: c,
      })),
    );
  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} />
      {entries.map((e) => (
        <View
          key={e.key}
          style={{
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderColor: t.border,
            gap: 8,
            paddingBottom: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: !!expanded[e.key] }}
            onPress={() =>
              setExpanded((old) => ({ ...old, [e.key]: !old[e.key] }))
            }
            style={{
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View style={layout.grow}>
              <Txt kind="strong">{e.title}</Txt>
            </View>
            <Txt style={{ color: t.muted }}>
              {expanded[e.key] ? '−' : '+'}
            </Txt>
          </Pressable>
          {expanded[e.key]
            ? e.child
              ? render(e.child)
              : <Txt>{e.content}</Txt>
            : null}
        </View>
      ))}
    </View>
  );
}

export function Tabs({ node, render }: NodeProps) {
  const [index, setIndex] = React.useState(0);
  const p = node.props;
  const children = node.children ?? [];
  const tabs = array(p.tabs ?? p.items);
  const n = Math.max(tabs.length, children.length);
  const i = Math.min(index, Math.max(0, n - 1));
  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {Array.from({ length: n }, (_, j) => (
          <Button
            key={j}
            compact
            variant="secondary"
            selected={i === j}
            label={label(
              tabs[j],
              str(children[j]?.props.title ?? children[j]?.props.label, `Mục ${j + 1}`),
            )}
            onPress={() => setIndex(j)}
          />
        ))}
      </ScrollView>
      {children[i] ? (
        render(children[i])
      ) : (
        <Txt>{str(record(tabs[i]).content ?? record(tabs[i]).description)}</Txt>
      )}
    </View>
  );
}

export function Badge({ node }: NodeProps) {
  const t = useUiTheme();
  const p = node.props;
  const tone = str(p.tone ?? p.variant);
  const color =
    tone === 'success'
      ? t.success
      : tone === 'warning'
        ? t.warning
        : tone === 'error' || tone === 'danger'
          ? t.danger
          : tone === 'info'
            ? t.info
            : t.muted;
  const bg =
    tone === 'success'
      ? t.successSoft
      : tone === 'warning'
        ? t.warningSoft
        : tone === 'error' || tone === 'danger'
          ? t.dangerSoft
          : tone === 'info'
            ? t.infoSoft
            : t.subtle;
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: bg,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}
    >
      <Txt kind="caption" style={{ color, fontWeight: '600' }}>
        {str(p.label ?? p.text ?? p.value)}
      </Txt>
    </View>
  );
}

export function Alert({ node, render }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  const v = str(p.tone ?? p.variant ?? p.severity);
  const c =
    v === 'success'
      ? t.success
      : v === 'warning'
        ? t.warning
        : v === 'error' || v === 'danger'
          ? t.danger
          : t.info;
  const bg =
    v === 'success'
      ? t.successSoft
      : v === 'warning'
        ? t.warningSoft
        : v === 'error' || v === 'danger'
          ? t.dangerSoft
          : t.infoSoft;
  return (
    <Card style={{ borderLeftWidth: 3, borderLeftColor: c, backgroundColor: bg }}>
      <Txt kind="strong" style={{ color: c }}>
        {str(
          p.title,
          v === 'warning'
            ? 'Lưu ý'
            : v === 'error' || v === 'danger'
              ? 'Có lỗi'
              : v === 'success'
                ? 'Thành công'
                : 'Thông tin',
        )}
      </Txt>
      <Txt kind="small">
        {str(p.message ?? p.description ?? p.text ?? p.content)}
      </Txt>
      {node.children?.map(render)}
    </Card>
  );
}

export function KeyValue({ node }: NodeProps) {
  const p = node.props;
  const items = p.items ?? p.entries ?? p.data;
  const data = Array.isArray(items)
    ? items.map((v) => {
        const o = record(v);
        return [str(o.label ?? o.key ?? o.name), o.value] as const;
      })
    : Object.entries(record(items));
  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} />
      {data.map(([k, v], i) => (
        <View key={i} style={{ gap: 3 }}>
          <Txt kind="caption">{k}</Txt>
          <Txt>{format(v)}</Txt>
          {i < data.length - 1 ? <Divider /> : null}
        </View>
      ))}
    </View>
  );
}

export function Stat({ node }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  return (
    <Card>
      <Txt kind="caption">{str(p.label ?? p.title)}</Txt>
      <Txt
        style={{
          fontSize: 28,
          lineHeight: 36,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
        }}
      >
        {format(p.value, p.format, p.currency)}
        {p.unit ? ' ' + str(p.unit) : ''}
      </Txt>
      {p.trend !== undefined ? (
        <Txt
          kind="small"
          style={{ color: num(p.trend) < 0 ? t.danger : t.success }}
        >
          {str(p.trend)}
        </Txt>
      ) : null}
      {!!str(p.description ?? p.subtitle) ? (
        <Txt kind="caption">{str(p.description ?? p.subtitle)}</Txt>
      ) : null}
    </Card>
  );
}

export function Timeline({ node, render }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  const data = array(p.items ?? p.steps ?? p.events);
  const current = num(p.current ?? p.currentStep ?? p.activeIndex, -1);
  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} />
      {data.map((v, i) => {
        const o = record(v);
        const active = i === current || o.status === 'active';
        const complete = i < current || o.status === 'completed';
        return (
          <View
            key={i}
            style={{ flexDirection: 'row', gap: 12, minHeight: 50 }}
          >
            <View style={{ width: 25, alignItems: 'center' }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: complete || active ? t.primary : t.subtle,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt
                  kind="caption"
                  style={{
                    color: complete || active ? t.onPrimary : t.text,
                  }}
                >
                  {complete ? '✓' : i + 1}
                </Txt>
              </View>
              {i < data.length - 1 ? (
                <View style={{ flex: 1, width: 1, backgroundColor: t.border }} />
              ) : null}
            </View>
            <View style={{ flex: 1, minWidth: 0, paddingBottom: 12, gap: 3 }}>
              <Txt kind="strong">{label(v)}</Txt>
              {!!str(o.date ?? o.time) ? (
                <Txt kind="caption">{str(o.date ?? o.time)}</Txt>
              ) : null}
              {!!str(o.description ?? o.content) ? (
                <Txt kind="small">{str(o.description ?? o.content)}</Txt>
              ) : null}
            </View>
          </View>
        );
      })}
      {node.children?.map(render)}
    </View>
  );
}

export function Progress({ node }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  const max = Math.max(1, num(p.max, 100));
  const v = clamp(num(p.value ?? p.progress), 0, max);
  return (
    <View style={layout.column}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <Txt kind="strong">{str(p.label ?? p.title, 'Tiến độ')}</Txt>
        <Txt kind="small">{Math.round((v / max) * 100)}%</Txt>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max, now: v }}
        style={{
          height: 8,
          borderRadius: 5,
          backgroundColor: t.border,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: 8,
            width: `${(v / max) * 100}%`,
            backgroundColor: t.primary,
          }}
        />
      </View>
    </View>
  );
}

export function Table({ node }: NodeProps) {
  const p = node.props;
  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} description={str(p.description)} />
      <DataTable columns={p.columns} rows={p.rows ?? p.data ?? p.items} />
    </View>
  );
}

export function FormField({ node, render }: NodeProps) {
  const p = node.props;
  const t = useUiTheme();
  const r = useRuntime();
  const child = node.children?.[0];
  const childError = child ? r.errors[child.id] : undefined;
  const fieldError = str(p.error) || childError;
  return (
    <View style={layout.column}>
      <Heading
        title={str(p.label ?? p.title) + (flag(p.required) ? ' *' : '')}
        description={str(p.description ?? p.helperText)}
      />
      <FormFieldContext.Provider value={true}>
        {node.children?.map(render)}
      </FormFieldContext.Provider>
      {fieldError ? (
        <Txt kind="caption" style={{ color: t.danger }}>
          {fieldError}
        </Txt>
      ) : null}
      {!node.children?.length ? (
        <Empty text="Chưa có trường nhập liệu." />
      ) : null}
    </View>
  );
}

export function Picture({
  uri,
  alt,
  ratio = 16 / 9,
}: {
  uri: string;
  alt?: string;
  ratio?: number;
}) {
  const t = useUiTheme();
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [uri]);
  return failed ? (
    <View style={{ backgroundColor: t.subtle, borderRadius: 12, padding: 16 }}>
      <Empty text="Không tải được ảnh." />
    </View>
  ) : (
    <Image
      accessibilityLabel={alt || 'Hình ảnh'}
      source={{ uri }}
      onError={() => setFailed(true)}
      resizeMode="contain"
      style={{
        width: '100%',
        aspectRatio: clamp(ratio, 0.35, 4),
        borderRadius: 12,
        backgroundColor: t.subtle,
      }}
    />
  );
}

export function ImageNode({ node }: NodeProps) {
  const p = node.props;
  const uri = urlOf(p.url ?? p.src ?? p.imageUrl);
  const [open, setOpen] = React.useState(false);
  const t = useUiTheme();
  const { width, height } = useWindowDimensions();
  return uri ? (
    <View style={layout.column}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel="Xem ảnh"
        onPress={() => setOpen(true)}
      >
        <Picture
          uri={uri}
          alt={str(p.alt ?? p.title)}
          ratio={num(p.aspectRatio, 16 / 9)}
        />
      </Pressable>
      {!!str(p.caption ?? p.alt) ? (
        <Txt kind="caption">{str(p.caption ?? p.alt)}</Txt>
      ) : null}
      <Modal
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: t.surface,
            justifyContent: 'center',
            padding: 16,
            gap: 16,
          }}
        >
          <Image
            source={{ uri }}
            resizeMode="contain"
            style={{ width: width - 32, height: height * 0.72 }}
          />
          <Button
            label="Đóng"
            variant="secondary"
            onPress={() => setOpen(false)}
          />
        </View>
      </Modal>
    </View>
  ) : (
    <Empty text="Không có URL ảnh hợp lệ." />
  );
}

export function Gallery({ node, render }: NodeProps) {
  const [width, setWidth] = React.useState(0);
  return (
    <View
      style={layout.column}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <Heading title={str(node.props.title)} />
      <ScrollView
        horizontal
        nestedScrollEnabled
        contentContainerStyle={{ gap: 10 }}
      >
        {array(node.props.images ?? node.props.items).map((v, i) => {
          const o = record(v);
          const uri = urlOf(o.url ?? o.src ?? v);
          return uri ? (
            <View
              key={i}
              style={{
                width: Math.min(300, Math.max(160, (width || 320) * 0.78)),
              }}
            >
              <ImageNode
                node={{
                  ...node,
                  id: `${node.id}-${i}`,
                  type: 'image',
                  props: { url: uri, alt: o.alt, caption: o.caption },
                }}
                render={render}
              />
            </View>
          ) : null;
        })}
        {node.children?.map((c) => (
          <View key={c.id} style={{ width: 240 }}>
            {render(c)}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function Media({ node }: NodeProps) {
  const p = node.props;
  const r = useRuntime();
  const { open, error } = useOpenUrl();
  const native =
    node.type === 'video'
      ? r.capabilities?.renderVideo
      : node.type === 'audio'
        ? r.capabilities?.renderAudio
        : r.capabilities?.renderMap;
  const uri = urlOf(p.url ?? p.src ?? p.link ?? p.mapUrl);
  return (
    <Card>
      <Heading
        title={str(
          p.title ?? p.name,
          node.type === 'video'
            ? 'Video'
            : node.type === 'audio'
              ? 'Âm thanh'
              : 'Bản đồ',
        )}
        description={str(p.description ?? p.address ?? p.fallbackText)}
      />
      {native ? (
        native(node)
      ) : (
        <>
          {uri ? (
            <Button
              label={node.type === 'map' ? 'Mở bản đồ' : 'Mở liên kết'}
              variant="secondary"
              onPress={() => void open(uri)}
            />
          ) : null}
          <Empty text="Chưa tích hợp trình hiển thị trực tiếp trong ứng dụng." />
        </>
      )}
      {error ? <Empty text={error} /> : null}
    </Card>
  );
}

export function LinkCard({ node }: NodeProps) {
  const p = node.props;
  const { open, error } = useOpenUrl();
  const uri = urlOf(p.url ?? p.href ?? p.link ?? p.downloadUrl);
  const pic = urlOf(p.thumbnailUrl ?? p.imageUrl ?? p.thumbnail);
  return (
    <Card>
      {pic ? <Picture uri={pic} /> : null}
      <Heading
        title={str(
          p.title ?? p.fileName ?? p.name,
          node.type === 'file_card' ? 'Tệp đính kèm' : 'Liên kết',
        )}
        description={str(p.description ?? p.mimeType ?? p.domain)}
      />
      {p.size !== undefined ? (
        <Txt kind="caption">
          {str(p.size)} {str(p.sizeUnit)}
        </Txt>
      ) : null}
      {uri ? (
        <Button
          variant="secondary"
          label={node.type === 'file_card' ? 'Mở tệp' : 'Mở liên kết'}
          onPress={() => void open(uri)}
        />
      ) : (
        <Empty text="Không có liên kết hợp lệ." />
      )}
      {error ? <Empty text={error} /> : null}
    </Card>
  );
}

export function Code({
  text,
  language,
}: {
  text: string;
  language?: string;
}) {
  const t = useUiTheme();
  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.border,
        backgroundColor: '#1E293B',
        padding: 12,
        gap: 8,
      }}
    >
      {language ? (
        <Txt kind="caption" style={{ color: '#94A3B8' }}>
          {language}
        </Txt>
      ) : null}
      <ScrollView horizontal nestedScrollEnabled>
        <Txt
          selectable
          style={{
            fontFamily: 'monospace',
            fontSize: 13.5,
            lineHeight: 20,
            color: '#F8FAFC',
          }}
        >
          {text}
        </Txt>
      </ScrollView>
    </View>
  );
}

function LinkText({
  url,
  title,
  open,
}: {
  url: string;
  title: string;
  open: (s: string) => Promise<void>;
}) {
  return (
    <Text accessibilityRole="link" onPress={() => void open(url)}>
      {title}
    </Text>
  );
}

function Inline({ text }: { text: string }) {
  const { open } = useOpenUrl();
  const t = useUiTheme();
  const parts = text.split(
    /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g,
  );
  return (
    <Txt>
      {parts.map((s, i) => {
        const link = s.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (link) {
          return (
            <React.Fragment key={i}>
              <Txt style={{ color: t.primary, textDecorationLine: 'underline' }}>
                <LinkText url={link[2]} title={link[1]} open={open} />
              </Txt>
            </React.Fragment>
          );
        }
        if (s.startsWith('**') && s.endsWith('**'))
          return (
            <Txt key={i} style={{ fontWeight: '600' }}>
              {s.slice(2, -2)}
            </Txt>
          );
        if (s.startsWith('~~') && s.endsWith('~~'))
          return (
            <Txt key={i} style={{ textDecorationLine: 'line-through' }}>
              {s.slice(2, -2)}
            </Txt>
          );
        if (s.startsWith('`') && s.endsWith('`'))
          return (
            <Txt
              key={i}
              style={{ fontFamily: 'monospace', backgroundColor: t.subtle }}
            >
              {s.slice(1, -1)}
            </Txt>
          );
        if (s.startsWith('*') && s.endsWith('*'))
          return (
            <Txt key={i} style={{ fontStyle: 'italic' }}>
              {s.slice(1, -1)}
            </Txt>
          );
        return s;
      })}
    </Txt>
  );
}

export function Markdown({ node }: NodeProps) {
  const p = node.props;
  const r = useRuntime();
  const text = str(p.text ?? p.content ?? p.label ?? p.title);
  if (r.capabilities?.renderMarkdown) {
    return <>{r.capabilities.renderMarkdown(text)}</>;
  }
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('```')) {
      const code: string[] = [];
      const language = line.slice(3);
      const start = i;
      while (++i < lines.length && !lines[i].startsWith('```')) {
        code.push(lines[i]);
      }
      blocks.push(<Code key={start} text={code.join('\n')} language={language} />);
      continue;
    }
    if (line.includes('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      const cells = (s: string) =>
        s
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((x) => x.trim());
      const columns = cells(line);
      const rows: string[][] = [];
      const start = i;
      i += 2;
      while (i < lines.length && lines[i].includes('|')) {
        rows.push(cells(lines[i]));
        i++;
      }
      i--;
      blocks.push(<DataTable key={start} columns={columns} rows={rows} />);
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      blocks.push(
        <Txt key={i} kind={h[1].length === 1 ? 'h1' : h[1].length === 2 ? 'h2' : 'h3'}>
          {h[2]}
        </Txt>,
      );
      continue;
    }
    if (/^\s*([-*_])\1\1+\s*$/.test(line)) {
      blocks.push(<Divider key={i} />);
      continue;
    }
    const li = line.match(/^(\s*)([-*+] |\d+\. )(.*)$/);
    if (li) {
      blocks.push(
        <View
          key={i}
          style={{
            flexDirection: 'row',
            paddingLeft: Math.min(28, li[1].length * 4),
            gap: 8,
          }}
        >
          <Txt>{/^\d/.test(li[2]) ? li[2].trim() : '•'}</Txt>
          <View style={layout.grow}>
            <Inline text={li[3]} />
          </View>
        </View>,
      );
      continue;
    }
    if (line.startsWith('>')) {
      blocks.push(
        <View
          key={i}
          style={{
            borderLeftWidth: 2,
            borderLeftColor: '#888888',
            paddingLeft: 12,
          }}
        >
          <Inline text={line.replace(/^>\s?/, '')} />
        </View>,
      );
      continue;
    }
    blocks.push(<Inline key={i} text={line} />);
  }
  return <View style={layout.column}>{blocks}</View>;
}

export function CodeNode({ node }: NodeProps) {
  return (
    <Code
      text={str(node.props.code ?? node.props.text ?? node.props.content)}
      language={str(node.props.language)}
    />
  );
}
