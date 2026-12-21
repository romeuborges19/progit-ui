<script lang="ts">
	import logo from '#lib/assets/favicon.svg';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	let {
		username,
		loading,
		authenticate,
	}: { loading: boolean; username?: string; authenticate: () => void } = $props();
</script>

<header>
	<nav aria-label="Main">
		<a href="/" class="brand"><img src={logo} alt="" />Progit</a>
		{#if !loading}<span class="profile">
				<span class="avatar"><Icon name="user" size={17} /></span><span class="name">
					{username ?? 'Guest'}
				</span>
			</span>
			<Button onclick={authenticate}>
				{username ? 'Sign out' : 'Sign in'}<Icon name="login" size={17} />
			</Button>{/if}
	</nav>
</header>

<style>
	header {
		border-bottom: 1px solid var(--line);
		background: white;
	}
	nav,
	.brand,
	.profile,
	.avatar {
		display: flex;
		align-items: center;
	}
	nav {
		width: var(--width);
		margin: auto;
		min-height: 80px;
		gap: 24px;
	}
	.brand {
		font-size: 26px;
		font-weight: 800;
		gap: 9px;
		letter-spacing: -0.065em;
		margin-right: auto;
	}
	img {
		width: 37px;
	}
	.profile {
		gap: 9px;
		color: var(--muted);
		font-size: 14px;
		font-weight: 680;
		min-width: 0;
	}
	.name {
		max-width: 34vw;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.avatar {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: var(--shade);
		justify-content: center;
		flex-shrink: 0;
	}
	@media (max-width: 560px) {
		nav {
			gap: 10px;
			min-height: 68px;
		}
		.brand {
			font-size: 22px;
			gap: 5px;
		}
		img {
			width: 30px;
		}
		.name {
			max-width: 18vw;
		}
		.avatar {
			display: none;
		}
	}
</style>
