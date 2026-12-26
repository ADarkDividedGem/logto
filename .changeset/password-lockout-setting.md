---
"@logto/schemas": minor
"@logto/core": minor
---

add `sentinelPolicy.passwordLockout` to keep wrong passwords from locking an identifier

It defaults to `true`, the current behavior. When it is `false`, wrong passwords no longer count towards the lockout and a lockout does not refuse the right password, so nobody can lock an account out by submitting wrong passwords for it. Verification codes and MFA factors keep their limits.
