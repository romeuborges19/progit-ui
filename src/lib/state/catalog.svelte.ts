import type { Named } from '../domain/models';
import type { PlanRepository } from '../repositories/plan-repository';
import { message } from '../domain/helpers';

export class Catalog {
	items = $state.raw<Named[]>([]);
	loading = $state(false);
	error = $state('');
	async load(repository: PlanRepository, signal: AbortSignal) {
		this.loading = true;
		this.error = '';
		try {
			const items = await repository.exercises(signal);
			if (!signal.aborted) this.items = items;
		} catch (error) {
			if (!signal.aborted) this.error = message(error);
		} finally {
			if (!signal.aborted) this.loading = false;
		}
	}
}
