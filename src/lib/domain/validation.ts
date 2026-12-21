import type { Registration, WorkoutDraft } from './models';

export const usernamePattern = /^[a-zA-Z0-9_.]{3,30}$/;
export const maxName = 255;
export const maxInt = 2147483647;
export const limits = {
	sets: { min: 1, max: maxInt, step: 1 },
	reps: { min: 1, max: maxInt, step: 1 },
	weight: { min: 0, max: 9999.99, step: 0.01 },
	rpe: { min: 0, max: 10, step: 0.1 },
	rir: { min: 0, max: 99.9, step: 0.1 },
};

export function requiredName(input: string, label = 'Name', max = maxName) {
	const value = input.trim();
	if (!value || [...value].length > max) throw Error(`${label} must be 1 to ${max} characters.`);
	return value;
}

export function validateRegistration(input: Registration) {
	if (!usernamePattern.test(input.username))
		throw Error('Use 3–30 letters, numbers, underscores or periods for your username.');
	requiredName(input.firstName, 'First name', 100);
	requiredName(input.lastName, 'Last name', 100);
	if (
		!input.password.trim() ||
		[...input.password].length < 8 ||
		new TextEncoder().encode(input.password).length > 72
	)
		throw Error('Use at least 8 characters and at most 72 bytes for your password.');
}

export type TargetKey = keyof typeof limits;
export const targetKeys = Object.keys(limits) as TargetKey[];

export function validTarget(key: TargetKey, n: number | undefined) {
	if (n == null) return key !== 'sets' && key !== 'reps';
	const { min, max, step } = limits[key];
	return (
		Number.isFinite(n) && n >= min && n <= max && Math.abs(n / step - Math.round(n / step)) <= 1e-8
	);
}

export function validateWorkout(draft: WorkoutDraft): WorkoutDraft {
	const name = requiredName(draft.name, 'Workout name');
	const focus = draft.focus.trim();
	if ([...focus].length > maxName) throw Error('Focus must be 255 characters or fewer.');
	const exercises = draft.exercises.map((row) => {
		const name = requiredName(row.name, 'Exercise name');
		for (const key of targetKeys) {
			const { min, max, step } = limits[key];
			if (!validTarget(key, row[key]))
				throw Error(`Check ${key} for ${name}. Use ${min} to ${max} in increments of ${step}.`);
		}
		return { ...row, name };
	});
	return { name, focus, exercises };
}
