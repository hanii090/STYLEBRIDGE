jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({}));
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn(),
  },
  Linking: {},
  Platform: { OS: 'ios' },
}));
