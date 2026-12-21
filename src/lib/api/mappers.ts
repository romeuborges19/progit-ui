import type {
	Block,
	Program,
	Workout,
	ProgramSummary,
	Exercise,
	CopyDestination,
	WorkoutDraft,
} from '../domain/models';
import type {
	BlockDetail,
	ProgramDetail,
	WorkoutDetail,
	SummaryDto,
	CopyWeek,
	WorkoutUpdate,
} from './dto';
export function fromSummary(dto: SummaryDto): ProgramSummary {
	return {
		id: dto.id,
		name: dto.name,
		blockCount: dto.block_count,
		weekCount: dto.week_count,
		workoutCount: dto.workout_count,
	};
}
export function fromWorkout({ id, name, focus, exercises }: WorkoutDetail): Workout {
	return {
		id,
		name,
		focus,
		exercises: [...exercises]
			.sort((a, b) => a.exercise_order - b.exercise_order)
			.map((row) => ({
				id: row.id,
				exerciseId: row.exercise.id,
				name: row.exercise.name,
				sets: row.sets,
				reps: row.reps,
				weight: row.weight ?? undefined,
				rpe: row.rpe ?? undefined,
				rir: row.rir ?? undefined,
			})),
	};
}
export function fromBlock({ id, name, training_weeks }: BlockDetail): Block {
	return {
		id,
		name,
		weeks: training_weeks.map(({ id, name, workouts }) => ({
			id,
			name,
			workouts: workouts.map(fromWorkout),
		})),
	};
}
export function fromDetail({ id, name, training_blocks }: ProgramDetail): Program {
	return { id, name, blocks: training_blocks.map(fromBlock) };
}
export function toCopy(name: string, sourceId: number, target: CopyDestination): CopyWeek {
	if ('newBlock' in target) return { name, new_training_block: { name: target.newBlock } };
	return sourceId === target.blockId ? { name } : { name, training_block_id: target.blockId };
}
function toRow(
	{ id, sets, reps, weight, rpe, rir }: Exercise,
	exercise_id: number,
	order: number,
	editing: boolean,
) {
	return {
		...(editing && id != null ? { id } : {}),
		exercise_id,
		exercise_order: order,
		sets,
		reps,
		weight,
		rpe,
		rir,
	};
}
export function toWorkout(
	{ name, focus, exercises }: WorkoutDraft,
	ids: number[] | undefined,
	editing: boolean,
): WorkoutUpdate {
	if (!ids) return { name, focus };
	return { name, focus, exercises: exercises.map((row, i) => toRow(row, ids[i], i + 1, editing)) };
}
