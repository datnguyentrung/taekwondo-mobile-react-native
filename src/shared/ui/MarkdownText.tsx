import { Fragment, useState } from "react";
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, fontFamilies, radii } from "@/theme";

type MarkdownTextProps = {
  children: string;
  baseColor?: string;
};

type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold_italic"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string }
  | { type: "strike"; value: string }
  | { type: "underline"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; label: string; url: string };

const INLINE_PATTERN =
  /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\n]+\*|~~[^~]+~~|<u>[^<]+<\/u>|`[^`\n]+`|\[[^\]]+\]\([^)]+\))/g;

const SAFE_URL_PATTERN = /^https?:\/\/[^\s]+$/i;

function parseInlineTokens(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(INLINE_PATTERN)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ type: "text", value: input.slice(lastIndex, idx) });
    }

    const raw = match[0];
    if (raw.startsWith("***") && raw.endsWith("***")) {
      tokens.push({ type: "bold_italic", value: raw.slice(3, -3) });
    } else if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push({ type: "italic", value: raw.slice(1, -1) });
    } else if (raw.startsWith("~~") && raw.endsWith("~~")) {
      tokens.push({ type: "strike", value: raw.slice(2, -2) });
    } else if (raw.startsWith("<u>") && raw.endsWith("</u>")) {
      tokens.push({ type: "underline", value: raw.slice(3, -4) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
      if (linkMatch) {
        tokens.push({
          type: "link",
          label: linkMatch[1],
          url: linkMatch[2].trim(),
        });
      } else {
        tokens.push({ type: "text", value: raw });
      }
    }

    lastIndex = idx + raw.length;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: "text", value: input.slice(lastIndex) });
  }

  return tokens;
}

function renderInline(input: string, baseColor: string, keyPrefix: string) {
  const tokens = parseInlineTokens(input);
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "bold_italic":
        return (
          <ThemedText
            key={key}
            type="body"
            style={[styles.baseText, styles.bold, styles.italic, { color: baseColor }]}
          >
            {token.value}
          </ThemedText>
        );
      case "bold":
        return (
          <ThemedText
            key={key}
            type="body"
            style={[styles.baseText, styles.bold, { color: baseColor }]}
          >
            {token.value}
          </ThemedText>
        );
      case "italic":
        return (
          <ThemedText
            key={key}
            type="body"
            style={[styles.baseText, styles.italic, { color: baseColor }]}
          >
            {token.value}
          </ThemedText>
        );
      case "strike":
        return (
          <ThemedText
            key={key}
            type="body"
            style={[styles.baseText, styles.strike, { color: baseColor }]}
          >
            {token.value}
          </ThemedText>
        );
      case "underline":
        return (
          <ThemedText
            key={key}
            type="body"
            style={[styles.baseText, styles.underline, { color: baseColor }]}
          >
            {token.value}
          </ThemedText>
        );
      case "code":
        return (
          <ThemedText key={key} type="bodySmall" style={styles.inlineCode}>
            {` ${token.value} `}
          </ThemedText>
        );
      case "link":
        if (!SAFE_URL_PATTERN.test(token.url)) {
          return <Fragment key={key}>{token.label}</Fragment>;
        }
        return (
          <ThemedText
            key={key}
            type="body"
            accessibilityRole="link"
            style={styles.link}
            onPress={() => {
              void Linking.openURL(token.url).catch(() => {});
            }}
          >
            {token.label}
          </ThemedText>
        );
      case "text":
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  if (!line.includes("|") && !line.includes("-")) return false;
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function computeTableColumnWidths(headers: string[], rows: string[][]): number[] {
  return headers.map((header, colIdx) => {
    const maxLen = Math.max(
      header.length,
      ...rows.map((r) => (r[colIdx] ?? "").length),
    );
    return Math.max(104, Math.min(260, Math.round(maxLen * 8.5 + 32)));
  });
}

function MarkdownTable({
  headers,
  rows,
  baseColor,
  tableKey,
}: {
  headers: string[];
  rows: string[][];
  baseColor: string;
  tableKey: number;
}) {
  const [availableWidth, setAvailableWidth] = useState(0);
  const widths = computeTableColumnWidths(headers, rows);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0);
  const contentWidth = Math.max(totalWidth, availableWidth);

  return (
    <View
      style={styles.tableOuter}
      onLayout={(e) => setAvailableWidth(e.nativeEvent.layout.width)}
    >
      <View style={styles.tableWrapper}>
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ width: contentWidth, minWidth: totalWidth }}>
            <View style={styles.tableHeaderRow}>
              {headers.map((header, colIdx) => (
                <View
                  key={`th-${colIdx}`}
                  style={[styles.tableCell, { width: widths[colIdx] }]}
                >
                  <ThemedText
                    type="bodySmall"
                    style={[styles.tableHeaderText, { color: baseColor }]}
                  >
                    {header}
                  </ThemedText>
                </View>
              ))}
            </View>
            {rows.map((row, rowIdx) => (
              <View key={`tr-${rowIdx}`} style={styles.tableBodyRow}>
                {headers.map((_, colIdx) => (
                  <View
                    key={`td-${rowIdx}-${colIdx}`}
                    style={[styles.tableCell, { width: widths[colIdx] }]}
                  >
                    <ThemedText
                      type="bodySmall"
                      style={[styles.tableCellText, { color: baseColor }]}
                    >
                      {renderInline(
                        row[colIdx] ?? "",
                        baseColor,
                        `td-${tableKey}-${rowIdx}-${colIdx}`,
                      )}
                    </ThemedText>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      {totalWidth > availableWidth && availableWidth > 0 ? (
        <ThemedText type="caption" style={styles.tableScrollHint}>
          Vuốt ngang để xem thêm cột →
        </ThemedText>
      ) : null}
    </View>
  );
}

export function MarkdownText({
  children,
  baseColor = Colors.light.text,
}: MarkdownTextProps) {
  const normalized = children.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Code block ```
    if (line.trimStart().startsWith("```")) {
      const codeLines: string[] = [];
      const language = line.trimStart().slice(3).trim();
      const blockStart = i;
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      elements.push(
        <View key={`code-${blockStart}`} style={styles.codeBlock}>
          {language ? (
            <ThemedText type="caption" style={styles.codeLang}>
              {language}
            </ThemedText>
          ) : null}
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator
            keyboardShouldPersistTaps="handled"
          >
            <ThemedText type="bodySmall" selectable style={styles.codeBlockText}>
              {codeLines.join("\n")}
            </ThemedText>
          </ScrollView>
        </View>,
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Markdown GFM Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const tableStart = i;
      const headers = splitTableCells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }
      elements.push(
        <MarkdownTable
          key={`table-${tableStart}`}
          headers={headers}
          rows={rows}
          baseColor={baseColor}
          tableKey={tableStart}
        />,
      );
      continue;
    }

    // Horizontal rule (---, ***, ___)
    if (/^\s*([-*_])\1\1+\s*$/.test(line)) {
      elements.push(<View key={`hr-${i}`} style={styles.hr} />);
      i += 1;
      continue;
    }

    // Headings # through ######
    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      const headingStyle = HEADING_STYLES[level];
      elements.push(
        <ThemedText
          key={`h${level}-${i}`}
          type="body"
          style={[headingStyle, { color: baseColor }]}
        >
          {renderInline(headingMatch[2], baseColor, `h${level}-${i}`)}
        </ThemedText>,
      );
      i += 1;
      continue;
    }

    // Blockquote (gộp các dòng > liên tiếp)
    if (line.trimStart().startsWith(">")) {
      const quoteStart = i;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith(">")) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ""));
        i += 1;
      }
      elements.push(
        <View key={`quote-${quoteStart}`} style={styles.quoteBlock}>
          <ThemedText
            type="body"
            style={[styles.baseText, styles.quoteText]}
          >
            {renderInline(
              quoteLines.join("\n"),
              Colors.light.textSecondary,
              `quote-${quoteStart}`,
            )}
          </ThemedText>
        </View>,
      );
      continue;
    }

    // Bullet list (-, *, +) hỗ trợ nested indent
    const bulletMatch = /^(\s*)([-*+])\s+(.*)$/.exec(line);
    if (bulletMatch) {
      const indentLevel = Math.min(3, Math.floor(bulletMatch[1].length / 2));
      const bulletChar = indentLevel > 0 ? "◦" : "•";
      elements.push(
        <View
          key={`ul-${i}`}
          style={[styles.listRow, { paddingLeft: 2 + indentLevel * 14 }]}
        >
          <ThemedText
            type="body"
            style={[styles.baseText, styles.listMarker, { color: baseColor }]}
          >
            {bulletChar}
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.baseText, styles.listBody, { color: baseColor }]}
          >
            {renderInline(bulletMatch[3], baseColor, `ul-${i}`)}
          </ThemedText>
        </View>,
      );
      i += 1;
      continue;
    }

    // Numbered list (1. ...) hỗ trợ nested indent
    const orderedMatch = /^(\s*)(\d+\.)\s+(.*)$/.exec(line);
    if (orderedMatch) {
      const indentLevel = Math.min(3, Math.floor(orderedMatch[1].length / 2));
      elements.push(
        <View
          key={`ol-${i}`}
          style={[styles.listRow, { paddingLeft: 2 + indentLevel * 14 }]}
        >
          <ThemedText
            type="body"
            style={[styles.baseText, styles.listMarker, { color: baseColor }]}
          >
            {orderedMatch[2]}
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.baseText, styles.listBody, { color: baseColor }]}
          >
            {renderInline(orderedMatch[3], baseColor, `ol-${i}`)}
          </ThemedText>
        </View>,
      );
      i += 1;
      continue;
    }

    // Regular paragraph line
    elements.push(
      <ThemedText
        key={`p-${i}`}
        type="body"
        style={[styles.baseText, { color: baseColor }]}
      >
        {renderInline(line, baseColor, `p-${i}`)}
      </ThemedText>,
    );
    i += 1;
  }

  return <View style={styles.container}>{elements}</View>;
}

const MONO_FONT = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

const styles = StyleSheet.create({
  container: {
    width: "100%",
    minWidth: 0,
    gap: 10,
  },
  baseText: {
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 16,
    lineHeight: 25,
    fontWeight: "400",
    flexShrink: 1,
  },
  bold: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontWeight: "600",
  },
  italic: {
    fontStyle: "italic",
  },
  strike: {
    textDecorationLine: "line-through",
  },
  underline: {
    textDecorationLine: "underline",
  },
  hr: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
    marginVertical: 4,
  },
  h1: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "700",
    marginTop: 4,
  },
  h2: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600",
    marginTop: 4,
  },
  h3: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "600",
    marginTop: 2,
  },
  h4: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
    marginTop: 2,
  },
  h5: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    marginTop: 2,
  },
  h6: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    marginTop: 2,
  },
  inlineCode: {
    fontFamily: MONO_FONT,
    fontSize: 14,
    backgroundColor: "#EFEFF2",
    color: "#1F2937",
    borderRadius: 4,
  },
  codeBlock: {
    backgroundColor: "#1E293B",
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  codeLang: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 16,
  },
  codeBlockText: {
    fontFamily: MONO_FONT,
    fontSize: 13.5,
    lineHeight: 20,
    color: "#F8FAFC",
  },
  quoteBlock: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.primary,
    paddingLeft: 12,
    paddingVertical: 2,
  },
  quoteText: {
    color: Colors.light.textSecondary,
    fontStyle: "italic",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  listMarker: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontWeight: "600",
  },
  listBody: {
    flex: 1,
    minWidth: 0,
  },
  link: {
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 16,
    lineHeight: 25,
    color: Colors.light.primary,
    textDecorationLine: "underline",
  },
  tableOuter: {
    width: "100%",
    minWidth: 0,
    gap: 6,
  },
  tableWrapper: {
    width: "100%",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: Colors.light.surface,
  },
  tableScrollHint: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: Colors.light.background,
  },
  tableBodyRow: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  tableCell: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: "center",
  },
  tableHeaderText: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "600",
  },
  tableCellText: {
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "400",
  },
});

const HEADING_STYLES = {
  1: styles.h1,
  2: styles.h2,
  3: styles.h3,
  4: styles.h4,
  5: styles.h5,
  6: styles.h6,
} as const;
