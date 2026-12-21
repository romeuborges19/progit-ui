# Progit UI

Run `npm ci` and `npm run dev` with Node 22. The SvelteKit app uses
`http://localhost:8082` for the sibling Go API. Set `VITE_API_URL` in
`.env.local` before starting or building to change the origin (no trailing slash).

Guests start with three sample programs. Guest changes stay in this browser
and are separate from the account opened through Sign in or Create account.
Account tokens live in session storage. Closing the tab ends the local session.

Signed-in users load the list from `GET /program`. Opening a program fetches
`GET /program/{id}` each time, including blocks, weeks, workouts and planned exercises.
Card counts appear after opening a program. Account plans stay in memory
and the app ignores local account caches written by previous versions.

A new program automatically gets Block 1 and Week 1. The editor creates
unknown exercise names in the API catalog. It posts one row per exercise to
`POST /workout/{workout_id}/exercise`. Reps, weight, RPE and RIR apply to all
sets in that row. Older guest plans group consecutive sets with identical
targets and keep distinct targets separate.

The API requires migration `20261221002807_workout_exercises.sql` and a
restart. The migration drops the previous planned sets table and session
references. Preserve any needed data before applying it.

Workout editing and deletion require the API migration
`20261221105129_workout_edit_and_delete.sql` and a backend restart.
Expand a workout to edit or delete it. Edits use one `PUT /workout/{id}`
and omit the exercise list when only the name or focus changes. Confirmed
deletion preserves logged history. Copy week creates an independent copy
in the current block, another block, or a new block.

Delete week requires API migration `20261221150000_training_week_delete.sql`.
Confirming removes the week and its planned workouts while preserving
logged sessions and sets.

Creating a workout uses sequential requests. Retry resumes after confirmed writes while the editor stays open.
Cancel cannot undo successful requests, and a lost response can leave an
unconfirmed write on the server.

Use `npm run check` for diagnostics and `npm run build` for production.
