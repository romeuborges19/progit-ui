import { ApiClient } from '../api/http';
import { AuthApi } from '../api/auth.api';
import type { User } from '../api/dto';
import type { Credentials, Registration } from '../domain/models';
import { message } from '../domain/helpers';
import { ApiPlanRepository } from '../repositories/api-plan-repository';
import { GuestPlanRepository } from '../repositories/guest-plan-repository';
import type { PlanRepository } from '../repositories/plan-repository';

class Session {
	private client = new ApiClient(undefined, undefined, () => {
		this.user = undefined;
		this.repository = this.local;
		this.ready = false;
		this.error = 'Your session expired. Sign in again or continue as a guest.';
	});
	private auth = new AuthApi(this.client);
	private local = new GuestPlanRepository();
	repository = $state.raw<PlanRepository>(this.local);
	user = $state.raw<User>();
	guest = $derived(!this.user);
	storageNotice = $derived(this.guest ? 'Guest programs are saved in this browser only.' : '');
	ready = $state(false);
	error = $state('');
	get canRetry() {
		return this.client.authenticated;
	}
	async bootstrap() {
		this.error = '';
		try {
			if (this.client.authenticated) await this.open();
			this.ready = true;
		} catch (error) {
			if (!this.error) this.error = message(error);
		}
	}
	private async open() {
		this.user = await this.auth.me();
		this.repository = new ApiPlanRepository(this.client);
	}
	register(input: Registration) {
		return this.auth.register(input);
	}
	async signIn(input: Credentials) {
		await this.auth.login(input);
		try {
			await this.open();
		} catch (error) {
			this.client.setTokens();
			throw error;
		}
		this.error = '';
		this.ready = true;
	}
	signOut() {
		this.client.setTokens();
		this.user = undefined;
		this.repository = this.local;
		this.error = '';
		this.ready = true;
	}
}
export const session = new Session();
