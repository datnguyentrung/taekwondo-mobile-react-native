import type { ConfigContext, ExpoConfig } from "expo/config";

const APP_ID = "com.dat.taekwondomobile";
const ANDROID_GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON;

// expo-camera and expo-image-picker both write NSCameraUsageDescription.
const CAMERA_PERMISSION =
  "TaekLink dùng camera để nhận diện khuôn mặt khi điểm danh, đăng ký dữ liệu khuôn mặt và chụp ảnh đại diện.";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,

  name: "TaekLink",
  slug: "taekwondo-mobile",
  version: "2.0.0",
  platforms: ["ios", "android"],

  orientation: "default",
  icon: "./assets/logo/android/launchericon-512x512.png",
  scheme: "taekwondomobile",
  userInterfaceStyle: "automatic",

  ios: {
    icon: "./assets/logo/ios/1024.png",
    bundleIdentifier: APP_ID,

    googleServicesFile:
      process.env.GOOGLE_SERVICE_INFO_PLIST ??
      "./GoogleService-Info.plist",

    // Only HTTPS/TLS and the system Keychain are used (exempt encryption).
    config: { usesNonExemptEncryption: false },

    infoPlist: {
      UIBackgroundModes: ["remote-notification"],
      // Giữ để template Expo không bật NSAllowsArbitraryLoads; NSAllowsLocalNetworking
      // chỉ phục vụ backend HTTP trong mạng nội bộ khi phát triển.
      NSAppTransportSecurity: {
        NSAllowsArbitraryLoads: false,
        NSAllowsLocalNetworking: true,
      },
    },
  },

  android: {
    package: APP_ID,

    // This file is injected by the build environment and intentionally stays
    // outside Git. Android builds fail early when it is absent or invalid.
    googleServicesFile: ANDROID_GOOGLE_SERVICES_FILE,
    permissions: ["android.permission.POST_NOTIFICATIONS"],

    adaptiveIcon: {
      backgroundColor: "#FFFFFF",
      foregroundImage: "./assets/logo/android/launchericon-512x512.png",
    },

    predictiveBackGestureEnabled: false,
  },

  plugins: [
    "./plugins/withWindowsCmakePaths",
    "./plugins/withFirebaseNotificationIcon",
    "expo-router",
    "expo-sqlite",
    "expo-image",
    "expo-screen-orientation",
    "expo-navigation-bar",
    [
      "expo-notifications",
      {
        icon: "./assets/logo/android/notification-icon.png",
        color: "#D71113",
        defaultChannel: "general",
      },
    ],
    "expo-web-browser",

    [
      "expo-splash-screen",
      {
        backgroundColor: "#A9151A",
        image: "./assets/logo/android/launchericon-512x512.png",
        imageWidth: 104,
      },
    ],

    [
      "expo-font",
      {
        fonts: [
          "./node_modules/@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf",
          "./node_modules/@expo-google-fonts/roboto/500Medium/Roboto_500Medium.ttf",
          "./node_modules/@expo-google-fonts/roboto/600SemiBold/Roboto_600SemiBold.ttf",
          "./node_modules/@expo-google-fonts/roboto/800ExtraBold/Roboto_800ExtraBold.ttf",
        ],
      },
    ],

    [
      "expo-secure-store",
      {
        configureAndroidBackup: true,
        faceIDPermission: false,
      },
    ],

    [
      "expo-camera",
      {
        cameraPermission: CAMERA_PERMISSION,

        // App không ghi âm và không xin quyền này. Giữ chuỗi vì thư viện camera
        // tham chiếu API âm thanh, thiếu chuỗi thì App Store Connect có thể từ chối.
        microphonePermission:
          "TaekLink không ghi âm. Quyền này chỉ được khai báo do thư viện camera yêu cầu.",

        // Không tự thêm RECORD_AUDIO Android nếu chưa cần quay video có tiếng.
        recordAudioAndroid: false,

        // App không quét mã QR hay barcode.
        barcodeScannerEnabled: false,
      },
    ],

    [
      "expo-image-picker",
      {
        photosPermission:
          "TaekLink dùng ảnh bạn chọn để làm ảnh đại diện hoặc gửi ảnh chứng từ chuyển khoản.",

        cameraPermission: CAMERA_PERMISSION,

        // Không cần microphone chỉ để chọn/chụp ảnh.
        microphonePermission: false,
      },
    ],

    "@react-native-firebase/app",
    "@react-native-firebase/messaging",
    "@react-native-firebase/crashlytics",

    [
      "expo-build-properties",
      {
        ios: {
          useFrameworks: "dynamic",
        },
      },
    ],
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },

  extra: {
    apiUrlJava:
      process.env.EXPO_PUBLIC_API_URL_JAVA ?? "http://localhost:8080/api/v1",
    apiUrlAgent:
      process.env.EXPO_PUBLIC_API_URL_AGENT ??
      process.env.EXPO_PUBLIC_API_URL_FOG ??
      "http://localhost:8000",
    eas: {
      projectId: "e3b24282-1d01-4d4f-981d-4c28cdb43ee1",
    },
  },
});
