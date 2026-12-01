import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Empty, Txt, useUiTheme } from './primitives';
import { getCell, normalizeColumns } from './table-model';
import { array, format } from './utils';

export { normalizeColumns } from './table-model';

export function DataTable({
  columns,
  rows,
}: {
  columns: unknown;
  rows: unknown;
}) {
  const t = useUiTheme();
  const [available, setAvailable] = React.useState(0);
  const cols = normalizeColumns(columns, rows);
  const data = array(rows);
  if (!cols.length) return <Empty />;

  const total = cols.reduce((s, c) => s + c.width, 0);
  // Phân phối phần chiều rộng còn dư nhưng không vượt quá maxWidth của từng cột.
  const remaining = Math.max(0, available - total);
  const totalHeadroom = cols.reduce(
    (s, c) => s + Math.max(0, c.maxWidth - c.width),
    0,
  );
  const colWidths = cols.map((c) => {
    if (remaining <= 0 || totalHeadroom <= 0) return c.width;
    const headroom = Math.max(0, c.maxWidth - c.width);
    return c.width + Math.min(headroom, (remaining * headroom) / totalHeadroom);
  });
  const tableWidth = Math.max(
    total,
    colWidths.reduce((s, w) => s + w, 0),
  );

  return (
    <View
      onLayout={(e) => setAvailable(e.nativeEvent.layout.width)}
      style={{ width: '100%', minWidth: 0, gap: 6 }}
    >
      <View
        style={{
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.border,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: t.surface,
        }}
      >
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ width: Math.max(tableWidth, available), minWidth: total }}>
            <View style={{ flexDirection: 'row', backgroundColor: t.subtle }}>
              {cols.map((c, idx) => (
                <View
                  key={`${c.key}-${c.index}`}
                  style={{
                    width: colWidths[idx],
                    paddingHorizontal: 12,
                    paddingVertical: 11,
                  }}
                >
                  <Txt kind="tableHeader" style={{ textAlign: c.align }}>
                    {c.title}
                  </Txt>
                </View>
              ))}
            </View>
            {data.map((row, r) => (
              <View
                key={r}
                style={{
                  flexDirection: 'row',
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderColor: t.border,
                }}
              >
                {cols.map((c, idx) => (
                  <View
                    key={`${c.key}-${c.index}`}
                    style={{
                      width: colWidths[idx],
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                    }}
                  >
                    <Txt
                      kind="tableCell"
                      style={{
                        textAlign: c.align,
                        fontVariant:
                          c.align === 'right' ? ['tabular-nums'] : undefined,
                      }}
                      lines={c.nowrap ? 1 : undefined}
                    >
                      {format(getCell(row, c), c.format, c.currency)}
                    </Txt>
                  </View>
                ))}
              </View>
            ))}
            {!data.length ? (
              <View style={{ padding: 12 }}>
                <Empty />
              </View>
            ) : null}
          </View>
        </ScrollView>
      </View>
      {total > available && available > 0 ? (
        <Txt kind="caption">Vuốt ngang để xem thêm cột →</Txt>
      ) : null}
    </View>
  );
}
