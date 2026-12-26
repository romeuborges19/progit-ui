import { expect, it, vi } from 'vitest';
import { GuestPlanRepository } from '../repositories/guest-plan-repository';
import { Programs } from './programs.svelte';

async function loaded() {
	const repo = new GuestPlanRepository({ getItem: () => null, setItem: () => {} });
	const store = new Programs(repo);
	await store.load(new AbortController().signal, 3);
	return { store, repo, program: store.program! };
}

it('reorders immediately, blocks conflicting structural edits and restores the same objects on failure', async () => {
	const { store, program } = await loaded();
	const blocks = program.blocks;
	const [a, b] = blocks;
	let reject!: (error: Error) => void;
	const write = vi.fn((_ids: number[]) => new Promise<void>((_, fail) => (reject = fail)));
	const done = store.reorder(blocks, 0, 1, write);
	expect(write).toHaveBeenCalledWith([b.id, a.id]);
	expect(blocks[0]).toBe(b);
	expect(store.busy).toBe(true);
	await expect(store.mutate(async () => {})).rejects.toThrow();
	reject(Error('Invalid order'));
	await done;
	expect(store.issue).toBe('Invalid order');
	expect(blocks[0]).toBe(a);
	expect(store.busy).toBe(false);
});

it('keeps one coordinator per workout and flushes changes before copying a week', async () => {
	const { store, program } = await loaded();
	const block = program.blocks[0];
	const week = block.weeks[0];
	const sheet = store.sheet(week.workouts[0]);
	sheet.draft.name = 'Edited';
	const ref = { programId: program.id, blockId: block.id, weekId: week.id };
	await store.copyWeek(ref, 'Next', { blockId: block.id });
	expect(block.weeks.at(-1)!.workouts[0].name).toBe('Edited');
	expect(store.sheet(week.workouts[0])).toBe(sheet);
	expect(store.pending).toHaveLength(0);
	sheet.draft.exercises.push({ name: '', sets: 3, reps: 8 });
	await expect(store.copyWeek(ref, 'Blocked', { blockId: block.id })).rejects.toThrow(
		'Finish saving',
	);
	expect(store.pending).toHaveLength(1);
	await store.deleteWorkout(ref, sheet.draft.id);
	expect(store.pending).toHaveLength(0);
});

it('flushes workouts across the entire block before appending and returning the copy', async () => {
	const { store, program } = await loaded();
	const block = program.blocks[0];
	block.name = '🏋'.repeat(255);
	store.sheet(block.weeks[0].workouts[0]).draft.name = 'Edited';
	store.sheet(block.weeks.at(-1)!.workouts.at(-1)!).draft.exercises[0].sets = 7;
	const id = await store.copyBlock(block);
	const copy = program.blocks.at(-1)!;
	expect(copy.id).toBe(id);
	expect(copy.name).toBe('🏋'.repeat(248) + ' (copy)');
	expect(copy.weeks[0].workouts[0].name).toBe('Edited');
	expect(copy.weeks.at(-1)!.workouts.at(-1)!.exercises[0].sets).toBe(7);
	expect(store.pending).toHaveLength(0);
});

it('leaves the block list unchanged when a workout cannot be saved', async () => {
	const { store, repo, program } = await loaded();
	const copy = vi.spyOn(repo, 'copyBlock');
	const block = program.blocks[0];
	const before = [...program.blocks];
	store.sheet(block.weeks[1].workouts[0]).draft.name = '';
	await expect(store.copyBlock(block)).rejects.toThrow('Finish saving');
	expect(copy).not.toHaveBeenCalled();
	expect(program.blocks).toEqual(before);
});
