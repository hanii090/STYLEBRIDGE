import { getOnboardingQuiz, STORAGE_KEYS, storageSet, storageDelete } from '../storage';

describe('getOnboardingQuiz', () => {
  afterEach(() => {
    storageDelete(STORAGE_KEYS.ONBOARDING_QUIZ);
  });

  it('should return null when no raw data is found', () => {
    const result = getOnboardingQuiz();
    expect(result).toBeNull();
  });

  it('should return parsed OnboardingQuiz when raw data is valid JSON', () => {
    const validQuizData = {
      occasions: ['work', 'casual'],
      aesthetics: ['minimalist'],
      budget: '$$'
    };
    storageSet(STORAGE_KEYS.ONBOARDING_QUIZ, JSON.stringify(validQuizData));

    const result = getOnboardingQuiz();
    expect(result).toEqual(validQuizData);
  });

  it('should return null when raw data is invalid JSON', () => {
    storageSet(STORAGE_KEYS.ONBOARDING_QUIZ, 'invalid-json-data');

    const result = getOnboardingQuiz();
    expect(result).toBeNull();
  });
});
