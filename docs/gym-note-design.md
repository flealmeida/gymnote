# Gym Note — prototype design

Status: approved by the user on 5 December 2026. Source: user's detailed brief and the four sketches in Images.

## Purpose

Record one maximum weight and the reps performed at that weight for the exercises actually done. A normal session should take under a minute to record. Unlogged exercises are neutral: no completion checklist, progress percentage, or finish-workout requirement.

## Approach

Build a mobile-first React + TypeScript + Vite web app in the repository root. Compared with retaining Expo, this fits the requested browser/PWA experience directly. A server-backed implementation would introduce authentication and syncing before the prototype is reviewed; defer those to the requested Supabase phase. Keep the Git metadata and Images directory; remove the previous app, dataset, and obsolete project files when implementing the approved design. Do not push or publish.

Use IndexedDB for persistent local exercises, uploaded image blobs, profile, and logs. Keep storage operations behind a small repository interface so the later Supabase integration can replace or extend them. Local save must complete before dismissing the modal; no network round trip. Surface storage errors without losing entered values.

## Screens and interactions

- Home: greeting and initials avatar; accent card linking to the most recently used split; six large split pills with exercise counts and last-used dates; floating Train / History navigation.
- Split: back link, title, avatar, and two-column exercise grid at 390px. Each exercise shows its image, name, and latest record. Today's entries have an accent outline and Today label. Tap to log or edit. A small Manage action opens exercise editing separately from the logging flow.
- Log dialog: centered and dimmed backdrop; image/name; previous dated record; precisely two large inputs, Max (kg) and Reps; Save; View history. Prefill today's entry when editing, otherwise the previous entry. With no history, leave fields empty. Support zero kg for bodyweight exercises, decimal kg, and positive integer reps. Provide clear validation, close button, Escape support, and keyboard focus management.
- Exercise history: name, personal-best weight, recorded-day count, line chart with latest point emphasized, and newest-first dated entries with weight/reps and weight delta against the preceding chronological entry. Handle zero and one-record states explicitly; provide an accessible textual equivalent for the chart.
- History navigation: exercises grouped by split, linking to each exercise history, including exercises without records.
- Manage exercises: add, rename, choose split, upload/replace image, and reorder using accessible move controls. Uploaded images persist across reloads. No workout programming.
- Avatar: local profile/name editing and a clear prototype account state. Real email/password signup, login/logout, private per-user data, and cross-device sync belong to the subsequent Supabase phase. Do not present simulated authentication as secure login.

## Seed content

Splits in order: Glutes, Push, Pull, Legs, Arms, Core. Generate stable exercise IDs and readable names from supplied filenames, removing numeric prefixes, anatomy suffixes, and export markers. Use the actual webp images. Put the eight requested Glutes examples first, mapping them to matching supplied images. Remaining supplied exercises remain available in their respective splits. Core starts empty because no Core asset folder was supplied; the user can add exercises and images.

Do not fabricate user training history. Empty states clearly explain the first action. Example records may be used in automated checks, not silently installed as the user's records.

When editing today's entry, the reference box must still show the latest record from a strictly earlier calendar date. Today's saved values prefill the inputs, but are never presented as the previous session.

## Data and dates

Exercise: id, split, name, image URL/blob reference, order. The split association is needed in addition to the brief's tiny exercise model. Log: id, user_id (local prototype identity for now), exercise_id, local calendar date, max_kg, reps. Unique key: user + exercise + date; saving twice updates the same record. Derive dates in the device's local timezone and compare calendar days rather than elapsed 24-hour periods. A session count is the number of recorded dates for the exercise; a split's last session is its latest recorded date.

## Visual system

Use exactly #1A0C12 for the background, #6D261F for depth, #F15A3A for the primary accent, #FF9B77 for secondary accents, and #FFE2D2 for text, with alpha variations for borders, muted text, and glass. Soft orange/red radial glow from the left. Rounded cards 20–28px, fully rounded split pills/navigation. Helvetica Neue, Helvetica, Arial; weights 400, 500, 600. Dark text on primary buttons. Follow sketch hierarchy while keeping text and images legible at 390px. All UI copy in English.

Touch targets at least 44px, visible focus, labels on icon buttons, reduced-motion support, readable contrast, responsive desktop layout, and bottom padding/safe-area space so the floating navigation never obscures the last exercise.

## PWA readiness (updated scope)

Provide a manifest and app icons. Store logs and uploaded images locally. Offline app loading and service-worker caching are deferred by the user's later instruction during implementation. No claim of cross-device sync until Supabase is implemented.

## Acceptance checks

## Subsequent History changes (requested by the user)

Latest follow-up: put matching + Log Today / + Log Old controls immediately below statistics, removing both the avatar-adjacent + and the bottom log button. Calendar scrolling uses native swipe momentum and smooth selected-day centering, with reduced-motion support. The selected-day + opens six splits and exercise choices; logs inherit the selected date, and saving/cancelling returns to the same date/split picker for fast multi-exercise entry. A held press, right click, keyboard context action, or visible … opens entry actions on calendar and exercise-history rows. Context editing locks the original date; Delete asks for confirmation and removes only that user's exercise/date record. Pointer leave, movement, release, cancellation, scroll, blur, and unmount cancel pending hold timers. Training order is now logged exercises by recency, then unlogged favorites, then remaining exercises. Tap to log and last values are centered.

Follow-up verification: 40 unit tests pass, including recency/favorite ordering, exact deletion identity/persistence, and stationary/moved/cancelled hold gestures. Browser QA used the separate localhost origin and verified a real 650 ms hold without navigation, contextual editing, canceling deletion, two selected-date saves returning to the split picker, button placement, native scrolling styles, and centered card values.

Replace the History introduction with six split tabs in the supplied two-row arrangement. Default to the latest trained split; sort recorded exercises by execution date and save time, followed by unrecorded exercises in manual order. Favorites only change training order. Keep the current History tab/calendar selection when returning from exercise detail.

Add a calendar/list toggle. Calendar mode shows a horizontally scrollable Monday–Sunday week with activity indicators, previous/next week controls, a native date jump, and Today. Selecting a date shows all recorded exercises across splits with their split and values. Future days are disabled; the initial selected day is the latest logged date, or today when history is empty.

Add a + button in each exercise's History header. It opens the logging modal with an additional Date field, defaulting to yesterday. Date changes load that date's existing entry or the most recent strictly earlier values; saving an existing date updates it. Reject invalid/future dates. The training modal retains its two-input fast path.

Verification: 35 unit tests pass; production build/type-check pass. Separate localhost QA origin verified past-date save/edit with unchanged session count, future-date rejection, previous-date reference/prefill, latest-split default after reload, recency sorting, keyboard tab switching, weekly navigation, and day filtering across splits. User records at 127.0.0.1:4174 were not changed during QA.

Verify save/reopen/edit persistence and one record per local day; previous-session prefill; decimal kg and input validation; PB/session/delta calculations; empty histories; local date boundaries; exercise rename/order/upload persistence. Build and type-check. Inspect home, grid, logging dialog, and history at 390px and desktop; check keyboard dialog behavior. No per-set logging, RPE, notes, timers, plans, social features, or calorie tracking.
