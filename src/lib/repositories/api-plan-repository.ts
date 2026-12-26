import { ApiError, type ApiClient } from '../api/http';
import { ProgramsApi } from '../api/programs.api';
import { CatalogApi } from '../api/catalog.api';
import { fromSummary, fromDetail, fromBlock, fromWorkout, toWorkout, toCopy } from '../api/mappers';
import { sameRows, message } from '../domain/helpers';
import { maxInt, requiredName } from '../domain/validation';
import type { CopyDestination, Named, WeekRef, Workout, WorkoutDraft } from '../domain/models';
import type { PlanRepository } from './plan-repository';

export class ApiPlanRepository implements PlanRepository {
	private plans: ProgramsApi;
	private catalog: CatalogApi;
	private moves?: Named[];
	constructor(client: ApiClient) {
		this.plans = new ProgramsApi(client);
		this.catalog = new CatalogApi(client);
	}
	async list(signal?: AbortSignal) {
		return (await this.plans.list(signal)).map(fromSummary);
	}
	async detail(id: number, signal?: AbortSignal) {
		if (id > maxInt) return;
		try {
			return fromDetail(await this.plans.detail(id, signal));
		} catch (error) {
			if (error instanceof ApiError && error.status === 404) return;
			throw error;
		}
	}
	async exercises(signal?: AbortSignal) {
		this.moves = await this.catalog.exercises(signal);
		return [...this.moves];
	}
	private async resolve(name: string) {
		if (!this.moves) await this.exercises();
		const find = () => this.moves?.find((m) => m.name.toLowerCase() === name.toLowerCase());
		const known = find();
		if (known) return known.id;
		try {
			const move = await this.catalog.createExercise(name);
			this.moves!.push(move);
			return move.id;
		} catch (error) {
			if (
				error instanceof ApiError &&
				error.status === 409 &&
				error.code === 'exercise_already_exists'
			) {
				await this.exercises();
				const existing = find();
				if (existing) return existing.id;
			}
			throw error;
		}
	}
	private async payload(draft: WorkoutDraft, original?: Workout) {
		if (original && sameRows(draft.exercises, original.exercises))
			return toWorkout(draft, undefined, true);
		const ids: number[] = [];
		for (const row of draft.exercises) {
			if (!original && row.exerciseId) {
				ids.push(row.exerciseId);
				continue;
			}
			const prev = original?.exercises.find((i) => i.id === row.id);
			ids.push(
				prev?.exerciseId && prev.name === row.name ? prev.exerciseId : await this.resolve(row.name),
			);
		}
		return toWorkout(draft, ids, !!original);
	}
	async createProgram(name: string) {
		const { id: programId } = await this.plans.create(requiredName(name));
		try {
			const { id: blockId } = await this.addBlock(programId, 'Block 1');
			await this.addWeek(programId, blockId, 'Week 1');
			return programId;
		} catch (error) {
			throw Error(`Program created. Open it from My programs to finish setup. ${message(error)}`);
		}
	}
	async renameProgram(id: number, name: string) {
		const result = await this.plans.renameProgram(id, requiredName(name));
		return { id, name: result.name };
	}
	deleteProgram(id: number) {
		return this.plans.deleteProgram(id);
	}
	async renameBlock(id: number, blockId: number, name: string) {
		const result = await this.plans.renameBlock(id, blockId, requiredName(name));
		return { id: blockId, name: result.name };
	}
	deleteBlock(id: number, blockId: number) {
		return this.plans.deleteBlock(id, blockId);
	}
	async renameWeek(ref: WeekRef, name: string) {
		const result = await this.plans.renameWeek(ref, requiredName(name));
		return { id: ref.weekId, name: result.name };
	}
	reorderBlocks(id: number, ids: number[]) {
		return this.plans.reorderBlocks(id, ids);
	}
	reorderWeeks(id: number, blockId: number, ids: number[]) {
		return this.plans.reorderWeeks(id, blockId, ids);
	}
	reorderWorkouts(ref: WeekRef, ids: number[]) {
		return this.plans.reorderWorkouts(ref, ids);
	}
	async addBlock(programId: number, name: string) {
		const result = await this.plans.addBlock(programId, name);
		return { id: result.id, name: result.name, weeks: [] };
	}
	async copyBlock(programId: number, blockId: number, name: string) {
		return fromBlock(await this.plans.copyBlock(programId, blockId, requiredName(name)));
	}
	async addWeek(programId: number, blockId: number, name: string) {
		const result = await this.plans.addWeek(programId, blockId, name);
		return { id: result.id, name: result.name, workouts: [] };
	}
	async copyWeek(ref: WeekRef, name: string, target: CopyDestination) {
		return fromBlock(await this.plans.copyWeek(ref, toCopy(name, ref.blockId, target)));
	}
	deleteWeek(ref: WeekRef) {
		return this.plans.deleteWeek(ref);
	}
	async createWorkout(ref: WeekRef, draft: WorkoutDraft) {
		return fromWorkout(await this.plans.createWorkout(ref, await this.payload(draft)));
	}
	async updateWorkout(programId: number, original: Workout, draft: WorkoutDraft) {
		return fromWorkout(
			await this.plans.updateWorkout(original.id, await this.payload(draft, original)),
		);
	}
	deleteWorkout(programId: number, id: number) {
		return this.plans.deleteWorkout(id);
	}
}
