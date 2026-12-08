import type { MarketingContentType } from "@/contract/java-enums";
import type { ContentType } from "./marketing.types";

const toApi = {
  video: "VIDEO", reel_shorts: "SHORT_VIDEO", post: "ARTICLE", image: "IMAGE", other: "OTHER",
} as const satisfies Record<ContentType, MarketingContentType>;
const fromApi = {
  VIDEO: "video", SHORT_VIDEO: "reel_shorts", ARTICLE: "post", IMAGE: "image", OTHER: "other",
} as const satisfies Record<MarketingContentType, ContentType>;

export function toApiContentType(value: ContentType): MarketingContentType {
  return toApi[value];
}
export function fromApiContentType(value: unknown): ContentType {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(fromApi, value)
    ? fromApi[value as MarketingContentType] : "other";
}
