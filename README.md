# Gym Note

A small gym log: pick a split, tap an exercise, save your maximum weight and the reps at that weight. Log only what you did. No set tracking or workout completion requirements.

## Run

Requires Node.js 22.12+ and npm.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Fill the two public Supabase variables in `.env.local` before starting. Open the localhost address printed by Vite. For a phone on the same Wi-Fi, use the Network address printed by Vite. Add that origin to Supabase Auth's Redirect URLs for confirmation and recovery links. Use HTTPS for a deployed app.

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

The production build includes a PWA manifest and app icons. Offline app loading and offline sync have been deferred at the user's request; no service worker is registered. Saving requires a connection and reports failures without clearing the entered values.

## Prototype scope

- Splits and exercises follow the `Images` folders: Arms (6), Back (13), Chest (6), Core (6), Glutes (11), Legs (7), Shoulders (8).
- Create custom split at the end of the list combines existing exercises from any source split. Search or filter the picker; Edit split changes its name and selection. Custom splits are private, synced lists of references: each exercise keeps the same history, favorite and daily entry wherever it appears. Custom splits also appear in history and the calendar's dated logger.
- The approved symbol and wordmark use clean geometric SVG curves in the header, login and all loading phases, with no embedded bitmap/background or font dependency. The wordmark includes the approved spacing adjustment to the y. The app icon uses the same vector symbol and transparent PNG launcher fallbacks; original supplied PNGs remain preserved.
- One record per exercise per device-local calendar date. Save again to update today's entry.
- Previous session reference, exercise history, personal best, daily-session count and weight chart.
- History split tabs default to the latest trained split, with the most recently performed exercises first. The calendar button opens a horizontally scrollable week; a selected day shows all its logged exercises across splits.
- Matching + Log Today and + Log Old buttons sit directly below the exercise-history statistics. Today and earlier dates are accepted; choosing a date with an existing entry edits that record.
- The calendar's + opens the current splits and lets you log several exercises for the selected date, keeping that date and split after each save.
- Hold an entry (or use its visible … button/right-click) in calendar or exercise history to edit or delete it. Editing keeps the original date; deletion requires confirmation and only removes that dated entry.
- Training splits show executed exercises by recency first, then unlogged favorites and the remaining exercises. Recorded-today rows have a stronger background.
- Exercises can switch between a three-column grid and a compact list using the icon controls next to the icon-only Manage action. The choice is remembered per account in this browser (grid initially); blocked browser storage does not prevent switching. Images stay uncropped and favorites have 44px targets. Home explicitly offers Log [split], while first-use users choose from the split list. Background shading is quieter and retains the stable mobile viewport sizing.
- View history preserves the current form's draft in memory and shows Back to log. Returning restores kg/reps, the selected date and any date-edit lock. Cancel and successful save clear the active draft; switching accounts unmounts the per-account state. New records remain blank and saved records prefill only when editing.
- Navigation selection, avatar, primary actions, selected history tabs and calendar controls use a warm translucent gradient with a subtle inset highlight instead of flat orange. Selected layout icons retain a visible outline and accessible pressed state; forced-colors mode uses system colors.
- Add/edit exercises, upload images, and reorder with the Manage action.
- Email/password signup and login, email confirmation, password recovery, profile-name editing and sign out.
- Keep several accounts signed in on the same browser. Open another account from the avatar, then switch with the vertically stacked account buttons inside the profile menu. Account buttons are not shown above the page header. Each account has a separate Supabase client and SDK session-storage key. The selected account is remembered per tab; signing out affects only that account.
- The simplified profile shows email, Edit name, Change password (current + new password), Open another account, and Sign out. The avatar always sits beside the brand; the home screen greets the user without a Pick your split title.
- Private account data in Supabase: logs, favorites, ordering, edited exercises and uploaded images. The app reloads account data on opening and when returning to the tab, without interrupting an open logging form.
- The obsolete device-history import notice and dialog have been removed. Original IndexedDB records remain intact; no fabricated training history is added.

Each user signs in to their own account. Database RLS and composite ownership foreign keys enforce private data; a user cannot attach a log to another user's exercise. Uploaded images live in a private bucket under their user's ID. No administrative keys or user passwords belong in this repository.

`supabase/custom-splits.sql` records the deployed custom-split migration and atomic save RPC. `supabase/custom-splits-isolation.sql` verifies shared exercise identity, atomic replacement and rollback, unique names, private membership, ownership foreign keys and denied anonymous access inside a rolled-back transaction. Hosted checks passed. Do not reapply the migration to an initialized project.

Exercise images and split folders are read at build time without modifying the originals. Rebuild (or restart Vite during development) after reorganizing folders. Existing installations reconcile bundled exercises by their numeric asset ID, preserving log references, favorites, edits and uploaded images across folder moves. Removed assets leave the active catalog while their entries remain accessible through calendar history. Custom exercises from retired Push/Pull groups move to Chest/Back and remain editable through Manage.

Supabase URL and publishable key are stored in the Git-ignored `.env.local`; `.env.example` lists the variable names. Configure both in the deployment build environment too. No administrative keys are needed in the frontend. The initial schema and follow-up reorder function were applied to project `bdixzopjuptsxwjsygcm` through MCP migrations; `supabase/schema.sql` records the resulting schema. Do not reapply it to an initialized project.

Auth URL configuration currently targets `http://127.0.0.1:4174`; redirect allowlist includes that origin and `http://localhost:4174`. Update Site URL and the allowlist when deploying. Email confirmation remains enabled. Supabase's optional leaked-password protection is disabled; it requires Pro or higher and was not enabled as part of this integration.

`supabase/isolation-test.sql` checks two temporary user identities inside a transaction that rolls back: private reads/writes/images, daily upserts, foreign keys, positive reps, ownership reassignment, reorder RPC and anonymous access. The hosted checks passed. Run only on a development project. Repository contract tests also cover pagination beyond 1,000 logs, failed saves, device import and concurrent stale exercise editors. Browser checks cover logged-out routing, required-field validation and signup/signin forms. A real user's email confirmation and password recovery require that user's inbox.

## Publish on GitHub Pages

The workflow `.github/workflows/pages.yml` tests, builds and deploys this branch automatically. Supabase URL and publishable key are public browser configuration supplied in that workflow; no administrative credentials are committed. The Vite base path is `/gymnote/` in GitHub Actions and `/` locally.

1. In `flealmeida/gymnote`, open Settings → Pages and set Source to GitHub Actions.
2. In Actions, run **Publish Gym Note**, or push a change to `codex/gym-note-prototype`.
3. In Supabase Auth URL Configuration, set Site URL to `https://flealmeida.github.io/gymnote/` and add `https://flealmeida.github.io/gymnote/**` to Redirect URLs. Keep the local redirect entries for development.
4. Open `https://flealmeida.github.io/gymnote/` after deployment succeeds.

## Project layout

- `src/domain.ts`: dates, input validation, daily upserts, history calculations.
- `src/storage.ts`: preserved IndexedDB data used only for importing the original prototype history.
- `src/supabase.ts`, `src/Root.tsx`: Supabase browser client and account/session boundaries.
- `src/accountSessions.ts`, `src/authRedirect.ts`: independent account sessions, per-tab selection, cross-tab registry updates and account-specific email callbacks. The original default-key session is preserved on upgrade. The registry stores slot identifiers only; the SDK owns access/refresh tokens. Duplicate sign-ins collapse to one account.
- `src/cloudRepository.ts`: private account persistence, image uploads and local import.
- `src/catalog.ts`, `src/catalogSync.ts`: folder-based catalog and non-destructive reconciliation with stored exercises.
- `src/history.ts`: history ordering, date validation, week navigation, selected-day and dated-entry helpers.
- `src/App.tsx`, `src/components/`: training, history, logging and management UI.
- `docs/gym-note-design.md`: approved scope and design decisions.

The former Expo app and exercise dataset were removed. The repository Git history and supplied Images were preserved. The app is maintained on the `codex/gym-note-prototype` branch at `flealmeida/gymnote`.
