import { Platform } from "react-native";

/**
 * App Review Guideline 5.1.1(v) forbids storing social network tokens off the device, and this app
 * saves them on the server. iOS therefore never collects a token; channels and metrics stay readable.
 */
export const SOCIAL_TOKEN_ENTRY_ENABLED = Platform.OS !== "ios";

export const SOCIAL_TOKEN_ENTRY_UNAVAILABLE_MESSAGE =
  "Kết nối kênh không khả dụng trên thiết bị này. Vui lòng liên hệ quản trị viên hệ thống.";
