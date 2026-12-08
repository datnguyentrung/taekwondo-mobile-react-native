export const CONTENT_TITLE_MAX_LENGTH = 200;

/** Match Java's UTF-16 length limit without splitting an emoji surrogate pair. */
export function limitContentTitle(title: string): string {
  return title.slice(0, CONTENT_TITLE_MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, '');
}
