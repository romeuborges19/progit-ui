import type { Named, Targets, Credentials } from '../domain/models';
export type Tokens = { access_token: string; refresh_token: string };
export type UserCreate = Credentials & { first_name: string; last_name: string };
export type User = Omit<UserCreate, 'password'> & { id: number };
export type ProgramDto = Named & { author_id: number };
export type SummaryDto = ProgramDto & {
	block_count: number;
	week_count: number;
	workout_count: number;
};
export type ExerciseDetail = {
	id: number;
	exercise: Named;
	exercise_order: number;
	sets: number;
	reps: number;
	weight: number | null;
	rpe: number | null;
	rir: number | null;
};
export type WorkoutDetail = Named & {
	workout_order: number;
	focus: string;
	exercises: ExerciseDetail[];
};
export type WeekDetail = Named & { week_order: number; workouts: WorkoutDetail[] };
export type BlockDetail = Named & { block_order: number; training_weeks: WeekDetail[] };
export type ProgramDetail = ProgramDto & { training_blocks: BlockDetail[] };
export type CreatedBlock = Named & { block_order: number; program: ProgramDto };
export type CreatedWeek = Named & { week_order: number; training_block: CreatedBlock };
export type CreatedWorkout = WorkoutDetail & { training_week: CreatedWeek };
export type ExerciseCreate = Targets & { exercise_id: number; exercise_order: number };
export type WorkoutCreate = { name: string; focus: string; exercises?: ExerciseCreate[] };
export type WorkoutUpdate = {
	name: string;
	focus: string;
	exercises?: (ExerciseCreate & { id?: number })[];
};
export type CopyWeek = { name: string } & (
	| { training_block_id?: number; new_training_block?: never }
	| { new_training_block: { name: string }; training_block_id?: never }
);
export type CatalogExercise = Named & { muscles?: Named[] };
