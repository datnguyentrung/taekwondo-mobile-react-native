import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';

import {
  FormContext,
  FormFieldContext,
  useField,
  useRuntime,
} from './context';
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
import type { UiNode } from './types';
import {
  array,
  clamp,
  fieldTypes,
  flag,
  initialValue,
  label,
  num,
  options,
  record,
  str,
  urlOf,
  validDate,
  validate,
  valueEqual,
  type OptionValue,
} from './utils';

export type NodeProps = {
  node: UiNode;
  render: (node: UiNode) => React.ReactNode;
};

function Field({
  node,
  children,
  error,
}: {
  node: UiNode;
  children: React.ReactNode;
  error?: string;
}) {
  const p = node.props;
  const t = useUiTheme();
  const inFormField = React.useContext(FormFieldContext);
  const titleText = str(p.label ?? p.title);
  const descText = str(p.helperText ?? p.description);

  return (
    <View style={layout.column}>
      {!inFormField && (titleText || descText) ? (
        <Heading
          title={titleText ? titleText + (p.required === true ? ' *' : '') : undefined}
          description={descText || undefined}
        />
      ) : null}
      {children}
      {!inFormField && !!error ? (
        <Txt kind="caption" style={{ color: t.danger }}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  disabled,
  multiline = false,
  keyboardType = 'default',
  error,
  label: accessibilityLabel,
  onBlur,
  maxLength,
  unit,
  returnKeyType,
  onSubmitEditing,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  multiline?: boolean;
  keyboardType?: React.ComponentProps<typeof TextInput>['keyboardType'];
  error?: boolean;
  label?: string;
  onBlur?: () => void;
  maxLength?: number;
  unit?: string;
  returnKeyType?: React.ComponentProps<typeof TextInput>['returnKeyType'];
  onSubmitEditing?: () => void;
}) {
  const t = useUiTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' }}>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={maxLength}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: multiline ? 100 : 48,
          borderWidth: 1,
          borderColor: error ? t.danger : t.border,
          borderRadius: 12,
          paddingHorizontal: 13,
          paddingVertical: 11,
          fontSize: 16,
          lineHeight: 24,
          color: t.text,
          backgroundColor: t.surface,
          textAlignVertical: multiline ? 'top' : 'center',
          opacity: disabled ? 0.55 : 1,
        }}
      />
      {unit ? (
        <Txt kind="small" style={{ color: t.muted }}>
          {unit}
        </Txt>
      ) : null}
    </View>
  );
}

export function TextField({ node }: NodeProps) {
  const p = node.props;
  const { value, change, error, disabled, r } = useField(node);
  const isSearch = node.type === 'search_input';
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const keyboard =
    node.type === 'number_input'
      ? 'decimal-pad'
      : node.type === 'phone_input'
        ? 'phone-pad'
        : node.type === 'email_input'
          ? 'email-address'
          : 'default';

  const handleChange = (v: string) => {
    if (isSearch) {
      r.setValue(node.id, v);
      if (
        (p.dispatchOnChange === true || p.__a2uiActionName || p.action) &&
        !disabled
      ) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          void r.dispatch(node, 'change', v);
        }, 350);
      }
      return;
    }
    change(v);
  };

  const suggestions = isSearch ? array(p.suggestions).map((s) => str(s)).filter(Boolean) : [];

  return (
    <Field node={node} error={error}>
      <Input
        value={str(value)}
        onChange={handleChange}
        placeholder={str(p.placeholder, isSearch ? 'Tìm kiếm…' : '')}
        disabled={disabled}
        multiline={node.type === 'textarea'}
        keyboardType={keyboard}
        error={!!error}
        label={str(p.label ?? p.title)}
        maxLength={p.maxLength == null ? undefined : num(p.maxLength)}
        unit={node.type === 'number_input' ? str(p.unit) || undefined : undefined}
        returnKeyType={isSearch ? 'search' : undefined}
        onSubmitEditing={
          isSearch && (p.__a2uiActionName || p.action) && !disabled
            ? () => void r.dispatch(node, 'submit', value)
            : undefined
        }
        onBlur={() => {
          const e = validate(node, value);
          r.setErrors((prev) => {
            const next = { ...prev };
            if (e) next[node.id] = e;
            else delete next[node.id];
            return next;
          });
        }}
      />
      {suggestions.length > 0 ? (
        <View style={layout.row}>
          {suggestions.slice(0, 6).map((s, idx) => (
            <Button
              key={`${s}-${idx}`}
              compact
              variant="secondary"
              label={s}
              disabled={disabled}
              onPress={() => {
                r.setValue(node.id, s);
                if (p.__a2uiActionName || p.action) {
                  void r.dispatch(node, 'select', s);
                }
              }}
            />
          ))}
        </View>
      ) : null}
    </Field>
  );
}

function DateChoice({
  value,
  onChange,
  disabled,
  time = false,
  placeholder,
  aria,
  min,
  max,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  time?: boolean;
  placeholder?: string;
  aria: string;
  min?: string;
  max?: string;
}) {
  const t = useUiTheme();
  const [open, setOpen] = React.useState(false);
  const [month, setMonth] = React.useState(new Date());
  const [hour, setHour] = React.useState(0);
  const [minute, setMinute] = React.useState(0);

  const y = month.getFullYear();
  const m = month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const count = new Date(y, m + 1, 0).getDate();

  const show = () => {
    if (time) {
      const parts = value.split(':');
      setHour(clamp(num(parts[0], 9), 0, 23));
      setMinute(clamp(num(parts[1], 0), 0, 59));
    } else {
      setMonth(validDate(value) ? new Date(value + 'T12:00:00') : new Date());
    }
    setOpen(true);
  };

  const finish = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const minDate = min && validDate(min) ? min : undefined;
  const maxDate = max && validDate(max) ? max : undefined;

  return (
    <View style={layout.column}>
      <Input
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder ?? (time ? 'HH:mm' : 'YYYY-MM-DD')}
        label={aria}
      />
      <Button
        label={time ? 'Chọn giờ' : 'Chọn ngày'}
        variant="secondary"
        disabled={disabled}
        onPress={show}
      />
      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: 16,
            backgroundColor: '#00000065',
          }}
        >
          <View
            style={{
              backgroundColor: t.surface,
              borderRadius: 20,
              padding: 16,
              gap: 12,
            }}
          >
            <Txt kind="title">{aria}</Txt>
            {time ? (
              <>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={layout.grow}>
                    <Txt kind="caption">Giờ (0–23)</Txt>
                    <Input
                      value={String(hour)}
                      onChange={(v) => setHour(clamp(num(v), 0, 23))}
                      keyboardType="number-pad"
                      label="Giờ"
                    />
                  </View>
                  <View style={layout.grow}>
                    <Txt kind="caption">Phút (0–59)</Txt>
                    <Input
                      value={String(minute)}
                      onChange={(v) => setMinute(clamp(num(v), 0, 59))}
                      keyboardType="number-pad"
                      label="Phút"
                    />
                  </View>
                </View>
                <Button
                  label="Xác nhận"
                  onPress={() =>
                    finish(
                      `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
                    )
                  }
                />
              </>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Button
                    compact
                    variant="secondary"
                    label="‹"
                    onPress={() => setMonth(new Date(y, m - 1, 1))}
                  />
                  <Txt kind="strong">
                    Tháng {m + 1}/{y}
                  </Txt>
                  <Button
                    compact
                    variant="secondary"
                    label="›"
                    onPress={() => setMonth(new Date(y, m + 1, 1))}
                  />
                </View>
                <View style={{ flexDirection: 'row' }}>
                  {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                    <View key={d} style={{ flex: 1, alignItems: 'center' }}>
                      <Txt kind="caption">{d}</Txt>
                    </View>
                  ))}
                </View>
                {Array.from(
                  { length: Math.ceil((offset + count) / 7) },
                  (_, w) => (
                    <View key={w} style={{ flexDirection: 'row' }}>
                      {Array.from({ length: 7 }, (_, j) => {
                        const d = w * 7 + j - offset + 1;
                        const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                        const outOfRange =
                          (minDate && key < minDate) ||
                          (maxDate && key > maxDate);
                        return (
                          <View key={j} style={{ flex: 1 }}>
                            {d > 0 && d <= count && (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={key}
                                accessibilityState={{
                                  selected: key === value,
                                  disabled: !!outOfRange,
                                }}
                                disabled={!!outOfRange}
                                onPress={() => finish(key)}
                                style={{
                                  minHeight: 44,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  backgroundColor:
                                    key === value ? t.primary : 'transparent',
                                  borderRadius: 10,
                                  opacity: outOfRange ? 0.35 : 1,
                                }}
                              >
                                <Txt
                                  kind="small"
                                  style={{
                                    color:
                                      key === value ? t.onPrimary : t.text,
                                  }}
                                >
                                  {d}
                                </Txt>
                              </Pressable>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  ),
                )}
              </>
            )}
            <Button
              variant="plain"
              label="Đóng"
              onPress={() => setOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function DateField({ node }: NodeProps) {
  const { value, change, error, disabled } = useField(node);
  const p = node.props;
  const range = node.type === 'date_range_picker';
  const time = node.type === 'time_picker';
  const v = record(value);
  const min = str(p.min) || undefined;
  const max = str(p.max) || undefined;

  return (
    <Field node={node} error={error}>
      {range ? (
        <>
          <Txt kind="caption">Từ ngày</Txt>
          <DateChoice
            value={str(v.start)}
            onChange={(s) => change({ ...v, start: s })}
            disabled={disabled}
            aria="Từ ngày"
            min={min}
            max={max}
          />
          <Txt kind="caption">Đến ngày</Txt>
          <DateChoice
            value={str(v.end)}
            onChange={(s) => change({ ...v, end: s })}
            disabled={disabled}
            aria="Đến ngày"
            min={min}
            max={max}
          />
        </>
      ) : (
        <DateChoice
          value={str(value)}
          onChange={change}
          disabled={disabled}
          time={time}
          placeholder={str(p.placeholder) || undefined}
          aria={str(p.label, time ? 'Chọn giờ' : 'Chọn ngày')}
          min={min}
          max={max}
        />
      )}
    </Field>
  );
}

export function UploadField({ node }: NodeProps) {
  const { value, change, error, disabled, r } = useField(node);
  const [local, setLocal] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const pick = r.capabilities?.pickFile;

  return (
    <Field node={node} error={error ?? local}>
      <Card>
        <Button
          label={
            busy
              ? 'Đang chọn…'
              : node.type === 'image_upload'
                ? 'Chọn hình ảnh'
                : 'Chọn tệp'
          }
          variant="secondary"
          disabled={disabled || busy || !pick}
          onPress={() => {
            if (!pick) return;
            setBusy(true);
            setLocal('');
            void pick({
              kind: node.type === 'image_upload' ? 'image' : 'file',
              node,
            })
              .then((v) => {
                if (v !== undefined) change(v, 'upload');
              })
              .catch((err) =>
                setLocal(
                  err instanceof Error && err.message
                    ? err.message
                    : 'Không thể chọn hoặc tải tệp.',
                ),
              )
              .finally(() => setBusy(false));
          }}
        />
        {value != null ? (
          <Txt kind="small">
            {label(value, str(record(value).fileName, 'Đã chọn tệp'))}
            {record(value).uploaded === false
              ? ' (đã chọn cục bộ, chờ gửi)'
              : ''}
          </Txt>
        ) : null}
        {!pick ? (
          <Empty text="Ứng dụng chưa kết nối bộ chọn/tải tệp." />
        ) : null}
      </Card>
    </Field>
  );
}

export function SelectField({ node }: NodeProps) {
  const p = node.props;
  const { value, change, error, disabled } = useField(node);
  const t = useUiTheme();
  const [open, setOpen] = React.useState(false);
  const opts = options(p.options ?? p.items ?? p.choices ?? p.cards);
  const multi =
    ['checkbox_group', 'multi_select'].includes(node.type) ||
    (node.type === 'selectable_card_group' && flag(p.multiple));
  const dropdown = ['dropdown', 'multi_select'].includes(node.type);
  const compact = node.type === 'segmented_control';
  const picked = Array.isArray(value) ? value : [];

  const chosen = (v: OptionValue) =>
    multi ? picked.some((x) => valueEqual(x, v)) : valueEqual(value, v);

  const choose = (v: OptionValue) => {
    const nextValue = multi
      ? chosen(v)
        ? picked.filter((x) => !valueEqual(x, v))
        : [...picked, v]
      : v;
    change(nextValue, 'select');
    if (!multi) setOpen(false);
  };

  const list = (
    <View style={compact ? layout.row : layout.column}>
      {opts.map((o, i) => {
        const isSelected = chosen(o.value);
        return (
          <Pressable
            key={`${o.key}-${i}`}
            disabled={disabled || o.disabled}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{
              checked: isSelected,
              disabled: disabled || o.disabled,
            }}
            onPress={() => choose(o.value)}
            style={({ pressed }) => ({
              minHeight: 48,
              flexShrink: 1,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: isSelected ? t.primary : t.border,
              backgroundColor: isSelected ? t.subtle : t.surface,
              paddingHorizontal: 12,
              paddingVertical: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              opacity: disabled || o.disabled ? 0.5 : pressed ? 0.78 : 1,
            })}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: multi ? 5 : 10,
                borderWidth: isSelected ? 0 : 1,
                borderColor: t.muted,
                backgroundColor: isSelected ? t.primary : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isSelected ? (
                <Txt
                  kind="caption"
                  style={{ color: t.onPrimary, fontWeight: '700' }}
                >
                  ✓
                </Txt>
              ) : null}
            </View>
            <View style={{ flex: compact ? 0 : 1, minWidth: 0 }}>
              <Txt
                kind="small"
                style={{ fontWeight: isSelected ? '600' : '400' }}
              >
                {o.label}
              </Txt>
              {!!o.description ? (
                <Txt kind="caption">{o.description}</Txt>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      {!opts.length ? <Empty text="Không có lựa chọn." /> : null}
    </View>
  );

  return (
    <Field node={node} error={error}>
      {dropdown ? (
        <>
          <Button
            variant="secondary"
            disabled={disabled}
            label={
              opts
                .filter((o) => chosen(o.value))
                .map((o) => o.label)
                .join(', ') || str(p.placeholder, 'Chọn…')
            }
            onPress={() => setOpen(true)}
          />
          <Modal
            visible={open}
            transparent
            animationType="fade"
            onRequestClose={() => setOpen(false)}
          >
            <View
              style={{
                flex: 1,
                justifyContent: 'flex-end',
                backgroundColor: '#00000065',
              }}
            >
              <View
                style={{
                  backgroundColor: t.surface,
                  borderTopLeftRadius: 22,
                  borderTopRightRadius: 22,
                  padding: 20,
                  paddingBottom: 32,
                  maxHeight: '75%',
                  gap: 12,
                }}
              >
                <Txt kind="title">{str(p.label ?? p.title, 'Lựa chọn')}</Txt>
                <ScrollView keyboardShouldPersistTaps="handled">
                  {list}
                </ScrollView>
                <Button label="Xong" onPress={() => setOpen(false)} />
              </View>
            </View>
          </Modal>
        </>
      ) : (
        list
      )}
    </Field>
  );
}

export function ToggleField({ node }: NodeProps) {
  const { value, change, disabled, error } = useField(node);
  const t = useUiTheme();
  return (
    <Field node={node} error={error}>
      <Switch
        accessibilityLabel={str(node.props.label ?? node.props.title)}
        value={value === true}
        onValueChange={(v) => change(v)}
        disabled={disabled}
        trackColor={{ false: t.border, true: t.primary }}
      />
    </Field>
  );
}

function SliderTrack({
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  label: aria,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  disabled: boolean;
  label: string;
}) {
  const t = useUiTheme();
  const [width, setWidth] = React.useState(0);
  const pct = clamp((value - min) / (max - min || 1), 0, 1);
  const at = (x: number) => {
    if (!disabled && width) {
      onChange(
        clamp(
          Number(
            (
              min +
              Math.round((clamp(x / width, 0, 1) * (max - min)) / step) * step
            ).toFixed(8),
          ),
          min,
          max,
        ),
      );
    }
  };
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt kind="caption">{min}</Txt>
        <Txt kind="strong">{value}</Txt>
        <Txt kind="caption">{max}</Txt>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={aria}
        accessibilityState={{ disabled }}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (!disabled) {
            onChange(
              clamp(
                value + (e.nativeEvent.actionName === 'increment' ? step : -step),
                min,
                max,
              ),
            );
          }
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !disabled}
        onResponderGrant={(e) => at(e.nativeEvent.locationX)}
        onResponderMove={(e) => at(e.nativeEvent.locationX)}
        style={{ height: 48, justifyContent: 'center' }}
      >
        <View
          pointerEvents="none"
          style={{ height: 6, borderRadius: 3, backgroundColor: t.border }}
        >
          <View
            style={{
              height: 6,
              width: `${pct * 100}%`,
              backgroundColor: t.primary,
              borderRadius: 3,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, pct * Math.max(0, width - 24)),
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: t.primary,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Button
          compact
          variant="secondary"
          label="−"
          disabled={disabled || value <= min}
          onPress={() => onChange(clamp(value - step, min, max))}
        />
        <Button
          compact
          variant="secondary"
          label="+"
          disabled={disabled || value >= max}
          onPress={() => onChange(clamp(value + step, min, max))}
        />
      </View>
    </View>
  );
}

export function SliderField({ node }: NodeProps) {
  const { value, change, disabled, error } = useField(node);
  const p = node.props;
  const min = num(p.min);
  const max = Math.max(min, num(p.max, 100));
  const step = Math.max(0.000001, num(p.step, 1));
  const pair = record(value);
  const a = clamp(num(pair.min, min), min, max);
  const b = clamp(num(pair.max, max), a, max);

  return (
    <Field node={node} error={error}>
      {node.type === 'range_slider' ? (
        <>
          <Txt kind="caption">Tối thiểu</Txt>
          <SliderTrack
            label="Tối thiểu"
            value={a}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(v) => change({ min: Math.min(v, b), max: b })}
          />
          <Txt kind="caption">Tối đa</Txt>
          <SliderTrack
            label="Tối đa"
            value={b}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            onChange={(v) => change({ min: a, max: Math.max(v, a) })}
          />
        </>
      ) : (
        <SliderTrack
          label={str(p.label ?? p.title, 'Giá trị')}
          value={clamp(num(value, min), min, max)}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={change}
        />
      )}
    </Field>
  );
}

export function RatingField({ node }: NodeProps) {
  const { value, change, disabled, error } = useField(node);
  const t = useUiTheme();
  const max = clamp(Math.floor(num(node.props.max, 5)), 1, 10);
  return (
    <Field node={node} error={error}>
      <View style={layout.row}>
        {Array.from({ length: max }, (_, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1} trên ${max} sao`}
            accessibilityState={{ selected: num(value) === i + 1, disabled }}
            disabled={disabled}
            onPress={() => change(i + 1, 'select')}
            style={{
              minWidth: 44,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt
              style={{
                fontSize: 30,
                lineHeight: 36,
                color: i < num(value) ? t.warning : t.muted,
              }}
            >
              {i < num(value) ? '★' : '☆'}
            </Txt>
          </Pressable>
        ))}
      </View>
    </Field>
  );
}

export function Action({ node }: NodeProps) {
  const r = useRuntime();
  const p = node.props;
  const title = str(p.label ?? p.text ?? p.title, 'Chọn');
  const { open, error } = useOpenUrl();
  const url = urlOf(p.url ?? p.href ?? p.link);
  const direct =
    node.type === 'link_button' &&
    url &&
    !p.__a2uiActionName &&
    !p.actionName &&
    !p.action;

  return (
    <View style={layout.column}>
      <Button
        label={title}
        variant={
          node.type === 'link_button'
            ? 'secondary'
            : p.variant === 'secondary'
              ? 'secondary'
              : p.variant === 'plain'
                ? 'plain'
                : 'primary'
        }
        disabled={r.busy || flag(p.disabled)}
        onPress={() => {
          if (direct && url) void open(url);
          else
            void r.dispatch(node, 'click', null, {
              userMessage: str(p.__a2uiUserMessage ?? p.userMessage, title),
            });
        }}
      />
      {error ? <Empty text={error} /> : null}
    </View>
  );
}

export function ActionGroup({ node, render }: NodeProps) {
  const r = useRuntime();
  const p = node.props;
  const items = array(
    p.actions ?? p.options ?? p.items ?? p.buttons ?? p.replies,
  );

  return (
    <View style={layout.column}>
      <Heading title={str(p.title)} description={str(p.description)} />
      <View style={layout.row}>
        {node.children?.map(render)}
        {items.map((v, i) => {
          const item = record(v);
          const itemLabel = label(v);
          const itemValue =
            item.value !== undefined ? item.value : itemLabel;
          return (
            <Button
              key={i}
              compact
              variant={
                item.variant === 'primary'
                  ? 'primary'
                  : item.variant === 'plain'
                    ? 'plain'
                    : 'secondary'
              }
              label={itemLabel}
              disabled={r.busy || flag(item.disabled)}
              onPress={() =>
                void r.dispatch(
                  node,
                  'click',
                  typeof itemValue === 'string' ||
                    typeof itemValue === 'number' ||
                    typeof itemValue === 'boolean'
                    ? itemValue
                    : itemLabel,
                  {
                    ...item,
                    userMessage: str(item.userMessage, itemLabel),
                  },
                )
              }
            />
          );
        })}
      </View>
    </View>
  );
}

export function Confirmation({ node }: NodeProps) {
  const r = useRuntime();
  const p = node.props;
  return (
    <Card>
      <Heading
        title={str(p.title, 'Xác nhận')}
        description={str(p.description ?? p.text ?? p.message)}
      />
      <View style={layout.row}>
        <Button
          label={str(p.cancelLabel, 'Hủy')}
          variant="secondary"
          disabled={r.busy}
          onPress={() =>
            void r.dispatch(node, 'cancel', false, { action: p.cancelAction })
          }
        />
        <Button
          label={str(p.confirmLabel, 'Xác nhận')}
          disabled={r.busy}
          onPress={() =>
            void r.dispatch(node, 'confirm', true, { action: p.confirmAction })
          }
        />
      </View>
    </Card>
  );
}

export function Feedback({ node }: NodeProps) {
  const r = useRuntime();
  const [selected, setSelected] = React.useState<OptionValue | null>(null);
  const p = node.props;
  const choices = options(
    p.options ?? [
      { label: 'Hữu ích', value: 'positive' },
      { label: 'Chưa hữu ích', value: 'negative' },
    ],
  );
  return (
    <View style={layout.column}>
      <Heading title={str(p.title, 'Phản hồi')} description={str(p.description)} />
      <View style={layout.row}>
        {choices.map((o) => (
          <Button
            key={o.key}
            label={o.label}
            variant="secondary"
            selected={valueEqual(selected, o.value)}
            disabled={r.busy || o.disabled}
            onPress={() =>
              void r.dispatch(node, 'feedback', o.value, o.raw).then((ok) => {
                if (ok) setSelected(o.value);
              })
            }
          />
        ))}
      </View>
    </View>
  );
}

/** Chỉ thu thập các field thuộc form hiện tại, dừng lại nếu gặp nested form khác. */
function collectOwnFields(root: UiNode): UiNode[] {
  const result: UiNode[] = [];
  const walk = (nodes: UiNode[] | undefined) => {
    if (!nodes) return;
    for (const child of nodes) {
      if (child.type === 'form' || child.type === 'multi_step_form') {
        continue;
      }
      if (fieldTypes.has(child.type)) {
        result.push(child);
      }
      walk(child.children);
    }
  };
  walk(root.children);
  return result;
}

export function Form({ node, render }: NodeProps) {
  const r = useRuntime();
  const p = node.props;
  const children = node.children ?? [];
  const multi = node.type === 'multi_step_form';
  const totalSteps = multi
    ? Math.max(1, num(p.totalSteps, children.length))
    : 1;
  const [step, setStep] = React.useState(() =>
    clamp(Math.floor(num(p.currentStep, 1)) - 1, 0, Math.max(0, children.length - 1)),
  );
  const index = Math.min(step, Math.max(0, children.length - 1));
  const fields = React.useMemo(() => collectOwnFields(node), [node]);

  const get = (n: UiNode) =>
    Object.prototype.hasOwnProperty.call(r.values, n.id)
      ? r.values[n.id]
      : initialValue(n);

  const check = (nodes: UiNode[]) => {
    const nextErrors: Record<string, string> = {};
    nodes.forEach((n) => {
      const e = validate(n, get(n));
      if (e) nextErrors[n.id] = e;
    });
    const scopedIds = new Set(nodes.map((n) => n.id));
    r.setErrors((prev) => {
      const merged = { ...prev };
      for (const id of scopedIds) {
        if (nextErrors[id]) merged[id] = nextErrors[id];
        else delete merged[id];
      }
      return merged;
    });
    return !Object.keys(nextErrors).length;
  };

  const submit = () => {
    if (!check(fields)) return;
    const payload: Record<string, unknown> = {};
    const seenKeys = new Set<string>();
    for (const n of fields) {
      if (flag(n.props.disabled)) continue;
      const preferredKey = str(n.props.name ?? n.props.fieldName, n.id);
      const key = seenKeys.has(preferredKey) ? n.id : preferredKey;
      seenKeys.add(key);
      const val = get(n);
      payload[key] = n.type === 'number_input' && val != null && val !== ''
        ? num(val) : val === '' && !flag(n.props.required) ? null : val;
    }
    void r.dispatch(node, 'submit', payload);
  };

  const reset = () => {
    for (const n of fields) {
      r.setValue(n.id, initialValue(n));
    }
    const scopedIds = new Set(fields.map((n) => n.id));
    r.setErrors((prev) => {
      const copy = { ...prev };
      for (const id of scopedIds) delete copy[id];
      return copy;
    });
  };

  const current = multi ? children.slice(index, index + 1) : children;

  return (
    <Card>
      <Heading
        title={str(p.title)}
        description={str(p.description ?? p.subtitle)}
      />
      {multi ? (
        <Txt kind="caption">
          Bước {index + 1}/{Math.max(totalSteps, children.length)}
        </Txt>
      ) : null}
      <FormContext.Provider value={true}>
        {current.map(render)}
      </FormContext.Provider>
      {!children.length ? (
        <Empty text="Biểu mẫu chưa có trường dữ liệu." />
      ) : null}
      <View style={layout.row}>
        {p.resetLabel ? (
          <Button
            label={str(p.resetLabel)}
            variant="plain"
            disabled={r.busy}
            onPress={reset}
          />
        ) : null}
        {multi && index > 0 ? (
          <Button
            label="Quay lại"
            variant="secondary"
            disabled={r.busy}
            onPress={() => setStep(index - 1)}
          />
        ) : null}
        {multi && index < children.length - 1 ? (
          <Button
            label="Tiếp tục"
            disabled={r.busy}
            onPress={() => {
              const stepRoot = children[index];
              const active = stepRoot
                ? [
                    ...(fieldTypes.has(stepRoot.type) ? [stepRoot] : []),
                    ...collectOwnFields(stepRoot),
                  ]
                : [];
              if (check(active)) setStep(index + 1);
            }}
          />
        ) : (
          <Button
            label={str(p.submitLabel, 'Gửi')}
            disabled={
              r.busy || !fields.length || flag(p.disabled) || flag(p.loading)
            }
            onPress={submit}
          />
        )}
      </View>
    </Card>
  );
}
