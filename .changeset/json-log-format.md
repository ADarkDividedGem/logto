---
"@logto/shared": minor
"@logto/core": minor
---

add `LOG_FORMAT=json` to write the console as one JSON object a line

Audit events are written there too, with the event, result, error code, user, application and request IDs, a fingerprint of the session, and nothing else. Requests are written with their path and without their query string, which can hold an authorization code. Without the setting, the console stays as it is.

A failed verification now records the ID of the account that was tried, if there is one, so failed attempts can be counted by account.
