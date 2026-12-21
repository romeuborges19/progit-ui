import type { Program } from '../domain/models';
export function samples(): Program[] {
	let next = 3;
	return ['Strength Foundations', 'Push Pull Legs', 'Full Body Reset'].map((name, i) => ({
		id: 3 - i,
		name,
		blocks: Array.from({ length: [2, 3, 1][i] }, (_, b) => ({
			id: ++next,
			name: 'Block ' + (b + 1),
			weeks: Array.from({ length: 4 }, (_, w) => ({
				id: ++next,
				name: 'Week ' + (w + 1),
				workouts: [
					[
						['Upper A', 'Bench press', 'Barbell row'],
						['Lower A', 'Squat', 'Leg curl'],
						['Upper B', 'Overhead press', 'Pull-up'],
						['Lower B', 'Deadlift', 'Lunge'],
					],
					[
						['Push', 'Bench press', 'Overhead press'],
						['Pull', 'Pull-up', 'Barbell row'],
						['Legs', 'Squat', 'Leg curl'],
					],
					[
						['Full body A', 'Squat', 'Bench press'],
						['Full body B', 'Deadlift', 'Pull-up'],
						['Full body C', 'Lunge', 'Overhead press'],
					],
				][i].map(([name, ...moves]) => ({
					id: ++next,
					name,
					focus: '',
					exercises: moves.map((name) => ({
						name,
						sets: 3,
						reps: 8 + w,
					})),
				})),
			})),
		})),
	}));
}
