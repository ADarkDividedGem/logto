---
"@logto/core-kit": minor
"@logto/shared": minor
"@logto/core": minor
---

look leaked passwords up in a local file, and reject restricted words in disguise

- With the environment variable `PASSWORD_LIST_PATH`, the password policy looks leaked passwords up in that file, one password a line, instead of asking Have I Been Pwned. Case is ignored, and the reverse of a listed password or one with up to four characters added at one end is rejected too.
- `passwordPolicy.rejects.disguisedWords` rejects a password that is one of the restricted words once padding, spacing, look-alike characters or repetition are taken off, e.g. `Acme2026!!!!` for `acme`. It is off by default.
