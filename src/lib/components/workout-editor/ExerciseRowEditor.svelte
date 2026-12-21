<script lang="ts">
	import type { Exercise } from '#lib/domain/models.ts';
	import { limits } from '#lib/domain/validation.ts';
	import Field from '../ui/Field.svelte';
	import Icon from '../ui/Icon.svelte';
	import Button from '../ui/Button.svelte';
	let {
		item = $bindable(),
		position,
		total,
		move,
		remove,
	}: {
		item: Exercise;
		position: number;
		total: number;
		move: (step: number) => void;
		remove: () => void;
	} = $props();
	const targets = [
		['sets', 'Sets'],
		['reps', 'Reps'],
		['weight', 'Kg'],
		['rpe', 'RPE'],
		['rir', 'RIR'],
	] as const;
</script>

<section>
	<header>
		<strong>Exercise {position}</strong>
		<Button
			compact
			variant="text"
			label="Move exercise up"
			disabled={position === 1}
			onclick={() => move(-1)}
		>
			<Icon name="up" />
		</Button>
		<Button
			compact
			variant="text"
			label="Move exercise down"
			disabled={position === total}
			onclick={() => move(1)}
		>
			<Icon name="down" />
		</Button>
		<Button compact variant="delete" label="Remove exercise" onclick={remove}>
			<Icon name="trash" />
		</Button>
	</header>
	<div class="fields">
		<Field
			label="Exercise name"
			placeholder="Select or type an exercise"
			list="moves"
			bind:value={item.name}
		/>
		<div class="targets">
			{#each targets as [key, label]}
				<label>
					{label}
					<input
						type="number"
						{...limits[key]}
						required={key === 'sets' || key === 'reps'}
						aria-label={key === 'weight' ? 'Weight in kg' : label}
						placeholder="–"
						bind:value={item[key]}
					/>
				</label>
			{/each}
		</div>
	</div>
</section>

<style>
	section {
		background: white;
		border: 1px solid var(--line);
		box-shadow: var(--shadow);
		border-radius: var(--radius);
		padding: 14px 22px 22px;
	}
	header {
		display: flex;
		align-items: center;
		margin-bottom: 10px;
	}
	strong {
		margin-right: auto;
		font-weight: 800;
		letter-spacing: -0.025em;
	}
	.fields,
	.targets {
		display: grid;
		gap: 14px;
		grid-template-columns: 2fr 3fr;
	}
	.targets {
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 9px;
	}
	label {
		display: grid;
		gap: 7px;
		font-size: 13px;
		font-weight: 720;
	}
	input {
		border: 1px solid #cfd4dd;
		border-radius: var(--small);
		padding: 11px 6px;
		width: 100%;
		min-width: 0;
		text-align: center;
		font-size: 15px;
		font-weight: 550;
		appearance: textfield;
	}
	input::-webkit-inner-spin-button {
		appearance: none;
	}
	input:focus {
		outline: 2px solid var(--orange);
		outline-offset: 1px;
	}
	@media (max-width: 740px) {
		.fields {
			grid-template-columns: 1fr;
		}
		section {
			padding: 12px 14px 16px;
		}
		.targets {
			gap: 5px;
		}
		input {
			padding-inline: 2px;
		}
	}
</style>
