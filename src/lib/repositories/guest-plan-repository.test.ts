import { expect, it } from 'vitest';
import type { Program } from '../domain/models';
import { GuestPlanRepository, readGuestPlans } from './guest-plan-repository';
import { samples } from './guest-samples';
function storage() {
	const data = new Map<string, string>();
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => data.set(key, value),
	};
}
function ids(plans: Program[]) {
	return plans.flatMap((p) => [
		p.id,
		...p.blocks.flatMap((b) => [
			b.id,
			...b.weeks.flatMap((w) => [w.id, ...w.workouts.map((t) => t.id)]),
		]),
	]);
}
it('migrates consecutive legacy sets and repairs repeated IDs deterministically', () => {
	const sets = [
		{ reps: 5, weight: 10 },
		{ reps: 5, weight: 10 },
		{ reps: 8 },
		{ reps: 5, weight: 10 },
	];
	const row = { id: 1, name: 'A' };
	const data = JSON.stringify([
		{
			...row,
			blocks: [
				{
					...row,
					weeks: [{ ...row, workouts: [{ ...row, exercises: [{ name: 'Press', sets }] }] }],
				},
			],
		},
	]);
	const plans = readGuestPlans(data);
	expect(ids(plans)).toEqual([1, 2, 3, 4]);
	expect(
		plans[0].blocks[0].weeks[0].workouts[0].exercises.map((i) => [i.sets, i.reps, i.weight]),
	).toEqual([
		[2, 5, 10],
		[1, 8, undefined],
		[1, 5, 10],
	]);
	expect(readGuestPlans(data)).toEqual(plans);
});
it.each(['broken', 'null', '{}', '[{"id":1}]'])('recovers corrupt data (%s)', (data) => {
	expect(readGuestPlans(data)).toEqual(samples());
	expect(readGuestPlans('[]')).toEqual([]);
});
it('handles inaccessible storage and keeps changes in memory', async () => {
	const blocked = () => {
		throw Error('Denied');
	};
	const repo = new GuestPlanRepository({ getItem: blocked, setItem: blocked });
	const created = await repo.addBlock(3, 'New');
	expect((await repo.detail(3))?.blocks.at(-1)).toEqual(created);
});
it('keeps IDs unique across every level and after reloading a deleted workout', async () => {
	const data = storage();
	const repo = new GuestPlanRepository(data);
	const draft = { name: 'A', focus: '', exercises: [] };
	const initial = ids(samples());
	expect(new Set(initial).size).toBe(initial.length);
	const programId = await repo.createProgram('New');
	expect(programId).toBeGreaterThan(Math.max(...initial));
	const block = await repo.addBlock(programId, 'Another');
	const week = await repo.addWeek(programId, block.id, 'Another week');
	const ref = { programId, blockId: block.id, weekId: week.id };
	const workout = await repo.createWorkout(ref, draft);
	await repo.deleteWorkout(programId, workout.id);
	const reloaded = new GuestPlanRepository(data);
	const next = await reloaded.createWorkout(ref, draft);
	expect(next.id).toBeGreaterThan(workout.id);
	const all = ids([...samples(), (await reloaded.detail(programId))!]);
	expect(new Set(all).size).toBe(all.length);
});
it('copies weeks independently to current, other and new blocks with fresh IDs', async () => {
	const repo = new GuestPlanRepository(storage());
	const p = (await repo.detail(3))!;
	const source = p.blocks[0].weeks[0];
	const ref = { programId: 3, blockId: p.blocks[0].id, weekId: source.id };
	for (const target of [
		{ blockId: ref.blockId },
		{ blockId: p.blocks[1].id },
		{ newBlock: 'Copy' },
	]) {
		const block = await repo.copyWeek(ref, 'Extra', target);
		const copy = block.weeks.at(-1)!;
		expect(copy.workouts.map((w) => w.name)).toEqual(source.workouts.map((w) => w.name));
		expect(copy.id).not.toBe(source.id);
		const all = ids([(await repo.detail(3))!, ...samples().slice(1)]);
		expect(new Set(all).size).toBe(all.length);
		await repo.deleteWorkout(3, copy.workouts[0].id);
		expect((await repo.detail(3))!.blocks[0].weeks[0]).toEqual(source);
	}
});

it('persists workbook CRUD and full permutations, including independent duplicate rows', async () => {
	const data = storage();
	const repo = new GuestPlanRepository(data);
	const programId = await repo.createProgram('Plan');
	const program = (await repo.detail(programId))!;
	expect(program.blocks).toMatchObject([
		{ name: 'Block 1', weeks: [{ name: 'Week 1', workouts: [] }] },
	]);
	const { id: blockId, weeks } = program.blocks[0];
	const ref = { programId, blockId, weekId: weeks[0].id };
	const b = await repo.addBlock(programId, 'B');
	const w = await repo.addWeek(programId, blockId, 'W');
	const source = await repo.createWorkout(ref, {
		name: 'Day',
		focus: 'Power',
		exercises: [{ name: 'Squat', sets: 3, reps: 8 }],
	});
	const duplicate = await repo.createWorkout(ref, source);
	expect(duplicate.id).not.toBe(source.id);
	expect(duplicate.exercises[0].id).not.toBe(source.exercises[0].id);
	await repo.updateWorkout(programId, source, { name: 'Day', focus: 'Strength', exercises: [] });
	await repo.renameProgram(programId, 'Renamed');
	await repo.renameBlock(programId, blockId, 'Block A');
	await repo.renameWeek(ref, 'Week A');
	await repo.reorderBlocks(programId, [b.id, blockId]);
	await repo.reorderWeeks(programId, blockId, [w.id, ref.weekId]);
	await repo.reorderWorkouts(ref, [duplicate.id, source.id]);
	await expect(repo.reorderBlocks(programId, [b.id, b.id])).rejects.toThrow('duplicate_id');
	await expect(repo.reorderWeeks(programId, blockId, [w.id])).rejects.toThrow('invalid_order');
	await expect(repo.reorderWorkouts(ref, [source.id, 0])).rejects.toThrow('invalid_order');
	await expect(repo.renameProgram(programId, ' ')).rejects.toThrow();
	const fresh = new GuestPlanRepository(data);
	const stored = (await fresh.detail(programId))!;
	expect(stored.name).toBe('Renamed');
	expect(stored.blocks[0]).toEqual(b);
	expect(stored.blocks[1].name).toBe('Block A');
	expect(stored.blocks[1].weeks[0]).toEqual(w);
	expect(stored.blocks[1].weeks[1]).toEqual({
		id: ref.weekId,
		name: 'Week A',
		workouts: [duplicate, { ...source, focus: 'Strength', exercises: [] }],
	});
	await fresh.deleteWeek(ref);
	await fresh.deleteBlock(programId, blockId);
	await fresh.deleteBlock(programId, b.id);
	await fresh.reorderBlocks(programId, []);
	expect((await fresh.list())[0]).toMatchObject({ blockCount: 0, weekCount: 0, workoutCount: 0 });
	await fresh.deleteProgram(programId);
	expect(await new GuestPlanRepository(data).detail(programId)).toBeUndefined();
	await expect(fresh.deleteProgram(programId)).rejects.toThrow();
});

it('persists an ordered, independent block copy with fresh IDs at every level', async () => {
	const data = storage();
	const repo = new GuestPlanRepository(data);
	const program = (await repo.detail(3))!;
	const source = program.blocks[0];
	const copy = await repo.copyBlock(program.id, source.id, 'Next');
	expect(copy.name).toBe('Next');
	expect(copy.weeks).toMatchObject(
		source.weeks.map(({ name, workouts }) => ({
			name,
			workouts: workouts.map(({ name, focus, exercises }) => ({ name, focus, exercises })),
		})),
	);
	const copiedIds = ids([{ ...program, blocks: [copy] }]).slice(1);
	expect(copiedIds[0]).toBeGreaterThan(Math.max(...ids(samples())));
	for (let i = 1; i < copiedIds.length; i++) expect(copiedIds[i]).toBeGreaterThan(copiedIds[i - 1]);

	const stored = (await new GuestPlanRepository(data).detail(3))!;
	expect(stored.blocks).toEqual([...program.blocks, copy]);
	const workout = copy.weeks[0].workouts[0];
	workout.exercises[0].reps = 42;
	await repo.updateWorkout(3, workout, workout);
	await repo.deleteWeek({ programId: 3, blockId: copy.id, weekId: copy.weeks[1].id });
	const edited = (await new GuestPlanRepository(data).detail(3))!;
	expect(edited.blocks.at(-1)!.weeks[0].workouts[0].exercises[0].reps).toBe(42);
	expect(edited.blocks[0]).toEqual(source);
});

it('copies an empty guest block without inserting a default week', async () => {
	const repo = new GuestPlanRepository(storage());
	const empty = await repo.addBlock(3, 'Empty');
	const copy = await repo.copyBlock(3, empty.id, 'Copy');
	expect(copy.id).toBeGreaterThan(empty.id);
	expect(copy.weeks).toEqual([]);
});
