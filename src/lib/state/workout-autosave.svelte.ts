import type { Workout, WorkoutDraft } from '../domain/models';
import { message, sameRows } from '../domain/helpers';
import { validateWorkout } from '../domain/validation';

type Write = (confirmed: Workout, draft: WorkoutDraft) => Promise<Workout>;

export class WorkoutAutosave {
	readonly draft: Workout;
	private confirmed = $state.raw<Workout>()!;
	private timer?: ReturnType<typeof setTimeout>;
	private running?: Promise<void>;
	private queued = false;
	private disposed = false;
	saving = $state(false);
	error = $state('');
	get dirty() {
		const { name, focus, exercises } = this.confirmed;
		return (
			name !== this.draft.name ||
			focus !== this.draft.focus ||
			!sameRows(exercises, this.draft.exercises)
		);
	}
	get validation() {
		try {
			validateWorkout(this.draft);
			return '';
		} catch (error) {
			return message(error);
		}
	}
	constructor(
		workout: Workout,
		private write: Write,
	) {
		this.draft = workout;
		this.confirmed = $state.snapshot(workout);
	}

	// A pending blur must never create a catalog entry for a partially typed name.
	editing() {
		clearTimeout(this.timer);
		this.queued = false;
	}
	change() {
		clearTimeout(this.timer);
		if (this.error || this.disposed) return;
		if (this.running) this.queued = true;
		else this.timer = setTimeout(() => void this.flush(), 250);
	}
	flush(): Promise<void> {
		clearTimeout(this.timer);
		if (this.disposed || this.error) return Promise.resolve();
		if (this.running) {
			this.queued = true;
			return this.running;
		}
		if (!this.dirty || this.validation) return Promise.resolve();
		this.saving = true;
		this.running = this.drain().finally(() => {
			this.running = undefined;
			this.saving = false;
		});
		return this.running;
	}
	private async drain() {
		try {
			do {
				this.queued = false;
				const snapshot = $state.snapshot(this.draft);
				const body = validateWorkout(snapshot);
				// Keep object references in request order, even if a row moves or disappears.
				const rows = [...this.draft.exercises];
				const saved = await this.write(this.confirmed, body);
				this.confirmed = saved;
				for (const key of ['name', 'focus'] as const) {
					if (this.draft[key] === snapshot[key]) this.draft[key] = saved[key];
				}
				rows.forEach((row, index) => {
					const returned = saved.exercises[index];
					row.id = returned.id;
					if (row.name === snapshot.exercises[index].name) {
						row.name = returned.name;
						row.exerciseId = returned.exerciseId;
					}
				});
			} while (this.queued && !this.disposed && this.dirty && !this.validation);
		} catch (error) {
			this.error = message(error);
		}
	}
	retry() {
		this.error = '';
		return this.flush();
	}
	revert() {
		if (this.saving) return;
		this.editing();
		this.error = '';
		Object.assign(this.draft, structuredClone(this.confirmed));
	}
	dispose() {
		this.disposed = true;
		this.editing();
	}
}
