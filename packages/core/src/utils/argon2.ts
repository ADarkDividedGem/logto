import * as crypto from 'node:crypto';
import { promisify } from 'node:util';

import { argon2Verify as wasmArgon2Verify } from 'hash-wasm';

/**
 * Argon2 of Node.js itself, which exists since 24.7. It hashes off the main thread and gives its
 * memory back at once. `hash-wasm` makes a WebAssembly memory for every hash and leaves it to the
 * garbage collector, which does not see how much it is: a burst of sign-ups could take gigabytes.
 */
const nativeArgon2 = Reflect.has(crypto, 'argon2') ? promisify(crypto.argon2) : undefined;

export const isNativeArgon2Available = nativeArgon2 !== undefined;

const toUnpaddedBase64 = (value: Uint8Array) =>
  Buffer.from(value).toString('base64').replace(/=+$/, '');

/** Hashes a password the way `workers/tasks/argon2i.ts` does, with Argon2 of Node.js itself. */
export const nativeArgon2iEncrypt = async (password: string): Promise<string> => {
  if (!nativeArgon2) {
    throw new Error('This version of Node.js has no Argon2.');
  }

  const nonce = crypto.randomBytes(16);
  const parameters = { parallelism: 1, memory: 8 * 1024, passes: 8 };
  const hash = await nativeArgon2('argon2i', {
    message: password,
    nonce,
    tagLength: 32,
    ...parameters,
  });

  return `$argon2i$v=19$m=${parameters.memory},t=${parameters.passes},p=${parameters.parallelism}$${toUnpaddedBase64(nonce)}$${toUnpaddedBase64(hash)}`;
};

const algorithms = Object.freeze(['argon2i', 'argon2d', 'argon2id'] as const);
const findAlgorithm = (name?: string) => algorithms.find((algorithm) => algorithm === name);

const digestRegex =
  /^\$(argon2(?:id|i|d))\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\d+/A-Za-z]+)\$([\d+/A-Za-z]+)$/;

/** Verifies an encoded Argon2 digest whose cost has been checked. */
export const argon2Verify = async (password: string, digest: string): Promise<boolean> => {
  const [, name, memory, passes, parallelism, nonce, hash] = digestRegex.exec(digest) ?? [];
  const algorithm = findAlgorithm(name);

  if (!nativeArgon2 || !algorithm || !nonce || !hash) {
    return wasmArgon2Verify({ password, hash: digest });
  }

  const expected = Buffer.from(hash, 'base64');
  const actual = await nativeArgon2(algorithm, {
    message: password,
    nonce: Buffer.from(nonce, 'base64'),
    parallelism: Number(parallelism),
    tagLength: expected.length,
    memory: Number(memory),
    passes: Number(passes),
  });

  return crypto.timingSafeEqual(actual, expected);
};
