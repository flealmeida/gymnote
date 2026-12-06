# Supabase integration

Approved scope: email/password signup, login/logout, private data and cross-device access. Preserve the existing UI, daily upserts, historical entries and local prototype data. Offline synchronization remains deferred.

Use the official Supabase browser client and the existing publishable environment variables. Gate the app on authentication; remount account state on user changes. Profiles hold display names. Exercises, favorites, ordering and logs belong to the authenticated user. Composite ownership foreign keys and RLS enforce isolation. Uploaded images use a private bucket with a user-ID path prefix. Bundled catalog images stay in the app build.

- [x] Create schema and private storage policies; verify isolation with two users inside a rolled-back SQL test.
- [x] Add a cloud repository behind the current persistence interface, including pagination and daily upserts.
- [x] Add signup, login, confirmation handling and logout, with native accessible forms.
- [x] Offer an explicit import of this browser's original history to the signed-in account; keep the original device data intact and preserve existing cloud entries on conflict.
- [x] Test repository contracts, errors, schema isolation and the mobile auth interface. Run the full test suite/build and security advisors.

Verification: 55 unit/contract tests pass; TypeScript and production build pass; hosted two-user isolation test passed and rolled back; mobile signup/signin forms inspected. User configured local Site URL and redirect allowlist and signed in; the real account's private catalog and persisted session were verified after reload. Invalid-login handling was tested in a separate localhost tab. Password recovery still needs the user's inbox for full end-to-end verification. Security advisors reported only leaked-password protection disabled (a Pro-plan option); schema/performance/health checks completed.

No passwords or administrative keys in source. No automatic association of local history with arbitrary accounts. No automatic deployment or GitHub push as part of this phase.
