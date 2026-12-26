import { afterEach, expect, it, vi } from 'vitest';
import type { Workout, WorkoutDraft } from '../domain/models';
import { WorkoutAutosave } from './workout-autosave.svelte';

const initial = (): Workout => ({
	id: 10,
	name: 'Push',
	focus: '',
	exercises: [{ id: 2, exerciseId: 5, name: 'Press', sets: 3, reps: 8 }],
});
const update = async (original: Workout, draft: WorkoutDraft) => ({ id: original.id, ...draft });
afterEach(() => {
	vi.useRealTimers();
});

it('debounces changes, pauses during typing and flushes immediately on commit', async () => {
	vi.useFakeTimers();
	const write = vi.fn(update);
	const save = new WorkoutAutosave(initial(), write);
	save.draft.name = 'Day';
	save.change();
	await vi.advanceTimersByTimeAsync(220);
	save.change();
	await vi.advanceTimersByTimeAsync(150);
	expect(write).not.toHaveBeenCalled();
	await vi.advanceTimersByTimeAsync(100);
	expect(write).toHaveBeenCalledTimes(1);
	save.draft.focus = 'New';
	save.change();
	save.editing();
	await vi.advanceTimersByTimeAsync(300);
	expect(write).toHaveBeenCalledTimes(1);
	save.change();
	await save.flush();
	expect(write).toHaveBeenCalledTimes(2);
	await vi.runAllTimersAsync();
	expect(write).toHaveBeenCalledTimes(2);
	expect(save.dirty).toBe(false);
});

it('serializes edits, keeping newer input and attaching new IDs by row identity after reorder', async () => {
	let resolve!: (value: Workout) => void;
	const write = vi.fn(update).mockImplementationOnce(() => new Promise((r) => (resolve = r)));
	const draft = initial();
	const save = new WorkoutAutosave(draft, write);
	draft.exercises.push({ name: 'Row', sets: 3, reps: 8 });
	const done = save.flush();
	expect(save.saving).toBe(true);
	draft.exercises.reverse();
	draft.exercises[0].reps = 9;
	save.change();
	draft.name = 'Newer';
	void save.flush();
	expect(write).toHaveBeenCalledTimes(1);
	expect(write.mock.calls[0][1].exercises[1].reps).toBe(8);
	const saved = initial();
	saved.exercises.push({ id: 7, exerciseId: 8, name: 'Row', sets: 3, reps: 8 });
	resolve(saved);
	await done;
	expect(write).toHaveBeenCalledTimes(2);
	expect(write.mock.calls[1][0]).toEqual(saved);
	expect(write.mock.calls[1][1]).toMatchObject({
		name: 'Newer',
		exercises: [{ id: 7, exerciseId: 8, reps: 9 }, { id: 2 }],
	});
	expect(save.dirty).toBe(false);
	expect(save.saving).toBe(false);
});

it('does not resurrect deleted rows or overwrite a name typed during a pending write', async () => {
	let finish!: (value: Workout) => void;
	const write = vi.fn(update).mockImplementationOnce(() => new Promise((r) => (finish = r)));
	const save = new WorkoutAutosave(initial(), write);
	save.draft.focus = 'Strength';
	const pending = save.flush();
	save.draft.exercises.splice(0, 1);
	save.flush();
	save.draft.name = 'Typing';
	save.editing();
	finish({ ...initial(), focus: 'Strength' });
	await pending;
	expect(save.draft.name).toBe('Typing');
	expect(save.draft.exercises).toEqual([]);
	expect(write).toHaveBeenCalledTimes(1);
	await save.flush();
	expect(write.mock.calls[1][1].exercises).toEqual([]);
});

it('preserves failed drafts, retries latest changes and reverts to the last confirmed snapshot', async () => {
	const write = vi.fn(update).mockRejectedValueOnce(Error('Offline'));
	const save = new WorkoutAutosave(initial(), write);
	save.draft.focus = 'Tempo';
	await save.flush();
	expect(save.error).toBe('Offline');
	expect(save.draft.focus).toBe('Tempo');
	save.draft.name = 'New';
	await save.retry();
	expect(save.error).toBe('');
	expect(save.dirty).toBe(false);
	write.mockRejectedValueOnce(Error('Offline again'));
	save.draft.exercises[0].reps = 20;
	await save.flush();
	save.revert();
	expect(save.draft).toEqual({ ...initial(), focus: 'Tempo', name: 'New' });
	expect(save.error).toBe('');
});

it('blocks the entire write for blank names and invalid targets until corrected or removed', async () => {
	const write = vi.fn(update);
	const save = new WorkoutAutosave(initial(), write);
	save.draft.focus = 'Strength';
	const row = { name: ' ', sets: 3, reps: 8 };
	save.draft.exercises.push(row);
	await save.flush();
	expect(save.validation).toContain('Exercise name');
	row.name = 'Press';
	row.reps = 0;
	await save.flush();
	expect(save.validation).toContain('reps');
	expect(write).not.toHaveBeenCalled();
	save.draft.exercises.pop();
	await save.flush();
	expect(write).toHaveBeenCalledTimes(1);
});
