import { isImageError, ImagePickResult, ImagePickError, formatImageSize } from '../imageUtils';

describe('isImageError', () => {
  it('should return true for an ImagePickError', () => {
    const error: ImagePickError = {
      code: 'CANCELLED',
      message: 'User cancelled image picker'
    };
    expect(isImageError(error)).toBe(true);
  });

  it('should return false for an ImagePickResult', () => {
    const result: ImagePickResult = {
      uri: 'file://path/to/image.jpg',
      base64: 'base64string...',
      width: 100,
      height: 100,
      sizeBytes: 1024
    };
    expect(isImageError(result)).toBe(false);
  });
});

describe('formatImageSize', () => {
  it('should format sizes less than 1024 bytes as B', () => {
    expect(formatImageSize(0)).toBe('0B');
    expect(formatImageSize(500)).toBe('500B');
    expect(formatImageSize(1023)).toBe('1023B');
  });

  it('should format sizes less than 1MB as KB', () => {
    expect(formatImageSize(1024)).toBe('1KB');
    expect(formatImageSize(1536)).toBe('2KB'); // 1536 / 1024 = 1.5, toFixed(0) is '2'
    expect(formatImageSize(1048575)).toBe('1024KB'); // 1048575 / 1024 = 1023.99..., toFixed(0) is '1024'
  });

  it('should format sizes 1MB and larger as MB', () => {
    expect(formatImageSize(1048576)).toBe('1.0MB'); // 1MB
    expect(formatImageSize(1572864)).toBe('1.5MB'); // 1.5MB
    expect(formatImageSize(10485760)).toBe('10.0MB'); // 10MB
  });
});
