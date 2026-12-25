---
"@logto/core": patch
---

hash and verify Argon2 passwords with Node.js itself where it can (24.7 and later)

`hash-wasm` makes a WebAssembly memory of 8 MB for every password and leaves it to the garbage collector, which does not count it. Under repeated bursts of 40 sign-ups, an instance went past 1.8 GB and was killed for want of memory. Verification also ran on the main thread, about 60 ms for each password. The digests are the same, and older Node.js versions go on as before.
