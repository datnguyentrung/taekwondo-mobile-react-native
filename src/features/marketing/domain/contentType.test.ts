import { MarketingContentTypeContract } from "@/contract/java-enums";
import { fromApiContentType, toApiContentType } from "./contentType";
import { mapContentDtoToItem } from "../api/marketing.mapper";

it.each([
  ["video", "VIDEO"], ["reel_shorts", "SHORT_VIDEO"], ["post", "ARTICLE"], ["image", "IMAGE"], ["other", "OTHER"],
] as const)("maps %s to %s and back", (ui, api) => {
  expect(toApiContentType(ui)).toBe(api);
  expect(fromApiContentType(api)).toBe(ui);
  expect(mapContentDtoToItem({contentType: api}).contentType).toBe(ui);
});
it("covers every backend enum value", () => {
  for (const code of MarketingContentTypeContract.codes) expect(toApiContentType(fromApiContentType(code))).toBe(code);
});
it.each([null, undefined, "UNKNOWN", "POST", "REEL_SHORTS", "__proto__"])("handles unsupported response %s", value => {
  expect(fromApiContentType(value)).toBe("other");
});
