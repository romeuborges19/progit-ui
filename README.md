# Progit UI

Progit is a SvelteKit 3 single-page training planner built with Svelte 5 runes and strict TypeScript.

## Development

Use Node 22.23 or a compatible current Node release.

```sh
npm ci
npm run dev
```

The API origin defaults to `http://localhost:8082`. Set `VITE_API_URL` in `.env.local` before starting or building to use another origin. Omit the trailing slash. Guest mode runs offline from the API. The Manrope font and illustrated covers are bundled locally.

## Routes

| URL | Behavior |
| --- | --- |
| `/` | Sort programs and switch between cards and a list. **New program** opens a name dialog, creates Block 1 and an empty Week 1, then opens the workbook. |
| `/programs/[programId]` | Edit a program, its training blocks, weeks, workouts and exercises in one workbook. |
| `/programs/[programId]?block=[blockId]` | Open a specific block. Missing or invalid selections fall back to the first available block. |

The root layout disables SSR and prerendering, restores the session and hosts the header and authentication dialog. On supported platforms SvelteKit selects the deployment adapter automatically. Otherwise the build writes a static SPA to `.svelte-kit/output/spa`. Configure the host to serve `index.html` on direct requests to workbook URLs.

## Editing a workbook

Each block has a tab. Select a tab to see its weeks stacked vertically. Scroll a week horizontally to reach every workout and **Add workout**. On narrow screens the exercise grid also scrolls to keep the inputs readable. Click a name, focus or exercise cell to edit it directly.

- Use **Tab** and **Shift+Tab** to move through fields. **Enter** saves immediately. **Escape** restores the value from when you entered the field.
- **Add exercise** starts a row with 3 sets of 8 reps. Choose an exercise from the catalog or type a new name. An unfinished row or invalid target keeps the whole workout as a local draft. Finish or remove the row to save. Row removal saves immediately.
- Select **Copy block** on the active tab to append an independent copy of all its weeks, workouts and exercises in order. The workbook saves pending workout edits first, then opens the copy with its name selected for renaming. Finish any invalid drafts before copying.
- Drag a handle or use the arrow buttons to reorder items within their parent. Copy a week to the same block, another block or a new block. Duplicate a workout to append an independent copy to its week.
- Watch each workout’s save indicator. If a write fails, **Retry** sends the latest draft and **Revert** restores the last confirmed version. Switching tabs retains drafts in memory. Only saved changes survive a reload.

## Architecture

- `src/lib/domain` defines models, ID and summary helpers, and validation for names, credentials and numeric training targets.
- `src/lib/api` contains the HTTP client, token storage, wire types, mappers and endpoint modules. Add future Logbook endpoints in a sibling API module using the shared client. Only explicitly selected fields go on the wire.
- `src/lib/repositories` implements the same `PlanRepository` for API and guest workspaces. API reads take abort signals. The guest repository migrates legacy per-set targets by combining consecutive identical sets, repairs duplicate IDs and assigns fresh IDs to copied blocks, weeks, workouts and exercise rows.
- `src/lib/state` holds the session and page-scoped program and exercise catalog stores. Session changes replace the active repository. Each dialog and editor manages its own pending state and errors.
- `src/lib/components` groups shared UI, layout, authentication, catalog, workbook and sheet components. Component styles are scoped. `src/lib/styles` contains only design tokens and a small reset.

## Persistence and writes

Guests start with three sample programs. Changes use `localStorage` keys `progit.guest` and `progit.guest.lastId`. Account plans stay separate. Access and refresh tokens use `sessionStorage` under `progit.tokens`. If browser storage is unavailable, in-memory changes or credentials may be lost on reload. Concurrent unauthorized requests share a single token refresh.

The API repository resolves unknown exercise names through the exercise catalog. A duplicate-name conflict triggers a fresh lookup. Each workout and all its rows are created in one atomic POST. Program, block, week and catalog creation are separate API requests. If initial setup fails after creating the program, reopen it from the catalog to finish. Deleting a program, block, week or workout preserves logged sessions and sets.

`src/lib/state/workout-autosave.svelte.ts` serializes writes by workout. Leaving a field schedules a save after 250 ms. Enter, exercise moves and exercise deletion flush immediately. While a PUT is pending, committed edits queue for the next write. The response updates the confirmed snapshot and assigns row IDs using the original row references, preserving subsequent edits and moves. Workout PUTs omit unchanged exercises and send an empty array to clear them.

The workbook uses the detail response’s array order even when order numbers have gaps. Block, week and workout reorders update the UI immediately and send every sibling ID to the relevant order endpoint. A failed reorder restores the previous array order and displays the error.

## Verification

```sh
npm run check
npm test
npm run build
npm run preview
```

Vitest covers HTTP refresh and error handling, DTO mapping, validation, guest migration, identity and copying, API summaries, workbook CRUD and reordering, serialized saves, draft validation, failure recovery and duplicate exercise resolution. Tests use in-memory storage and mocked HTTP responses and require no running API.
