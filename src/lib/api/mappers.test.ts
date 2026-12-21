import { expect, it } from 'vitest';
import { fromDetail, toWorkout, toCopy } from './mappers';

const row = {
	id: 7,
	exercise: { id: 4, name: 'Press' },
	sets: 3,
	reps: 6,
	exercise_order: 2,
	weight: 0,
	rpe: null,
	rir: null,
};
it('maps nested detail in prescribed order and preserves zero targets', () => {
	const plan = fromDetail({
		id: 1,
		author_id: 3,
		name: 'Plan',
		training_blocks: [
			{
				id: 2,
				name: 'Block',
				training_weeks: [
					{
						id: 3,
						name: 'Week',
						workouts: [
							{
								id: 5,
								name: 'A',
								focus: 'Push',
								exercises: [row, { ...row, id: 6, exercise_order: 1 }],
							},
						],
					},
				],
			},
		],
	});
	const rows = plan.blocks[0].weeks[0].workouts[0].exercises;
	expect(rows.map((r) => r.id)).toEqual([6, 7]);
	expect(rows[1]).toEqual({
		id: 7,
		exerciseId: 4,
		name: 'Press',
		sets: 3,
		reps: 6,
		weight: 0,
		rpe: undefined,
		rir: undefined,
	});
});
it('whitelists writes and only sends existing row IDs for updates', () => {
	const item = { id: 7, exerciseId: 4, name: 'Press', sets: 3, reps: 6, uiOnly: true };
	const draft = { name: 'Workout', focus: 'Strength', exercises: [item], local: true };
	const body = { name: 'Workout', focus: 'Strength' };
	const expected = { exercise_id: 4, exercise_order: 1, sets: 3, reps: 6 };
	expect(toWorkout(draft, [4], false)).toEqual({ ...body, exercises: [expected] });
	expect(toWorkout(draft, [4], true)).toEqual({ ...body, exercises: [{ ...expected, id: 7 }] });
	expect(toWorkout(draft, undefined, true)).toStrictEqual(body);
	expect(toWorkout({ ...draft, exercises: [] }, [], true)).toStrictEqual({
		...body,
		exercises: [],
	});
});
it('sends only the selected week destination', () => {
	expect(toCopy('A', 2, { blockId: 2 })).toStrictEqual({ name: 'A' });
	expect(toCopy('A', 2, { blockId: 5 })).toStrictEqual({ name: 'A', training_block_id: 5 });
	expect(toCopy('A', 2, { newBlock: 'B' })).toStrictEqual({
		name: 'A',
		new_training_block: { name: 'B' },
	});
});
