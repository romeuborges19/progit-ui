import type { PlanRepository } from '../repositories/plan-repository';
import type { Program, ProgramSummary, WeekRef, CopyDestination } from '../domain/models';
import { byId, message } from '../domain/helpers';
import { tick } from 'svelte';

export class Programs {
	summaries = $state.raw<ProgramSummary[]>([]);
	program = $state<Program>();
	loading = $state(true);
	error = $state('');
	constructor(private repo: PlanRepository) {}
	async load(signal: AbortSignal, id?: number) {
		this.loading = true;
		this.error = '';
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
	async addBlock(name: string) {
		const p = this.program!;
		const block = await this.repo.addBlock(p.id, name);
		p.blocks.push(block);
		await reveal('block-' + block.id);
	}
	async addWeek(blockId: number, name: string) {
		const p = this.program!;
		const week = await this.repo.addWeek(p.id, blockId, name);
		byId(p.blocks, blockId).weeks.push(week);
		await reveal('week-' + week.id);
	}
	async copyWeek(ref: WeekRef, name: string, destination: CopyDestination) {
		const p = this.program!;
		const result = await this.repo.copyWeek(ref, name, destination);
		const prev = p.blocks.find((b) => b.id === result.id);
		const week = result.weeks.find((w) => !prev?.weeks.some((old) => old.id === w.id));
		if (prev) p.blocks = p.blocks.map((b) => (b.id === result.id ? result : b));
		else p.blocks.push(result);
		if (week) await reveal('week-' + week.id);
	}
	async deleteWeek(ref: WeekRef) {
		const block = byId(this.program!.blocks, ref.blockId);
		await this.repo.deleteWeek(ref);
		block.weeks = block.weeks.filter((w) => w.id !== ref.weekId);
	}
	async deleteWorkout(ref: WeekRef, id: number) {
		const week = byId(byId(this.program!.blocks, ref.blockId).weeks, ref.weekId);
		await this.repo.deleteWorkout(ref.programId, id);
		week.workouts = week.workouts.filter((w) => w.id !== id);
	}
}
export async function reveal(id: string) {
	await tick();
	document.getElementById(id)?.scrollIntoView({ block: 'center' });
}
