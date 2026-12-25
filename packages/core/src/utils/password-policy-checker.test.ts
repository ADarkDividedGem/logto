import { isPasswordListed } from './password-policy-checker.js';

const list = new Set(['trustno1forever', 'password123']);

describe('isPasswordListed()', () => {
  it.each([
    'password123',
    'PassWord123',
    '321drowssap',
    'Password123!',
    '!!Password123',
    'trustno1forever2026',
  ])('should find %s', (password) => {
    expect(isPasswordListed(password, list)).toBe(true);
  });

  it.each(['Password123!!!!!', '!Password123!', 'purple-kettle-harbour', ''])(
    'should not find "%s"',
    (password) => {
      expect(isPasswordListed(password, list)).toBe(false);
    }
  );
});
