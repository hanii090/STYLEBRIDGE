import { parseDeepLink } from '../deepLinking';
import * as Linking from 'expo-linking';

jest.mock('expo-linking', () => ({
  parse: jest.fn(),
}));

describe('parseDeepLink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockLinkingParse = (path: string) => {
    (Linking.parse as jest.Mock).mockReturnValue({ path });
  };

  it('should return tryon for empty path or root', () => {
    mockLinkingParse('');
    expect(parseDeepLink('zeba://')).toEqual({ screen: 'tryon' });

    mockLinkingParse('/');
    expect(parseDeepLink('zeba:///')).toEqual({ screen: 'tryon' });
  });

  it('should parse tryon and try-on routes', () => {
    mockLinkingParse('tryon');
    expect(parseDeepLink('zeba://tryon')).toEqual({ screen: 'tryon' });

    mockLinkingParse('try-on');
    expect(parseDeepLink('zeba://try-on')).toEqual({ screen: 'tryon' });
  });

  it('should parse explore route', () => {
    mockLinkingParse('explore');
    expect(parseDeepLink('zeba://explore')).toEqual({ screen: 'explore' });
  });

  it('should parse wardrobe and saved routes', () => {
    mockLinkingParse('wardrobe');
    expect(parseDeepLink('zeba://wardrobe')).toEqual({ screen: 'wardrobe' });

    mockLinkingParse('saved');
    expect(parseDeepLink('zeba://saved')).toEqual({ screen: 'wardrobe' });
  });

  it('should parse profile route', () => {
    mockLinkingParse('profile');
    expect(parseDeepLink('zeba://profile')).toEqual({ screen: 'profile' });
  });

  it('should parse chat route', () => {
    mockLinkingParse('chat');
    expect(parseDeepLink('zeba://chat')).toEqual({ screen: 'chat' });
  });

  it('should parse paywall, upgrade, and pro routes', () => {
    mockLinkingParse('paywall');
    expect(parseDeepLink('zeba://paywall')).toEqual({ screen: 'paywall' });

    mockLinkingParse('upgrade');
    expect(parseDeepLink('zeba://upgrade')).toEqual({ screen: 'paywall' });

    mockLinkingParse('pro');
    expect(parseDeepLink('zeba://pro')).toEqual({ screen: 'paywall' });
  });

  describe('referral route', () => {
    it('should parse referral route with code and convert to uppercase', () => {
      mockLinkingParse('referral/abc123');
      expect(parseDeepLink('zeba://referral/abc123')).toEqual({ screen: 'referral', code: 'ABC123' });

      mockLinkingParse('refer/xyz890');
      expect(parseDeepLink('zeba://refer/xyz890')).toEqual({ screen: 'referral', code: 'XYZ890' });
    });

    it('should fallback to profile route if no referral code is provided', () => {
      mockLinkingParse('referral');
      expect(parseDeepLink('zeba://referral')).toEqual({ screen: 'profile' });

      mockLinkingParse('refer');
      expect(parseDeepLink('zeba://refer')).toEqual({ screen: 'profile' });
    });
  });

  describe('look route', () => {
    it('should parse look route with ID', () => {
      mockLinkingParse('look/123-abc');
      expect(parseDeepLink('zeba://look/123-abc')).toEqual({ screen: 'look', id: '123-abc' });
    });

    it('should fallback to wardrobe route if no look ID is provided', () => {
      mockLinkingParse('look');
      expect(parseDeepLink('zeba://look')).toEqual({ screen: 'wardrobe' });
    });
  });

  it('should return null for unknown routes', () => {
    mockLinkingParse('unknown-route');
    expect(parseDeepLink('zeba://unknown-route')).toBeNull();

    mockLinkingParse('some/random/path');
    expect(parseDeepLink('zeba://some/random/path')).toBeNull();
  });

  it('should handle errors thrown by Linking.parse safely and return null', () => {
    (Linking.parse as jest.Mock).mockImplementation(() => {
      throw new Error('Invalid URL');
    });

    expect(parseDeepLink('invalid://url')).toBeNull();
  });
});
