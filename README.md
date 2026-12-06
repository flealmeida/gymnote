# Gym Note

A small gym log: pick a split, tap an exercise, save your maximum weight and the reps at that weight. Log only what you did. No set tracking or workout completion requirements.

## Run

Requires Node.js 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the localhost address printed by Vite. For a phone on the same Wi-Fi, use the Network address printed by Vite. Persistent local storage works there, but installation/service workers require HTTPS (or localhost).

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

The production build includes a PWA manifest and app icons. Offline app loading has been deferred at the user's request; no service worker is registered. Local entries still persist between normal page reloads.

## Prototype scope

- Splits and exercises follow the `Images` folders: Arms (6), Back (13), Chest (6), Core (6), Glutes (11), Legs (7), Shoulders (8).
- One record per exercise per device-local calendar date. Save again to update today's entry.
- Previous session reference, exercise history, personal best, daily-session count and weight chart.
- History split tabs default to the latest trained split, with the most recently performed exercises first. The calendar button opens a horizontally scrollable week; a selected day shows all its logged exercises across splits.
- Matching + Log Today and + Log Old buttons sit directly below the exercise-history statistics. Today and earlier dates are accepted; choosing a date with an existing entry edits that record.
- The calendar's + opens the current splits and lets you log several exercises for the selected date, keeping that date and split after each save.
- Hold an entry (or use its visible … button/right-click) in calendar or exercise history to edit or delete it. Editing keeps the original date; deletion requires confirmation and only removes that dated entry.
- Training splits show executed exercises by recency first, then unlogged favorites and the remaining exercises. Recorded-today cards have a stronger background; last values and Tap to log are centered.
- Add/edit exercises, upload images, and reorder with the Manage action.
- Local profile and IndexedDB storage. No fabricated training history.

This phase has **no authentication or cloud sync**. Entries and image uploads belong to the current browser/device. Clearing site data removes them; separate devices do not share data. Do not treat the prototype profile as a secure account. Supabase email/password authentication, per-user access policies, and sync are the next phase; no Supabase secrets are included.

Exercise images and split folders are read at build time without modifying the originals. Rebuild (or restart Vite during development) after reorganizing folders. Existing installations reconcile bundled exercises by their numeric asset ID, preserving log references, favorites, edits and uploaded images across folder moves. Removed assets leave the active catalog while their entries remain accessible through calendar history. Custom exercises from retired Push/Pull groups move to Chest/Back and remain editable through Manage. `src/storage.ts` is the persistence boundary for the later backend integration.

Supabase URL and publishable key are stored in the Git-ignored `.env.local`; `.env.example` lists the variable names. They are reserved for the next integration phase and are not yet used by the app. No administrative keys are needed in the frontend.

## Project layout

- `src/domain.ts`: dates, input validation, daily upserts, history calculations.
- `src/storage.ts`: transactional IndexedDB storage.
- `src/catalog.ts`, `src/catalogSync.ts`: folder-based catalog and non-destructive reconciliation with stored exercises.
- `src/history.ts`: history ordering, date validation, week navigation, selected-day and dated-entry helpers.
- `src/App.tsx`, `src/components/`: training, history, logging and management UI.
- `docs/gym-note-design.md`: approved scope and design decisions.

The former Expo app and exercise dataset were removed. The repository Git history and all original files in Images were preserved. Nothing has been pushed or published.
