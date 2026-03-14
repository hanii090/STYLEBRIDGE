import { isImageError, ImagePickResult, ImagePickError } from '../imageUtils';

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
