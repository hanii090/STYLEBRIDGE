jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({}));
jest.mock('react-native', () => ({
  Alert: {},
  Linking: {},
  Platform: { OS: 'ios' },
}));
