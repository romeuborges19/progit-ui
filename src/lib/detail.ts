import type { Named, Program, Block, Workout } from "./plan";

type ExerciseDetail = {
  exercise: Named;
  exercise_order: number;
  id: number;
  sets: number;
  reps: number;
  weight: number | null;
  rpe: number | null;
  rir: number | null;
};
export type WorkoutDetail = Named & {
  focus: string;
  exercises: ExerciseDetail[];
};
type WeekDetail = Named & { workouts: WorkoutDetail[] };
export type BlockDetail = Named & { training_weeks: WeekDetail[] };
export type ProgramDetail = Named & { training_blocks: BlockDetail[] };

export function fromWorkout({
  id,
  name,
  focus,
  exercises,
}: WorkoutDetail): Workout {
  return {
    id,
    name,
    focus,
    exercises: exercises.map((row) => ({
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

export function fromDetail(detail: ProgramDetail): Program {
  return {
    id: detail.id,
    name: detail.name,
    blocks: detail.training_blocks.map(fromBlock),
  };
}
