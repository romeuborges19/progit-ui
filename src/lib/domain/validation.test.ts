import { it, expect } from 'vitest';
import { requiredName, validateRegistration, validateWorkout } from './validation';
import { parseId } from './helpers';

it('checks character and UTF-8 byte limits independently', () => {
	const input = {
		username: 'abc.1_',
		firstName: 'First',
		lastName: 'Last',
		password: 'é'.repeat(36),
	};
	expect(() => validateRegistration(input)).not.toThrow();
	for (const invalid of [
		{ username: 'ß123' },
		{ firstName: ' ' },
		{ lastName: 'a'.repeat(101) },
		{ password: 'é'.repeat(37) },
		{ password: '🙂'.repeat(7) },
	]) {
		expect(() => validateRegistration({ ...input, ...invalid })).toThrow();
	}
	expect(requiredName('x'.repeat(255))).toHaveLength(255);
	expect(() => requiredName('x'.repeat(256))).toThrow();
});
it('checks optional targets, decimal precision and integer bounds', () => {
	const row = { name: 'Row', sets: 1, reps: 2147483647, weight: 9999.99, rpe: 10, rir: 99.9 };
	const plan = { name: 'Session', focus: '', exercises: [row] };
	expect(validateWorkout(plan)).toEqual(plan);
	for (const invalid of [
		{ sets: 0 },
		{ reps: 2147483648 },
		{ reps: 1.2 },
		{ weight: 10000 },
		{ weight: 0.001 },
		{ rpe: 11 },
		{ rir: 100 },
		{ rir: -1 },
	]) {
		expect(() => validateWorkout({ ...plan, exercises: [{ ...row, ...invalid }] })).toThrow();
	}
});
it('accepts positive integer IDs including legacy time-based IDs', () => {
	for (const invalid of ['0', '-2', '3.1', '1e2', ' 3', '3junk', '9007199254740992'])
		expect(parseId(invalid)).toBeUndefined();
	expect(parseId('1789000000000')).toBe(1789000000000);
});

it('trims inline text, allows optional zeros and rejects unfinished cells', () => {
	const row = { name: ' Lift ', sets: 1, reps: 1, weight: 0, rpe: 0, rir: 0 };
	const draft = { name: ' Day ', focus: '  ', exercises: [row] };
	expect(validateWorkout(draft)).toEqual({
		name: 'Day',
		focus: '',
		exercises: [{ ...row, name: 'Lift' }],
	});
	for (const change of [
		{ name: ' ' },
		{ sets: NaN },
		{ reps: 0 },
		{ weight: -1 },
		{ rpe: 9.99 },
		{ rir: 0.01 },
	])
		expect(() => validateWorkout({ ...draft, exercises: [{ ...row, ...change }] })).toThrow();
	expect(() => validateWorkout({ ...draft, focus: 'x'.repeat(256) })).toThrow();
	expect(() => requiredName('  ')).toThrow();
});
