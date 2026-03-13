// services/imageUtils.ts — Image pipeline utilities
// Compression, validation, base64 conversion, permission handling
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Alert, Linking, Platform } from 'react-native';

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
  console.log('[imageUtils] requesting permission for:', type);
  const result = type === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();

  console.log(`[imageUtils] ${type} permission status:`, result.status, 'canAskAgain:', result.canAskAgain);

  if (result.status === 'granted') return true;

  // Permission permanently denied — prompt user to open Settings
  if (!result.canAskAgain) {
    const label = type === 'camera' ? 'Camera' : 'Photo Library';
    Alert.alert(
      `${label} Access Required`,
      `You have previously denied ${label.toLowerCase()} access. Please enable it in your device Settings to use this feature.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ],
    );
  }

  return false;
}

// ── Permission status helpers (used by profile toggles) ─────────────────────

export interface PermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
}

export async function getCameraPermissionStatus(): Promise<PermissionStatus> {
  const result = await ImagePicker.getCameraPermissionsAsync();
  return { granted: result.status === 'granted', canAskAgain: result.canAskAgain ?? true };
}

export async function getMediaLibraryPermissionStatus(): Promise<PermissionStatus> {
  const result = await ImagePicker.getMediaLibraryPermissionsAsync();
  return { granted: result.status === 'granted', canAskAgain: result.canAskAgain ?? true };
}

export async function requestCameraPermission(): Promise<boolean> {
  return requestPermission('camera');
}

export async function requestMediaLibraryPermission(): Promise<boolean> {
  return requestPermission('library');
}

export function openAppSettings(): void {
  Linking.openSettings();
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
  console.log('[imageUtils] pickFromGallery called');
  const hasPermission = await requestPermission('library');
  if (!hasPermission) {
    console.warn('[imageUtils] gallery permission denied');
    return { code: 'PERMISSION_DENIED', message: 'Gallery access denied. Enable in Settings.' };
  }
  console.log('[imageUtils] launching image library...');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [3, 4],
    quality: 1,
  });

  console.log('[imageUtils] gallery result canceled:', result.canceled);
  if (result.canceled) {
    return { code: 'CANCELLED', message: 'Cancelled' };
  }

  const asset = result.assets[0];
  try {
    const processed = await compressAndConvert(asset.uri);
    if (processed.sizeBytes > MAX_SIZE_MB * 1024 * 1024) {
      return { code: 'TOO_LARGE', message: `Image too large. Max ${MAX_SIZE_MB}MB after compression.` };
    }
    console.log('[imageUtils] gallery image processed, size:', processed.sizeBytes);
    return processed;
  } catch (err) {
    console.error('[imageUtils] gallery compress failed:', err);
    return { code: 'COMPRESS_FAILED', message: 'Failed to process image.' };
  }
}

export async function pickFromCamera(): Promise<ImagePickResult | ImagePickError> {
  console.log('[imageUtils] pickFromCamera called');
  const hasPermission = await requestPermission('camera');
  if (!hasPermission) {
    console.warn('[imageUtils] camera permission denied');
    return { code: 'PERMISSION_DENIED', message: 'Camera access denied. Enable in Settings.' };
  }
  console.log('[imageUtils] launching camera...');
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: [3, 4],
    quality: 1,
  });

  console.log('[imageUtils] camera result canceled:', result.canceled);
  if (result.canceled) {
    return { code: 'CANCELLED', message: 'Cancelled' };
  }

  const asset = result.assets[0];
  try {
    const processed = await compressAndConvert(asset.uri);
    console.log('[imageUtils] camera image processed, size:', processed.sizeBytes);
    return processed;
  } catch (err) {
    console.error('[imageUtils] camera compress failed:', err);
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
