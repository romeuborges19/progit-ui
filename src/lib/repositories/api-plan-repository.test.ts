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
it('creates Block 1 and Week 1 without an initial workout', async () => {
	const { repo, calls } = setup(...[1, 2, 3].map((id) => Response.json({ id })));
	expect(await repo.createProgram('Build')).toBe(1);
	expect(calls.map((c) => c.body)).toEqual([
		{ name: 'Build' },
		{ name: 'Block 1' },
		{ name: 'Week 1' },
	]);
});
const empty = () => new Response(null, { status: 204 });
it('renames and deletes each entity and sends only the full ID lists to order endpoints', async () => {
	const renamed = (id: number) => Response.json({ id, name: 'New', author_id: 99 });
	const { repo, calls } = setup(
		renamed(1),
		renamed(2),
		renamed(3),
		...Array.from({ length: 7 }, empty),
	);
	expect(await repo.renameProgram(1, 'New')).toStrictEqual({ id: 1, name: 'New' });
	expect(await repo.renameBlock(1, 2, 'New')).toStrictEqual({ id: 2, name: 'New' });
	expect(await repo.renameWeek(ref, 'New')).toStrictEqual({ id: 3, name: 'New' });
	await repo.reorderBlocks(1, [4, 2]);
	await repo.reorderWeeks(1, 2, [7, 3]);
	await repo.reorderWorkouts(ref, []);
	await repo.deleteWorkout(1, 9);
	await repo.deleteWeek(ref);
	await repo.deleteBlock(1, 2);
	await repo.deleteProgram(1);
	const block = '/program/1/training-block/2';
	const week = block + '/week/3';
	expect(calls.map((c) => [c.method, c.path, c.body])).toStrictEqual([
		['PUT', '/program/1', { name: 'New' }],
		['PUT', block, { name: 'New' }],
		['PUT', week, { name: 'New' }],
		['PUT', '/program/1/training-block/order', { ids: [4, 2] }],
		['PUT', block + '/week/order', { ids: [7, 3] }],
		['PUT', week + '/workout/order', { ids: [] }],
		['DELETE', '/workout/9', undefined],
		['DELETE', week, undefined],
		['DELETE', block, undefined],
		['DELETE', '/program/1', undefined],
	]);
});

it('duplicates a workout atomically with catalog IDs and no source workout or row IDs', async () => {
	const { repo, calls } = setup(Response.json(saved, { status: 201 }));
	const source = {
		...draft,
		id: 11,
		exercises: [{ ...draft.exercises[0], id: 64, exerciseId: 21 }],
	};
	await repo.createWorkout(ref, source);
	expect(calls).toStrictEqual([
		{
			method: 'POST',
			path: '/program/1/training-block/2/week/3/workout',
			body: {
				name: 'Upper',
				focus: 'Power',
				exercises: [{ exercise_id: 21, exercise_order: 1, sets: 3, reps: 8, weight: 0 }],
			},
		},
	]);
});

it('reads a program, copies a week and propagates order errors and missing items', async () => {
	const block = { id: 2, name: 'Base', block_order: 3, training_weeks: [] };
	const { repo, calls } = setup(
		Response.json({ id: 1, name: 'Plan', training_blocks: [block] }),
		Response.json(block),
		Response.json({ code: 'invalid_order' }, { status: 400 }),
		Response.json({ code: 'not_found' }, { status: 404 }),
	);
	expect(await repo.detail(1)).toEqual({
		id: 1,
		name: 'Plan',
		blocks: [{ id: 2, name: 'Base', weeks: [] }],
	});
	expect(await repo.copyWeek(ref, 'Copy', { blockId: 2 })).toEqual({
		id: 2,
		name: 'Base',
		weeks: [],
	});
	expect(calls[1]).toEqual({
		method: 'POST',
		path: '/program/1/training-block/2/week/3/copy',
		body: { name: 'Copy' },
	});
	await expect(repo.reorderWeeks(1, 2, [7])).rejects.toMatchObject({ code: 'invalid_order' });
	expect(await repo.detail(1)).toBeUndefined();
});

it('posts only the block name and maps the copied block, including empty blocks', async () => {
	const block = { id: 4, name: 'Base (copy)', block_order: 2 };
	const week = { id: 5, name: 'Week 1', workouts: [saved] };
	const { repo, calls } = setup(
		Response.json({ ...block, training_weeks: [{ ...week, week_order: 1 }] }, { status: 201 }),
		Response.json({ ...block, training_weeks: [] }, { status: 201 }),
	);
	expect(await repo.copyBlock(1, 2, block.name)).toEqual({
		id: 4,
		name: block.name,
		weeks: [week],
	});
	expect(calls).toStrictEqual([
		{ method: 'POST', path: '/program/1/training-block/2/copy', body: { name: block.name } },
	]);
	expect(await repo.copyBlock(1, 3, block.name)).toEqual({ id: 4, name: block.name, weeks: [] });
});

it.each([
	[400, 'name_required'],
	[404, 'not_found'],
] as const)('propagates block copy errors (%i)', async (status, code) => {
	const { repo } = setup(Response.json({ code }, { status }));
	await expect(repo.copyBlock(1, 2, 'Copy')).rejects.toMatchObject({ status, code });
});
