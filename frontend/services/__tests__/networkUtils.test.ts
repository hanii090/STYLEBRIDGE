import { Alert } from 'react-native';
import { showNetworkErrorAlert } from '../networkUtils';

describe('showNetworkErrorAlert', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    alertSpy = jest.spyOn(Alert, 'alert');
    alertSpy.mockClear();
  });

  afterAll(() => {
    alertSpy.mockRestore();
  });

  it('should call Alert.alert with correct message and OK button when no onRetry callback is provided', () => {
    const error = new Error('Network connection lost');
    showNetworkErrorAlert(error);

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy).toHaveBeenCalledWith(
      'Connection Error',
      'Network connection lost. Please check your internet and try again.',
      [{ text: 'OK' }]
    );
  });

  it('should call Alert.alert with Cancel and Try Again buttons when onRetry callback is provided', () => {
    const error = new Error('Something went wrong');
    const onRetry = jest.fn();

    showNetworkErrorAlert(error, onRetry);

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy).toHaveBeenCalledWith(
      'Connection Error',
      'Something went wrong',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Try Again', onPress: onRetry },
      ]
    );
  });

  it('should trigger onRetry callback when Try Again button is pressed', () => {
    const error = new Error('Another error');
    const onRetry = jest.fn();

    showNetworkErrorAlert(error, onRetry);

    const buttons = alertSpy.mock.calls[0][2];
    const tryAgainButton = buttons?.find((btn: any) => btn.text === 'Try Again');

    expect(tryAgainButton).toBeDefined();

    if (tryAgainButton?.onPress) {
      tryAgainButton.onPress();
    }

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
