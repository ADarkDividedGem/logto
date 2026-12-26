import { describe, expect, it } from 'vitest';

import { isDisguisedWord } from './password-disguise.js';
import { PasswordPolicyChecker } from './password-policy.js';

const words = ['Stairwell', 'our stairwell', 'committee', 'password'];

describe('isDisguisedWord()', () => {
  it.each([
    'Stairwell2026!',
    'St@irw3ll!!!',
    'our-stairwell',
    '***committee123456',
    'c.o.m.m.i.t.t.e.e',
    'passwordpassword',
    'P4ssw0rd!2026',
    'qwertyuiop12',
    '0987654321098',
    'ab1ab1ab1ab1',
    'aaaabbbbaaaa',
  ])('should reject %s', (password) => {
    expect(isDisguisedWord(password, words)).toBe(true);
  });

  it.each(['mystairwellkey', 'purple-kettle-harbour', '!$%&*()-_=+#', 'Quill-7f3a-Tarn'])(
    'should accept %s',
    (password) => {
      expect(isDisguisedWord(password, words)).toBe(false);
    }
  );
});

describe('PasswordPolicyChecker with disguised words', () => {
  const rejects = { pwned: false, repetitionAndSequence: false, userInfo: false, words };

  it('should reject a padded word only when asked to', async () => {
    const padded = 'Stairwell2026!';

    expect(await new PasswordPolicyChecker({ rejects }).check(padded)).toEqual([]);
    expect(
      await new PasswordPolicyChecker({ rejects: { ...rejects, disguisedWords: true } }).check(
        padded
      )
    ).toEqual([{ code: 'password_rejected.restricted.words' }]);
  });

  it('should report the same issue once', async () => {
    expect(
      await new PasswordPolicyChecker({ rejects: { ...rejects, disguisedWords: true } }).check(
        'committee1'
      )
    ).toEqual([{ code: 'password_rejected.restricted.words' }]);
  });
});
