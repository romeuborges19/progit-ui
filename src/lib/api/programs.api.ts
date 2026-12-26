import type { ApiClient } from './http';
import type {
	CopyWeek,
	BlockDetail,
	CreatedWeek,
	CreatedWorkout,
	CreatedBlock,
	ProgramDetail,
	ProgramDto,
	SummaryDto,
	WorkoutCreate,
	WorkoutDetail,
	WorkoutUpdate,
} from './dto';
import type { WeekRef } from '../domain/models';
const blocks = (programId: number) => `/program/${programId}/training-block`;
const weeks = (programId: number, blockId: number) => `${blocks(programId)}/${blockId}/week`;
const week = ({ programId, blockId, weekId }: WeekRef) => `${weeks(programId, blockId)}/${weekId}`;

export class ProgramsApi {
	constructor(private client: ApiClient) {}
	list(signal?: AbortSignal) {
		return this.client.request<SummaryDto[]>('/program', { signal });
	}
	detail(id: number, signal?: AbortSignal) {
		return this.client.request<ProgramDetail>('/program/' + id, { signal });
	}
	create(name: string) {
		return this.client.request<ProgramDto>('/program', { method: 'POST', body: { name } });
	}
	renameProgram(id: number, name: string) {
		return this.client.request<ProgramDto>('/program/' + id, { method: 'PUT', body: { name } });
	}
	deleteProgram(id: number) {
		return this.client.request<void>('/program/' + id, { method: 'DELETE' });
	}
	renameBlock(id: number, blockId: number, name: string) {
		return this.client.request<CreatedBlock>(blocks(id) + '/' + blockId, {
			method: 'PUT',
			body: { name },
		});
	}
	deleteBlock(id: number, blockId: number) {
		return this.client.request<void>(blocks(id) + '/' + blockId, { method: 'DELETE' });
	}
	renameWeek(ref: WeekRef, name: string) {
		return this.client.request<CreatedWeek>(week(ref), { method: 'PUT', body: { name } });
	}
	private order(path: string, ids: number[]) {
		return this.client.request<void>(path + '/order', { method: 'PUT', body: { ids } });
	}
	reorderBlocks(id: number, ids: number[]) {
		return this.order(blocks(id), ids);
	}
	reorderWeeks(id: number, blockId: number, ids: number[]) {
		return this.order(weeks(id, blockId), ids);
	}
	reorderWorkouts(ref: WeekRef, ids: number[]) {
		return this.order(week(ref) + '/workout', ids);
	}
	addBlock(id: number, name: string) {
		return this.client.request<CreatedBlock>(blocks(id), { method: 'POST', body: { name } });
	}
	copyBlock(programId: number, blockId: number, name: string) {
		return this.client.request<BlockDetail>(`${blocks(programId)}/${blockId}/copy`, {
			method: 'POST',
			body: { name },
		});
	}
	addWeek(id: number, blockId: number, name: string) {
		return this.client.request<CreatedWeek>(weeks(id, blockId), { method: 'POST', body: { name } });
	}
	copyWeek(ref: WeekRef, body: CopyWeek) {
		return this.client.request<BlockDetail>(week(ref) + '/copy', { method: 'POST', body });
	}
	deleteWeek(ref: WeekRef) {
		return this.client.request<void>(week(ref), { method: 'DELETE' });
	}
	createWorkout(ref: WeekRef, body: WorkoutCreate) {
		return this.client.request<CreatedWorkout>(week(ref) + '/workout', { method: 'POST', body });
	}
	updateWorkout(id: number, body: WorkoutUpdate) {
		return this.client.request<WorkoutDetail>('/workout/' + id, { method: 'PUT', body });
	}
	deleteWorkout(id: number) {
		return this.client.request<void>('/workout/' + id, { method: 'DELETE' });
	}
}
