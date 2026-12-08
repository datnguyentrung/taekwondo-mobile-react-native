import {
  detectPlatformFromUrl,
  isValidContentUrl,
  normalizeContentUrl,
} from "./contentUrl";

describe("contentUrl domain helpers", () => {
  it("normalizes trailing slashes and host casing", () => {
    expect(
      normalizeContentUrl("  https://WWW.Facebook.com/posts/123/  "),
    ).toBe("https://www.facebook.com/posts/123");
    expect(
      normalizeContentUrl("https://www.facebook.com/posts/123"),
    ).toBe(normalizeContentUrl("https://www.facebook.com/posts/123/"));
  });

  it("validates http and https URLs", () => {
    expect(isValidContentUrl("https://www.facebook.com/posts/123")).toBe(true);
    expect(isValidContentUrl("http://tiktok.com/@tkd/video/1")).toBe(true);
    expect(isValidContentUrl("not-a-url")).toBe(false);
    expect(isValidContentUrl("ftp://example.com/file")).toBe(false);
    expect(isValidContentUrl("")).toBe(false);
  });

  it("detects supported social platforms from URL", () => {
    expect(detectPlatformFromUrl("https://fb.watch/abc")).toBe("facebook");
    expect(detectPlatformFromUrl("https://www.tiktok.com/@a/video/1")).toBe(
      "tiktok",
    );
    expect(detectPlatformFromUrl("https://youtu.be/xyz")).toBe("youtube");
    expect(detectPlatformFromUrl("https://instagram.com/p/123")).toBe(
      "instagram",
    );
    expect(detectPlatformFromUrl("https://example.com/post")).toBeNull();
  });
});
