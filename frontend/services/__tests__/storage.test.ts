import { storageSet, _store } from '../storage';

describe('storageSet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should call _store.set with the correct key and value', () => {
    const setSpy = jest.spyOn(_store, 'set').mockImplementation(() => {});

    storageSet('test_key', 'test_value');

    expect(setSpy).toHaveBeenCalledTimes(1);
    expect(setSpy).toHaveBeenCalledWith('test_key', 'test_value');

    setSpy.mockRestore();
  });
});
