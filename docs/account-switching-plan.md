# Multiple accounts and a simpler profile

Requested behavior: keep several accounts signed in on this browser, add another through the avatar, and switch between existing accounts at the top. Keep private datasets isolated. Remove the saved-status sentence, Pick your split, Your space and Private & synced copy. The profile shows email, name editing, password change, another-account login and sign out.

Implementation: an account-session manager owns one Supabase client/storage key per login slot. Preserve the existing default-key session on upgrade. Store only slot IDs in the account registry; Supabase retains and refreshes tokens. Keep the active slot per tab. Root renders a fresh keyed app for the selected client/user, and adding an account preserves the previous session with a cancel path. Route email callbacks to the originating slot. Logout affects only the selected account.

Verification: tests for restoration, adding/cancelling/failed login, switching, background refresh, selected-account logout, duplicate login and callback routing; password updates use the active client. Run all tests/typecheck/build, inspect mobile profile and header, and review isolation before publishing.

Implemented: independent SDK storage keys; restoration of the original session; active selection per tab; add-account login with a cancel path; account switchers at page/profile top; current/new password form; the requested text removals. Email redirects carry the originating slot so concurrent signup/reset emails cannot consume another account's PKCE verifier. Registry restoration rechecks current state after asynchronous work.

Checks: real SDK mock-transport tests verify separate tokens and Authorization headers for two accounts. Regression tests cover simultaneous restoration/login and older email links after another request. Browser inspection preserved the existing real login, checked profile/password fields, and verified add-account cancellation returns to the original history. No real user's password was changed during testing.

Final verification: 68 tests, TypeScript and production build pass. Independent review identified the asynchronous registry and email-slot races; both were reproduced with failing tests, fixed and reviewed again with no remaining P1/P2 findings.
