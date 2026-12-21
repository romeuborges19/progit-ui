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
| `/` | Sort programs and switch between cards and a list. Account counts come directly from `GET /program`. |
| `/programs/new` | Create a program, Block 1, Week 1 and the initial workout. |
| `/programs/[programId]` | Manage blocks, copy or delete weeks and inspect workouts. |
| `/programs/[programId]/workouts/new?blockId=…&weekId=…` | Add a workout to the specified week and block. |
| `/programs/[programId]/workouts/[workoutId]/edit` | Locate and update a workout within its program. |

The root layout disables SSR and prerendering, restores the session and hosts the header and authentication dialog. Detail and editor routes resolve their IDs from the URL on every entry. Invalid links offer a way back to the catalog or program. Use a SvelteKit-compatible host that serves the SPA on direct requests to every route.

## Architecture

- `src/lib/domain` defines models, ID and summary helpers, and validation for names, credentials and numeric training targets.
- `src/lib/api` contains the HTTP client, token storage, wire types, mappers and endpoint modules. Add future Logbook endpoints in a sibling API module using the shared client. Only explicitly selected fields go on the wire.
- `src/lib/repositories` implements the same `PlanRepository` for API and guest workspaces. API reads take abort signals. The guest repository migrates legacy per-set targets by combining consecutive identical sets, repairs duplicate IDs and assigns fresh IDs to copied weeks and workouts.
- `src/lib/state` holds the session and page-scoped program and exercise catalog stores. Session changes replace the active repository. Each dialog and editor manages its own pending state and errors.
- `src/lib/components` groups shared UI, layout, authentication, catalog, detail and editor components. Component styles are scoped. `src/lib/styles` contains only design tokens and a small reset.

## Persistence and writes

Guests start with three sample programs. Changes use `localStorage` keys `progit.guest` and `progit.guest.lastId`. Account plans stay separate. Access and refresh tokens use `sessionStorage` under `progit.tokens`. If browser storage is unavailable, in-memory changes or credentials may be lost on reload. Concurrent unauthorized requests share a single token refresh.

The API repository resolves unknown exercise names through the exercise catalog. A duplicate-name conflict triggers a fresh lookup. Each workout and all its rows are created in one atomic POST. Program, block, week and catalog creation are separate API requests. If initial setup fails after creating the program, reopen it from the catalog to finish. Editing uses a single PUT and omits unchanged exercise rows. An empty array clears the planned rows. Deleting planned weeks and workouts preserves logged history.

## Verification

```sh
npm run check
npm test
npm run build
npm run preview
```

Vitest covers HTTP refresh and error handling, DTO mapping, validation, guest migration, identity and copying, plus API summaries, workout writes and duplicate exercise recovery. Tests use in-memory storage and mocked HTTP responses and require no running API.
