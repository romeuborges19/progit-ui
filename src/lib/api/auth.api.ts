import type { ApiClient } from './http';
import type { Tokens, User, UserCreate } from './dto';
import type { Credentials, Registration } from '../domain/models';

export class AuthApi {
	constructor(private client: ApiClient) {}
	register({ username, password, firstName, lastName }: Registration) {
		const body: UserCreate = {
			username,
			password,
			first_name: firstName.trim(),
			last_name: lastName.trim(),
		};
		return this.client.request<User>('/auth/user', { method: 'POST', body, public: true });
	}
	async login({ username, password }: Credentials) {
		const tokens = await this.client.request<Tokens>('/auth/login', {
			method: 'POST',
			body: { username, password },
			public: true,
		});
		this.client.setTokens(tokens);
	}
	me(signal?: AbortSignal) {
		return this.client.request<User>('/me', { signal });
	}
}
