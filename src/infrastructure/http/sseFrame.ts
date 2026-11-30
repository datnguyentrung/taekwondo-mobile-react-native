export type ParsedSseFrame = {
  id?: string;
  event?: string;
  data?: string;
};

export function parseSseFrame(frame: string): ParsedSseFrame | null {
  const parsed: ParsedSseFrame = {};
  const data: string[] = [];

  for (const line of frame.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    const separator = line.indexOf(':');
    const field = separator < 0 ? line : line.slice(0, separator);
    const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');
    if (field === 'id') parsed.id = value;
    if (field === 'event') parsed.event = value;
    if (field === 'data') data.push(value);
  }

  if (data.length) parsed.data = data.join('\n');
  return parsed.id || parsed.event || parsed.data ? parsed : null;
}

