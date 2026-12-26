import type {
	Block,
	CopyDestination,
	Exercise,
	Named,
	Program,
	Week,
	WeekRef,
	Workout,
	WorkoutDraft,
} from '../domain/models';
import { byId, locateWorkout, summarize } from '../domain/helpers';
import type { PlanRepository } from './plan-repository';
import { requiredName } from '../domain/validation';
import { samples } from './guest-samples';

const key = 'progit.guest';
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
function browserStorage() {
	try {
		return localStorage;
	} catch {
		return undefined;
	}
}
// Visit programs first so migration keeps old top-level IDs wherever possible.
function entities(plans: Program[]): Named[] {
	const blocks = plans.flatMap((p) => p.blocks);
	const weeks = blocks.flatMap((b) => b.weeks);
	return [...plans, ...blocks, ...weeks, ...weeks.flatMap((w) => w.workouts)];
}
function largest(items: Named[]) {
	return items.reduce(
		(max, item) => (Number.isSafeInteger(item.id) ? Math.max(max, item.id) : max),
		0,
	);
}
type LegacyExercise = { name: string; sets: Omit<Exercise, 'name' | 'sets'>[] };
function migrate(item: Exercise | LegacyExercise) {
	if (typeof item.name !== 'string') throw Error('Invalid exercise');
	if (!Array.isArray(item.sets)) {
		if (!Number.isInteger(item.sets) || !('reps' in item) || !Number.isInteger(item.reps))
			throw Error('Invalid targets');
		return [item];
	}
	const rows: Exercise[] = [];
	for (const { reps, weight, rpe, rir } of item.sets) {
		if (!Number.isInteger(reps)) throw Error('Invalid set');
		const last = rows.at(-1);
		if (
			last &&
			last.reps === reps &&
			last.weight === weight &&
			last.rpe === rpe &&
			last.rir === rir
		)
			last.sets++;
		else rows.push({ name: item.name, sets: 1, reps, weight, rpe, rir });
	}
	return rows;
}
export function readGuestPlans(json: string | null): Program[] {
	if (!json) return samples();
	try {
		const plans: Program[] = JSON.parse(json);
		for (const program of plans)
			for (const block of program.blocks)
				for (const week of block.weeks)
					for (const workout of week.workouts) {
						workout.focus = typeof workout.focus === 'string' ? workout.focus : '';
						workout.exercises = workout.exercises.flatMap(migrate);
					}
		const all = entities(plans);
		let high = largest(all);
		const used = new Set<number>();
		for (const item of all) {
			if (typeof item.name !== 'string') throw Error('Invalid plan');
			if (!Number.isSafeInteger(item.id) || item.id <= 0 || used.has(item.id)) item.id = ++high;
			used.add(item.id);
		}
		return plans;
	} catch {
		return samples();
	}
}

export class GuestPlanRepository implements PlanRepository {
	private plans: Program[];
	private high: number;
	constructor(private storage: StorageLike | undefined = browserStorage()) {
		let json = null,
			previous = 0;
		try {
			json = storage?.getItem(key) ?? null;
			previous = Number(storage?.getItem(key + '.lastId'));
		} catch {
			/* Use in-memory samples when storage is unavailable. */
		}
		this.plans = readGuestPlans(json);
		this.high = Math.max(
			largest(entities(this.plans)),
			Number.isSafeInteger(previous) ? previous : 0,
		);
	}
	private next() {
		return ++this.high;
	}
	private save<T>(result: T): T {
		try {
			this.storage?.setItem(key + '.lastId', String(this.high));
			this.storage?.setItem(key, JSON.stringify(this.plans));
		} catch {
			/* Keep edits available in memory when storage is full or disabled. */
		}
		return structuredClone(result);
	}
	private block(programId: number, blockId: number) {
		return byId(byId(this.plans, programId).blocks, blockId);
	}
	private week(ref: WeekRef) {
		return byId(this.block(ref.programId, ref.blockId).weeks, ref.weekId);
	}
	async list() {
		return this.plans.map(summarize);
	}
	async detail(id: number) {
		return structuredClone(this.plans.find((p) => p.id === id));
	}
	async exercises() {
		const names = new Set([
			'Bench press',
			'Squat',
			'Deadlift',
			'Pull-up',
			'Barbell row',
			'Overhead press',
		]);
		for (const p of this.plans)
			for (const b of p.blocks)
				for (const w of b.weeks)
					for (const workout of w.workouts)
						for (const row of workout.exercises) names.add(row.name);
		return [...names].map((name, i) => ({ name, id: i + 1 }));
	}
	async createProgram(name: string) {
		const id = this.next();
		this.plans.unshift({
			id,
			name: requiredName(name),
			blocks: [
				{
					id: this.next(),
					name: 'Block 1',
					weeks: [{ id: this.next(), name: 'Week 1', workouts: [] }],
				},
			],
		});
		return this.save(id);
	}
	private rename(item: Named, name: string) {
		item.name = requiredName(name);
		return this.save({ id: item.id, name: item.name });
	}
	async renameProgram(id: number, name: string) {
		return this.rename(byId(this.plans, id), name);
	}
	private remove(items: Named[], id: number) {
		items.splice(items.indexOf(byId(items, id)), 1);
		this.save(undefined);
	}
	async deleteProgram(id: number) {
		this.remove(this.plans, id);
	}
	async renameBlock(id: number, blockId: number, name: string) {
		return this.rename(this.block(id, blockId), name);
	}
	async deleteBlock(id: number, blockId: number) {
		this.remove(byId(this.plans, id).blocks, blockId);
	}
	async renameWeek(ref: WeekRef, name: string) {
		return this.rename(this.week(ref), name);
	}
	private order<T extends Named>(items: T[], ids: number[]) {
		const lookup = new Map(items.map((item) => [item.id, item]));
		if (new Set(ids).size !== ids.length) throw Error('duplicate_id');
		if (ids.length !== items.length || ids.some((id) => !lookup.has(id)))
			throw Error('invalid_order');
		items.splice(0, items.length, ...ids.map((id) => lookup.get(id)!));
		this.save(undefined);
	}
	async reorderBlocks(id: number, ids: number[]) {
		this.order(byId(this.plans, id).blocks, ids);
	}
	async reorderWeeks(id: number, blockId: number, ids: number[]) {
		this.order(this.block(id, blockId).weeks, ids);
	}
	async reorderWorkouts(ref: WeekRef, ids: number[]) {
		this.order(this.week(ref).workouts, ids);
	}
	async addBlock(id: number, name: string) {
		const block: Block = { id: this.next(), name, weeks: [] };
		byId(this.plans, id).blocks.push(block);
		return this.save(block);
	}
	async copyBlock(programId: number, blockId: number, name: string) {
		const program = byId(this.plans, programId);
		const source = byId(program.blocks, blockId);
		const copy: Block = {
			id: this.next(),
			name: requiredName(name),
			weeks: source.weeks.map((week) => this.cloneWeek(week)),
		};
		program.blocks.push(copy);
		return this.save(copy);
	}
	async addWeek(id: number, blockId: number, name: string) {
		const week = { id: this.next(), name, workouts: [] };
		this.block(id, blockId).weeks.push(week);
		return this.save(week);
	}
	private cloneWeek(source: Week) {
		const copy = structuredClone(source);
		copy.id = this.next();
		for (const workout of copy.workouts) {
			workout.id = this.next();
			for (const row of workout.exercises) row.id = this.next();
		}
		return copy;
	}
	async copyWeek(ref: WeekRef, name: string, target: CopyDestination) {
		const source = this.week(ref);
		let block: Block;
		if ('newBlock' in target) {
			block = { id: this.next(), name: target.newBlock, weeks: [] };
			byId(this.plans, ref.programId).blocks.push(block);
		} else block = this.block(ref.programId, target.blockId);
		const copy = this.cloneWeek(source);
		copy.name = name;
		block.weeks.push(copy);
		return this.save(block);
	}
	async deleteWeek(ref: WeekRef) {
		const block = this.block(ref.programId, ref.blockId);
		this.remove(block.weeks, ref.weekId);
	}
	async createWorkout(ref: WeekRef, draft: WorkoutDraft) {
		const workout = { ...structuredClone(draft), id: this.next() };
		for (const row of workout.exercises) row.id = this.next();
		this.week(ref).workouts.push(workout);
		return this.save(workout);
	}
	private find(programId: number, id: number) {
		const found = locateWorkout(byId(this.plans, programId), id);
		if (!found) throw Error('Workout not found.');
		return found;
	}
	async updateWorkout(programId: number, original: Workout, draft: WorkoutDraft) {
		const { workout } = this.find(programId, original.id);
		const updated = structuredClone(draft);
		for (const row of updated.exercises) row.id ??= this.next();
		Object.assign(workout, updated);
		return this.save(workout);
	}
	async deleteWorkout(programId: number, id: number) {
		const { week } = this.find(programId, id);
		week.workouts = week.workouts.filter((w) => w.id !== id);
		this.save(undefined);
	}
}
