import { expect, it } from 'vitest';
import { ApiClient } from '../api/http';
import { ApiPlanRepository } from './api-plan-repository';

const ref = { programId: 1, blockId: 2, weekId: 3 };
const draft = {
	name: 'Upper',
	focus: 'Power',
	exercises: [{ name: 'Press', sets: 3, reps: 8, weight: 0 }],
};
const saved = { id: 9, name: 'Upper', focus: 'Power', exercises: [] };
function setup(...responses: Response[]) {
	const calls: { path: string; method: string; body: unknown }[] = [];
	const client = new ApiClient('', async (path, init) => {
		calls.push({
			path: String(path),
			method: init!.method!,
			body: init?.body ? JSON.parse(String(init.body)) : undefined,
		});
		return responses.shift()!;
	});
	return { calls, repo: new ApiPlanRepository(client) };
}
it('uses counts from GET /program, including zeros, without requesting details', async () => {
	const { repo, calls } = setup(
		Response.json([
			{ id: 1, name: 'Empty', author_id: 2, block_count: 0, week_count: 0, workout_count: 0 },
			{ id: 2, name: 'Base', author_id: 2, block_count: 3, week_count: 9, workout_count: 25 },
		]),
	);
	expect(await repo.list()).toEqual([
		{ id: 1, name: 'Empty', blockCount: 0, weekCount: 0, workoutCount: 0 },
		{ id: 2, name: 'Base', blockCount: 3, weekCount: 9, workoutCount: 25 },
	]);
	expect(calls).toHaveLength(1);
});
it('creates the complete workout in a single POST with ordered exercises', async () => {
	const { repo, calls } = setup(
		Response.json([{ id: 8, name: 'PRESS' }]),
		Response.json(saved, { status: 201 }),
	);
	await repo.createWorkout(ref, { ...draft, exercises: [...draft.exercises, ...draft.exercises] });
	expect(calls).toHaveLength(2);
	expect(calls[1]).toEqual({
		path: '/program/1/training-block/2/week/3/workout',
		method: 'POST',
		body: {
			name: 'Upper',
			focus: 'Power',
			exercises: [1, 2].map((exercise_order) => ({
				exercise_id: 8,
				exercise_order,
				sets: 3,
				reps: 8,
				weight: 0,
			})),
		},
	});
});
it('refreshes after exercise_already_exists and resolves the conflicting name', async () => {
	const { repo, calls } = setup(
		Response.json([]),
		Response.json({ error: 'Duplicate', code: 'exercise_already_exists' }, { status: 409 }),
		Response.json([{ id: 10, name: 'press' }]),
		Response.json(saved),
	);
	await repo.createWorkout(ref, draft);
	expect(calls.map((c) => [c.path, c.method])).toEqual([
		['/exercise', 'GET'],
		['/exercise', 'POST'],
		['/exercise', 'GET'],
		['/program/1/training-block/2/week/3/workout', 'POST'],
	]);
	expect(calls[1].body).toEqual({ name: 'Press' });
	expect(calls[3].body).toMatchObject({ exercises: [{ exercise_id: 10 }] });
});
it('omits unchanged rows on PUT and sends an empty list to clear them', async () => {
	const { repo, calls } = setup(Response.json(saved), Response.json(saved));
	const original = { ...draft, id: 9 };
	await repo.updateWorkout(1, original, { ...draft, name: 'B' });
	await repo.updateWorkout(1, original, { ...draft, exercises: [] });
	expect(calls).toEqual([
		{ path: '/workout/9', method: 'PUT', body: { name: 'B', focus: 'Power' } },
		{ path: '/workout/9', method: 'PUT', body: { name: 'Upper', focus: 'Power', exercises: [] } },
	]);
});
it('creates Block 1 and Week 1 before posting the initial workout', async () => {
	const { repo, calls } = setup(...[1, 2, 3, 4].map((id) => Response.json({ id })));
	expect(await repo.createProgram('Build', { ...draft, exercises: [] })).toBe(1);
	expect(calls.map((c) => c.body)).toEqual([
		{ name: 'Build' },
		{ name: 'Block 1' },
		{ name: 'Week 1' },
		{ name: 'Upper', focus: 'Power', exercises: [] },
	]);
});
