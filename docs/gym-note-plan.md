# Gym Note Implementation Plan

**Goal:** Replace the Expo library with the approved fast, offline-capable workout log prototype.
**Architecture:** React + TypeScript + Vite; native dialog; IndexedDB repository; static asset catalogue; service worker caches shell and exercises.
**Spec:** docs/gym-note-design.md (approved).

## Constraints
Preserve Images and .git. Work in the current repository as explicitly requested. Do not push, publish, or connect Supabase. Exact requested palette, Helvetica typography, English UI, minimum 44px targets, no tracking beyond max weight and reps.

## Tasks
- [x] 1. Remove the old Expo application and dataset and obsolete plans; scaffold the root project and build an asset catalogue from Images. Preserve the approved design and this plan. Keep environment-owned tool files.
- [x] 2. Test local dates, input validation, user/exercise/date upsert, previous-session selection, and weight history statistics. Implement src/domain.ts.
- [x] 3. Test IndexedDB persistence: fresh seed, reload, image blobs, ordered exercises, and log upserts. Implement src/storage.ts.
- [x] 4. Build home, split grid, log modal, history picker/chart, exercise manager and local profile. Inspect at 390px and desktop. Browser checks cover save/edit/reload, validation, upload/reload, name editing and Escape/focus.
- [x] 5. Add manifest and app icons. Offline app loading explicitly deferred by the user's subsequent instruction. Document running and the deferred Supabase phase.
- [x] 6. Run type-check, tests, production build and browser QA; independent final review; fix material findings; leave a runnable local preview. No commit/push requested.

## Review focus
Calendar dates near midnight/DST; edits must never duplicate today's entry; today's values must not replace the earlier-date reference; storage failures must preserve input; navigation must not cover the last card; uploaded images must survive reload and offline use.

## Execution record
Ruling: implement inline in the current checkout — the user explicitly approved replacing this repository and proceeding, so no further plan/worktree confirmation is needed.
Ruling: retain environment-owned AGENTS.md; keep new design/plan docs and remove obsolete app documents. Git history remains untouched.
Ruling: offline loading removed from this delivery after the user's explicit instruction; no service worker registration or offline-ready claims remain.
Review: fixed stale bundled asset references across build changes; preserved image uploads and user edits. Added save timestamps to distinguish same-day latest split selection. Both regression tests failed before the fixes and passed after them.
Verification: all 66 original Images files passed SHA-256 comparison; HEAD remains 4ff2660. New app seeds 62 supplied exercise images, six splits, and zero training logs. Test data was confined to the separate localhost QA origin; the delivered 127.0.0.1:4174 preview starts clean.
