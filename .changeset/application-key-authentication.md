---
"@logto/schemas": minor
"@logto/core": minor
---

let a confidential application prove itself with its own key, and require pushed authorization requests

Traditional web and machine-to-machine applications have three new optional `customClientMetadata` settings:

- `applicationAuthMethod`: `client_secret_basic` (default) or `private_key_jwt`. With `private_key_jwt`, the client secret is refused and PKCE is required.
- `applicationJwks`: the public keys that verify the assertions of the application.
- `pushedAuthorizationRequired`: refuse an authorization request that was not pushed first (RFC 9126).
