<script lang="ts">
	import { session } from '#lib/state/session.svelte.ts';
	import { ApiError } from '#lib/api/http.ts';
	import { usernamePattern, validateRegistration } from '#lib/domain/validation.ts';
	import Modal from '../ui/Modal.svelte';
	import Button from '../ui/Button.svelte';
	import Field from '../ui/Field.svelte';
	let { close, success }: { close: () => void; success: () => Promise<void> } = $props();
	let registering = $state(false),
		username = $state(''),
		password = $state(''),
		firstName = $state(''),
		lastName = $state('');
	async function save() {
		const credentials = { username: username.trim(), password };
		if (registering) {
			const input = { ...credentials, firstName, lastName };
			validateRegistration(input);
			try {
				await session.register(input);
			} catch (e) {
				if (e instanceof ApiError && e.code === 'username_taken')
					throw Error('That username is already taken. Try another one.');
				throw e;
			}
			registering = false;
		}
		await session.signIn(credentials);
		await success();
	}
</script>

<Modal title={registering ? 'Create account' : 'Sign in'} {close} {save}>
	{#if registering}
		<Field label="First name" autocomplete="given-name" maxlength={100} bind:value={firstName} />
		<Field label="Last name" autocomplete="family-name" maxlength={100} bind:value={lastName} />
	{/if}
	<Field
		label="Username"
		autocomplete="username"
		maxlength={30}
		pattern={registering ? usernamePattern.source : undefined}
		bind:value={username}
	/>
	{#if registering}<small>Use 3–30 letters, numbers, periods or underscores.</small>{/if}
	<Field
		label="Password"
		autocomplete={registering ? 'new-password' : 'current-password'}
		type="password"
		maxlength={72}
		bind:value={password}
	/>
	{#if registering}<small>At least 8 characters, up to 72 bytes.</small>{/if}
	{#snippet footer(reset)}
		<Button
			variant="text"
			onclick={() => {
				reset();
				registering = !registering;
				password = '';
			}}
		>
			{registering ? 'Already registered? Sign in' : 'Create account'}
		</Button>
	{/snippet}
</Modal>

<style>
	small {
		color: var(--muted);
		margin-top: -10px;
	}
</style>
