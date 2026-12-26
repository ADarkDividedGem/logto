import type { SentinelPolicy } from '../foundations/index.js';

/**
 * The default policy for this sentinel.
 *
 * - `maxAttempts`: 100
 * - `lockoutDuration`: 60 minutes
 * - `passwordLockout`: wrong passwords count
 */
export const defaultSentinelPolicy = Object.freeze({
  maxAttempts: 100,
  lockoutDuration: 60,
  passwordLockout: true,
} satisfies SentinelPolicy);
