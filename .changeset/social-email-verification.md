---
"@logto/schemas": minor
"@logto/phrases": minor
"@logto/experience": minor
"@logto/core": minor
---

add `socialSignIn.requireEmailVerification`

When it is on, the email address of a social identity is verified with a code before an account is linked to the identity or created from it. It is not asked when the provider hosts the mailbox itself: Google for a Gmail address, or for the domain of a Google Workspace. It is off by default.
