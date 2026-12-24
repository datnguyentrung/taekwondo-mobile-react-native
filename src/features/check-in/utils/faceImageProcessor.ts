import { Image } from 'react-native';

export type ProcessFaceImageOptions = {
  photoUri: string;
  imageWidth?: number;
  imageHeight?: number;
  maxDimension?: number; // default 640 px
  quality?: number; // default 0.80 (80% JPEG quality)
};

export type ProcessFaceImageResult = {
  uri: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  isProcessed: boolean;
};

type ManipulatorAction = { resize: { width?: number; height?: number } };

interface ImageManipulatorModule {
  manipulateAsync: (
    uri: string,
    actions?: ManipulatorAction[],
    saveOptions?: { compress?: number; format?: string },
  ) => Promise<{ uri: string; width: number; height: number }>;
  SaveFormat: {
    JPEG: string;
    PNG: string;
    WEBP?: string;
  };
}

function getImageManipulator(): ImageManipulatorModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-image-manipulator');
    if (mod && typeof mod.manipulateAsync === 'function') {
      return mod as ImageManipulatorModule;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Retrieves the dimensions of an image via Image.getSize.
 */
export async function getImageDimensions(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => {
        if (__DEV__) console.warn('[FaceImageProcessor] ⚠️ Không lấy được kích thước ảnh:', error);
        resolve({ width: 1728, height: 2304 });
      },
    );
  });
}

/**
 * Resizes the original image without cropping and compresses it as JPEG.
 */
export async function processFaceImageForCheckIn({
  photoUri,
  imageWidth,
  imageHeight,
  maxDimension = 640,
  quality = 0.8,
}: ProcessFaceImageOptions): Promise<ProcessFaceImageResult> {
  const normalizedUri = photoUri.startsWith('file://') ? photoUri : `file://${photoUri}`;

  let originalWidth = imageWidth;
  let originalHeight = imageHeight;

  if (!originalWidth || !originalHeight) {
    try {
      const dimensions = await getImageDimensions(normalizedUri);
      originalWidth = dimensions.width;
      originalHeight = dimensions.height;
    } catch {
      originalWidth = 1728;
      originalHeight = 2304;
    }
  }

  const manipulator = getImageManipulator();

  if (!manipulator) {
    if (__DEV__) console.warn(
      "[FaceImageProcessor] ⚠️ Native module 'ExpoImageManipulator' chưa được build vào ứng dụng (Cần chạy 'npx expo run:android' để biên dịch native). Tạm thời gửi ảnh gốc.",
    );
    return {
      uri: normalizedUri,
      width: originalWidth,
      height: originalHeight,
      originalWidth,
      originalHeight,
      isProcessed: false,
    };
  }

  if (__DEV__) console.log('[FaceImageProcessor] 🖼️ Resize ảnh gốc, không crop:', {
    original: { width: originalWidth, height: originalHeight },
    maxDimension,
    quality,
  });

  const actions: ManipulatorAction[] = [];

  if (originalWidth > maxDimension || originalHeight > maxDimension) {
    const scale = Math.min(maxDimension / originalWidth, maxDimension / originalHeight);
    const targetWidth = Math.round(originalWidth * scale);
    const targetHeight = Math.round(originalHeight * scale);

    actions.push({
      resize: {
        width: targetWidth,
        height: targetHeight,
      },
    });
  }

  // Resize + compress only; do not derive a crop from preview coordinates.
  const result = await manipulator.manipulateAsync(normalizedUri, actions, {
    compress: quality,
    format: manipulator.SaveFormat.JPEG || 'jpeg',
  });

  if (__DEV__) console.log('[FaceImageProcessor] ✅ Xử lý ảnh hoàn tất:', {
    resultUri: result.uri,
    width: result.width,
    height: result.height,
    quality: `${Math.round(quality * 100)}%`,
  });

  return {
    uri: result.uri,
    width: result.width,
    height: result.height,
    originalWidth,
    originalHeight,
    isProcessed: true,
  };
}
