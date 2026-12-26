import type { PlanRepository } from '../repositories/plan-repository';
import type {
	Program,
	ProgramSummary,
	WeekRef,
	CopyDestination,
	Named,
	Workout,
	Block,
} from '../domain/models';
import { byId, message } from '../domain/helpers';
import { maxName } from '../domain/validation';
import { WorkoutAutosave } from './workout-autosave.svelte';
import { SvelteSet } from 'svelte/reactivity';
import { tick } from 'svelte';

function copyName(name: string) {
	const suffix = ' (copy)';
	return [...name].slice(0, maxName - suffix.length).join('') + suffix;
}

export class Programs {
	summaries = $state.raw<ProgramSummary[]>([]);
	program = $state<Program>();
	loading = $state(true);
	error = $state('');
	busy = $state(false);
	issue = $state('');
	readonly addedExercises = new SvelteSet<string>();
	private saves = new Map<number, WorkoutAutosave>();
	constructor(readonly repo: PlanRepository) {}
	async load(signal: AbortSignal, id?: number) {
		this.loading = true;
		this.error = '';
		for (const save of this.saves.values()) save.dispose();
		this.saves.clear();
		this.addedExercises.clear();
		this.issue = '';
		this.program = undefined;
		try {
			if (id === undefined) {
				const items = await this.repo.list(signal);
				if (!signal.aborted) this.summaries = items;
			} else if (id > 0) {
				const program = await this.repo.detail(id, signal);
				if (!signal.aborted) this.program = program;
			}
		} catch (error) {
			if (!signal.aborted) this.error = message(error);
		} finally {
			if (!signal.aborted) this.loading = false;
		}
	}
	sheet(workout: Workout) {
		let save = this.saves.get(workout.id);
		if (!save) {
			const programId = this.program!.id;
			save = new WorkoutAutosave(workout, async (original, draft) => {
				const saved = await this.repo.updateWorkout(programId, original, draft);
				for (const row of saved.exercises) this.addedExercises.add(row.name);
				return saved;
			});
			this.saves.set(workout.id, save);
		}
		return save;
	}
	get pending() {
		return [...this.saves.values()].filter((s) => s.dirty || s.saving || s.error);
	}
	private forget(workouts: Workout[]) {
		for (const { id } of workouts) {
			this.saves.get(id)?.dispose();
			this.saves.delete(id);
		}
	}
	// Structure changes share a lock so every order PUT contains a complete permutation.
	async mutate(action: () => Promise<void>) {
		if (this.busy) throw Error('Another change is still saving. Try again in a moment.');
		this.busy = true;
		this.issue = '';
		try {
			await action();
		} finally {
			this.busy = false;
		}
	}
	async run(action: () => Promise<void>) {
		try {
			await this.mutate(action);
		} catch (error) {
			this.issue = message(error);
		}
	}
	async reorder<T extends Named>(
		items: T[],
		from: number,
		to: number,
		write: (ids: number[]) => Promise<void>,
	) {
		if (from === to || !items[from] || !items[to]) return;
		await this.run(async () => {
			const previous = [...items];
			move(items, from, to);
			try {
				await write(items.map((i) => i.id));
			} catch (error) {
				items.splice(0, items.length, ...previous);
				throw error;
			}
		});
	}
	async rename(item: Named, request: Promise<Named>) {
		item.name = (await request).name;
	}
	async addBlock(name: string) {
		const p = this.program!;
		const block = await this.repo.addBlock(p.id, name);
		p.blocks.push(block);
		return block.id;
	}
	async copyBlock(block: Block) {
		const p = this.program!;
		const workouts = block.weeks.flatMap((week) => week.workouts);
		await Promise.all(workouts.map((w) => this.finish(w)));
		const copy = await this.repo.copyBlock(p.id, block.id, copyName(block.name));
		p.blocks.push(copy);
		return copy.id;
	}
	async deleteProgram() {
		const p = this.program!;
		await this.repo.deleteProgram(p.id);
		this.forget(p.blocks.flatMap((b) => b.weeks).flatMap((w) => w.workouts));
	}
	async deleteBlock(block: Block) {
		const p = this.program!;
		await this.repo.deleteBlock(p.id, block.id);
		this.forget(block.weeks.flatMap((w) => w.workouts));
		p.blocks = p.blocks.filter((b) => b.id !== block.id);
	}
	async addWeek(blockId: number, name: string) {
		const p = this.program!;
		const week = await this.repo.addWeek(p.id, blockId, name);
		byId(p.blocks, blockId).weeks.push(week);
		await reveal('week-' + week.id);
	}
	private async finish(workout: Workout) {
		const save = this.sheet(workout);
		await save.flush();
		if (save.error || save.validation || save.dirty)
			throw Error(
				'Finish saving ' + workout.name + ' before copying. ' + (save.error || save.validation),
			);
	}
	async copyWeek(ref: WeekRef, name: string, destination: CopyDestination) {
		const p = this.program!;
		const source = byId(byId(p.blocks, ref.blockId).weeks, ref.weekId);
		await Promise.all(source.workouts.map((w) => this.finish(w)));
		const result = await this.repo.copyWeek(ref, name, destination);
		const prev = p.blocks.find((b) => b.id === result.id);
		// Preserve live draft objects in the destination block.
		const added = result.weeks.filter((w) => !prev?.weeks.some((old) => old.id === w.id));
		if (prev) prev.weeks.push(...added);
		else p.blocks.push(result);
		return { blockId: result.id, weekId: added.at(-1)?.id };
	}
	async deleteWeek(ref: WeekRef) {
		const block = byId(this.program!.blocks, ref.blockId);
		await this.repo.deleteWeek(ref);
		this.forget(byId(block.weeks, ref.weekId).workouts);
		block.weeks = block.weeks.filter((w) => w.id !== ref.weekId);
	}
	async addWorkout(ref: WeekRef, source?: Workout) {
		const week = byId(byId(this.program!.blocks, ref.blockId).weeks, ref.weekId);
		if (source) await this.finish(source);
		const draft = source
			? { ...$state.snapshot(source), name: copyName(source.name) }
			: { name: 'Workout ' + (week.workouts.length + 1), focus: '', exercises: [] };
		const workout = await this.repo.createWorkout(ref, draft);
		week.workouts.push(workout);
		await reveal('workout-' + workout.id);
		document.querySelector<HTMLInputElement>('#workout-' + workout.id + ' input')?.select();
	}
	async deleteWorkout(ref: WeekRef, id: number) {
		const week = byId(byId(this.program!.blocks, ref.blockId).weeks, ref.weekId);
		await this.repo.deleteWorkout(ref.programId, id);
		this.forget([byId(week.workouts, id)]);
		week.workouts = week.workouts.filter((w) => w.id !== id);
	}
}
export function move<T>(items: T[], from: number, to: number) {
	items.splice(to, 0, ...items.splice(from, 1));
}
export async function reveal(id: string) {
	await tick();
	document.getElementById(id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
