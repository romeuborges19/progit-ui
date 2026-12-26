import type {
	Block,
	CopyDestination,
	Named,
	Program,
	ProgramSummary,
	Week,
	WeekRef,
	Workout,
	WorkoutDraft,
} from '../domain/models';
export interface PlanRepository {
	list(signal?: AbortSignal): Promise<ProgramSummary[]>;
	detail(id: number, signal?: AbortSignal): Promise<Program | undefined>;
	exercises(signal?: AbortSignal): Promise<Named[]>;
	createProgram(name: string): Promise<number>;
	renameProgram(id: number, name: string): Promise<Named>;
	deleteProgram(id: number): Promise<void>;
	renameBlock(id: number, blockId: number, name: string): Promise<Named>;
	deleteBlock(id: number, blockId: number): Promise<void>;
	renameWeek(ref: WeekRef, name: string): Promise<Named>;
	reorderBlocks(id: number, ids: number[]): Promise<void>;
	reorderWeeks(id: number, blockId: number, ids: number[]): Promise<void>;
	reorderWorkouts(ref: WeekRef, ids: number[]): Promise<void>;
	addBlock(id: number, name: string): Promise<Block>;
	copyBlock(programId: number, blockId: number, name: string): Promise<Block>;
	addWeek(id: number, blockId: number, name: string): Promise<Week>;
	copyWeek(ref: WeekRef, name: string, target: CopyDestination): Promise<Block>;
	deleteWeek(ref: WeekRef): Promise<void>;
	createWorkout(ref: WeekRef, draft: WorkoutDraft): Promise<Workout>;
	updateWorkout(programId: number, original: Workout, draft: WorkoutDraft): Promise<Workout>;
	deleteWorkout(programId: number, id: number): Promise<void>;
}
