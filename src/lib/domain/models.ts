export type Named = { id: number; name: string };
export type Targets = {
	sets: number;
	reps: number;
	weight?: number;
	rpe?: number;
	rir?: number;
};
export type Exercise = Targets & {
	name: string;
	id?: number;
	exerciseId?: number;
};
export type WorkoutDraft = { name: string; focus: string; exercises: Exercise[] };
export type Workout = WorkoutDraft & { id: number };
export type Week = Named & { workouts: Workout[] };
export type Block = Named & { weeks: Week[] };
export type Program = Named & { blocks: Block[] };
export type ProgramSummary = Named & {
	blockCount: number;
	weekCount: number;
	workoutCount: number;
};
export type WeekRef = { programId: number; blockId: number; weekId: number };
export type CopyDestination = { blockId: number } | { newBlock: string };
export type Credentials = { username: string; password: string };
export type Registration = Credentials & { firstName: string; lastName: string };
