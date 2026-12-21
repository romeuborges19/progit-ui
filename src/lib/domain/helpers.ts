import type { Exercise, Named, Program, ProgramSummary } from './models';

export function parseId(value: string | undefined | null) {
	if (!value || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) return undefined;
	return Number(value);
}
export function summarize({ id, name, blocks }: Program): ProgramSummary {
	const weeks = blocks.flatMap((b) => b.weeks);
	return {
		id,
		name,
		blockCount: blocks.length,
		weekCount: weeks.length,
		workoutCount: weeks.reduce((sum, w) => sum + w.workouts.length, 0),
	};
}
export function count(n: number, label: string) {
	return `${n} ${label}${n === 1 ? '' : 's'}`;
}
export function message(error: unknown) {
	return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
export function byId<T extends Named>(items: T[], id: number) {
	const item = items.find((i) => i.id === id);
	if (!item) throw Error('This item is no longer available. Reopen the program to refresh it.');
	return item;
}
export function locateWorkout(program: Program, id: number) {
	for (const block of program.blocks)
		for (const week of block.weeks) {
			const workout = week.workouts.find((w) => w.id === id);
			if (workout) return { block, week, workout };
		}
}
export function sameRows(a: Exercise[], b: Exercise[]) {
	const keys = ['id', 'exerciseId', 'name', 'sets', 'reps', 'weight', 'rpe', 'rir'] as const;
	return a.length === b.length && a.every((row, i) => keys.every((k) => row[k] === b[i][k]));
}
