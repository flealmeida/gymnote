# Custom splits and supplied brand assets

Use the two supplied PNGs unchanged for the header/login branding and app identity. Remove the obsolete device-import notice from the UI; do not delete the original browser data.

Add Create custom split after the split list. A native dialog accepts a name and a searchable checkbox list grouped/filterable by the original splits. Save private custom splits in Supabase with ordered references to existing exercise IDs, not copied exercises. A custom workout uses the same cards, favorites and one log per exercise/day, so history remains shared with the source exercise. Edit split reopens the picker. Expose custom splits in history tabs and the selected-calendar-day logger too.

Database: owner-scoped custom_splits and custom_split_exercises tables with composite ownership foreign keys, RLS and an atomic security-invoker save RPC. Keep personal lists separate from the file-based catalog, including empty lists. Validate names, duplicate selections and account isolation. Test references, shared log identity, atomic save failure and cross-account operations. Run all tests/build, inspect mobile UI, review, push and verify Pages deployment.

Verified: 75 unit/contract tests pass. Hosted transaction tests pass for shared exercise IDs, ordered membership, atomic failed saves, duplicate names, cross-account reads/writes and anonymous RPC denial. Browser inspection confirmed the supplied branding, removed notice and selection across source splits without saving test lists into the user's account. Source review found no blocking issues.
