import type { ApiClient } from './http';
import type { CatalogExercise } from './dto';
import type { Named } from '../domain/models';
export class CatalogApi {
	constructor(private client: ApiClient) {}
	exercises(signal?: AbortSignal) {
		return this.client.request<Named[]>('/exercise', { signal });
	}
	createExercise(name: string, muscle_ids?: number[]) {
		return this.client.request<CatalogExercise>('/exercise', {
			method: 'POST',
			body: { name, muscle_ids },
		});
	}
	muscles(signal?: AbortSignal) {
		return this.client.request<Named[]>('/muscle', { signal });
	}
	createMuscle(name: string) {
		return this.client.request<Named>('/muscle', { method: 'POST', body: { name } });
	}
}
