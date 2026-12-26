---
"@logto/core": minor
---

return when the password of a user was last set from the management API

The user routes of the management API now return `passwordUpdatedAt`, in milliseconds since the epoch. An application can tell from it whether a session it holds is older than the password. It is `null` when no password was set, or when it was set before Logto recorded the time.
