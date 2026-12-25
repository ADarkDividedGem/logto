import { argon2id, argon2Verify as wasmArgon2Verify } from 'hash-wasm';

import { argon2Verify, isNativeArgon2Available, nativeArgon2iEncrypt } from './argon2.js';

describe('argon2Verify()', () => {
  it('agrees with hash-wasm on a digest of another library', async () => {
    const digest = await argon2id({
      password: 'pässword',
      salt: new Uint8Array(12).fill(7),
      iterations: 2,
      parallelism: 2,
      memorySize: 64,
      hashLength: 24,
      outputType: 'encoded',
    });

    await expect(argon2Verify('pässword', digest)).resolves.toBe(true);
    await expect(argon2Verify('password', digest)).resolves.toBe(false);
  });
});

(isNativeArgon2Available ? describe : describe.skip)('nativeArgon2iEncrypt()', () => {
  it('writes a digest that hash-wasm accepts, with a new salt each time', async () => {
    const [first, second] = await Promise.all([
      nativeArgon2iEncrypt('foo'),
      nativeArgon2iEncrypt('foo'),
    ]);

    expect(first).toMatch(/^\$argon2i\$v=19\$m=8192,t=8,p=1\$/);
    expect(first).not.toBe(second);
    await expect(wasmArgon2Verify({ password: 'foo', hash: first })).resolves.toBe(true);
    await expect(argon2Verify('foo', first)).resolves.toBe(true);
    await expect(argon2Verify('bar', first)).resolves.toBe(false);
  });
});
