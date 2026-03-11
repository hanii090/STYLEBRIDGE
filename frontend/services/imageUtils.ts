// services/imageUtils.ts — Image pipeline utilities
// Compression, validation, base64 conversion, permission handling
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

export interface ImagePickResult {
  uri: string;
  base64: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface ImagePickError {
  code: 'CANCELLED' | 'PERMISSION_DENIED' | 'TOO_LARGE' | 'INVALID_TYPE' | 'COMPRESS_FAILED';
  message: string;
}

const MAX_DIMENSION = 1024;
const COMPRESS_QUALITY = 0.72;
const MAX_SIZE_MB = 4;

async function requestPermission(type: 'camera' | 'library'): Promise<boolean> {
  if (type === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  }
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return status === 'granted';
}

async function compressAndConvert(uri: string): Promise<ImagePickResult> {
  const compressed = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_DIMENSION } }],
    { compress: COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );

  if (!compressed.base64) {
    throw new Error('Base64 conversion failed');
  }

  const sizeBytes = Math.ceil((compressed.base64.length * 3) / 4);

  return {
    uri: compressed.uri,
    base64: compressed.base64,
    width: compressed.width,
    height: compressed.height,
    sizeBytes,
  };
}

export async function pickFromGallery(): Promise<ImagePickResult | ImagePickError> {
  const hasPermission = await requestPermission('library');
  if (!hasPermission) {
    return { code: 'PERMISSION_DENIED', message: 'Gallery access denied. Enable in Settings.' };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [3, 4],
    quality: 1,
  });

  if (result.canceled) {
    return { code: 'CANCELLED', message: 'Cancelled' };
  }

  const asset = result.assets[0];
  try {
    const processed = await compressAndConvert(asset.uri);
    if (processed.sizeBytes > MAX_SIZE_MB * 1024 * 1024) {
      return { code: 'TOO_LARGE', message: `Image too large. Max ${MAX_SIZE_MB}MB after compression.` };
    }
    return processed;
  } catch {
    return { code: 'COMPRESS_FAILED', message: 'Failed to process image.' };
  }
}

export async function pickFromCamera(): Promise<ImagePickResult | ImagePickError> {
  const hasPermission = await requestPermission('camera');
  if (!hasPermission) {
    return { code: 'PERMISSION_DENIED', message: 'Camera access denied. Enable in Settings.' };
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [3, 4],
    quality: 1,
  });

  if (result.canceled) {
    return { code: 'CANCELLED', message: 'Cancelled' };
  }

  const asset = result.assets[0];
  try {
    const processed = await compressAndConvert(asset.uri);
    return processed;
  } catch {
    return { code: 'COMPRESS_FAILED', message: 'Failed to process image.' };
  }
}

export function isImageError(result: ImagePickResult | ImagePickError): result is ImagePickError {
  return 'code' in result;
}

export function formatImageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}
