<script lang="ts">
	import { untrack } from "svelte";
	import type { Exercise, Named, Workout } from "./plan";
	import Icon from "./Icon.svelte";
	let {
		first,
		initial,
		catalog,
		save,
		cancel,
		busy,
		locked,
	}: {
		first: boolean;
		initial?: Workout;
		catalog: Named[];
		save: (
			program: string,
			name: string,
			focus: string,
			items: Exercise[],
		) => void;
		cancel: () => void;
		busy: boolean;
		locked: boolean;
	} = $props();
	const draft = untrack(() => $state.snapshot(initial));
	let program = $state(""),
		name = $state(draft?.name ?? ""),
		focus = $state(draft?.focus ?? "");
	function blank(): Exercise {
		return { name: "", sets: 3, reps: 8 };
	}
	let exercises = $state<Exercise[]>(draft?.exercises ?? [blank()]);
	function move(index: number, offset: number) {
		const [exercise] = exercises.splice(index, 1);
		exercises.splice(index + offset, 0, exercise);
	}
</script>

<form
	onsubmit={(e) => {
		e.preventDefault();
		save(program.trim(), name.trim(), focus.trim(), exercises);
	}}
>
	<fieldset disabled={busy || locked}>
		<section>
			{#if first}<label
					>Program name<input
						required
						pattern=".*\S.*"
						placeholder="e.g. Strength Foundations"
						bind:value={program}
					/></label
				>{/if}
			<div class="fields">
				<label
					>Workout name<input
						required
						pattern=".*\S.*"
						placeholder="e.g. Upper body A"
						bind:value={name}
					/></label
				>
				<label
					>Focus (optional)<input
						placeholder="e.g. Strength"
						bind:value={focus}
					/></label
				>
			</div>
		</section>
		<h2>Exercises</h2>
		<p>Reps, weight, RPE and RIR apply to every set of an exercise.</p>
		<datalist id="moves"
			>{#each catalog as move}<option value={move.name}
				></option>{/each}</datalist
		>
		{#each exercises as item, i}
			<section>
				<div class="row">
					<label for={`exercise-${i}`}>Exercise {i + 1}</label>
					{#if exercises.length > 1}
						<button type="button" class="move" disabled={i === 0}
							aria-label="Move exercise up" onclick={() => move(i, -1)}>↑</button>
						<button type="button" class="move" disabled={i === exercises.length - 1}
							aria-label="Move exercise down" onclick={() => move(i, 1)}>↓</button>
					{/if}
					{#if initial || exercises.length > 1}
						<button
							class="remove-exercise"
							type="button"
							aria-label="Remove exercise"
							onclick={() => exercises.splice(i, 1)}
						>
							<Icon name="close" size={20} />
						</button>
					{/if}
				</div>
				<input
					id={`exercise-${i}`}
					list="moves"
					required
					pattern=".*\S.*"
					placeholder="Select or type an exercise"
					bind:value={item.name}
				/>
				<div class="sets">
					<label>Sets<input type="number" required min="1" max="2147483647" bind:value={item.sets} /></label>
					<label>Reps<input type="number" required min="1" max="2147483647" bind:value={item.reps} /></label>
					<label>Kg<input aria-label="Weight in kg" type="number" min="0" max="9999.99" step=".01" placeholder="–" bind:value={item.weight} /></label>
					<label>RPE<input type="number" min="0" max="10" step=".1" placeholder="–" bind:value={item.rpe} /></label>
					<label>RIR<input type="number" min="0" max="99.9" step=".1" placeholder="–" bind:value={item.rir} /></label>
				</div>
			</section>
		{/each}
		<button
			type="button"
			class="outline"
			onclick={() => exercises.push(blank())}
			><Icon name="plus" />Add exercise</button
		>
	</fieldset>
	<div class="actions">
		<button type="button" disabled={busy} onclick={cancel}>Cancel</button
		><button class="primary" disabled={busy}
			>{busy ? "Saving…" : locked ? "Retry save" : initial ? "Save changes" : "Save workout"}</button
		>
	</div>
</form>
