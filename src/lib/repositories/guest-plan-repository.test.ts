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
	const programId = await repo.createProgram('New', draft);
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
