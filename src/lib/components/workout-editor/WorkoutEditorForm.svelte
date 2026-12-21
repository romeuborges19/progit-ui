<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import type { Exercise, Workout, Program, Block, Week } from '#lib/domain/models.ts';
	import { message } from '#lib/domain/helpers.ts';
	import { requiredName, validateWorkout } from '#lib/domain/validation.ts';
	import { Catalog } from '#lib/state/catalog.svelte.ts';
	import { session } from '#lib/state/session.svelte.ts';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import InlineAlert from '../ui/InlineAlert.svelte';
	import Field from '../ui/Field.svelte';
	import ExerciseRowEditor from './ExerciseRowEditor.svelte';
	let {
		context,
		initial,
	}: { context?: { program: Program; block: Block; week: Week }; initial?: Workout } = $props();
	const repo = session.repository;
	const catalog = new Catalog();
	const draft = untrack(() => $state.snapshot(initial));
	const blank = (): Exercise => ({ name: '', sets: 3, reps: 8 });
	let programName = $state(''),
		name = $state(draft?.name ?? ''),
		focus = $state(draft?.focus ?? '');
	let rows = $state<Exercise[]>(draft?.exercises ?? [blank()]);
	let busy = $state(false),
		error = $state('');
	let title = $derived(initial ? 'Edit workout' : context ? 'New workout' : 'New program');
	let back = $derived(context ? `/programs/${context.program.id}#week-${context.week.id}` : '/');
	const controller = new AbortController();
	onMount(() => {
		void catalog.load(repo, controller.signal);
		return () => controller.abort();
	});
	function move(i: number, step: number) {
		const [row] = rows.splice(i, 1);
		rows.splice(i + step, 0, row);
	}
	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		error = '';
		busy = true;
		try {
			const workout = validateWorkout({ name, focus, exercises: $state.snapshot(rows) });
			let url = back;
			if (context) {
				const { program, block, week } = context;
				if (initial) await repo.updateWorkout(program.id, initial, workout);
				else
					await repo.createWorkout(
						{ programId: program.id, blockId: block.id, weekId: week.id },
						workout,
					);
			} else {
				const id = await repo.createProgram(requiredName(programName, 'Program name'), workout);
				url = '/programs/' + id;
			}
			if (!controller.signal.aborted) await goto(url);
		} catch (e) {
			error = message(e);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>{title} · Progit</title></svelte:head>
<div class="editor">
	<Button href={back} variant="back">
		<Icon name="back" />{context?.program.name ?? 'My programs'}
	</Button>
	<h1>{title}</h1>
	<p>
		{context
			? context.block.name + ' / ' + context.week.name
			: 'Create your first workout in Block 1, Week 1.'}
	</p>
	<form onsubmit={save}>
		<fieldset disabled={busy}>
			<section>
				{#if !context}<Field
						label="Program name"
						placeholder="e.g. Strength Foundations"
						bind:value={programName}
					/>{/if}
				<div class="fields">
					<Field label="Workout name" placeholder="e.g. Upper body A" bind:value={name} />
					<Field
						label="Focus (optional)"
						placeholder="e.g. Strength"
						required={false}
						bind:value={focus}
					/>
				</div>
			</section>
			<div>
				<h2>Exercises</h2>
				<p>Reps, weight, RPE and RIR apply to every set in a row.</p>
			</div>
			{#if catalog.error}
				<InlineAlert message={catalog.error} />
				<Button onclick={() => catalog.load(repo, controller.signal)}>Retry exercise list</Button>
			{:else if catalog.loading}<p role="status">Loading exercises…</p>{/if}
			<datalist id="moves">
				{#each catalog.items as move (move.id)}<option value={move.name}></option>{/each}
			</datalist>
			{#each rows as row, i (row)}
				<ExerciseRowEditor
					bind:item={rows[i]}
					position={i + 1}
					total={rows.length}
					move={(step) => move(i, step)}
					remove={() => rows.splice(i, 1)}
				/>
			{/each}
			<Button onclick={() => rows.push(blank())}><Icon name="plus" />Add exercise</Button>
		</fieldset>
		<InlineAlert message={error} />
		<footer>
			<Button disabled={busy} onclick={() => goto(back)}>Cancel</Button>
			<Button disabled={busy} variant="primary" submit>
				{busy ? 'Saving…' : initial ? 'Save changes' : context ? 'Save workout' : 'Create program'}
			</Button>
		</footer>
	</form>
</div>

<style>
	.editor {
		max-width: 850px;
		margin: auto;
	}
	h1 {
		font-size: clamp(32px, 4vw, 42px);
		line-height: 1.25;
		letter-spacing: -0.05em;
		font-weight: 800;
		margin: 12px 0 6px;
	}
	p {
		color: var(--muted);
		font-size: 14px;
	}
	fieldset,
	section,
	.fields {
		display: grid;
		gap: 16px;
		min-width: 0;
	}
	fieldset {
		border: none;
		padding: 0;
		margin: 26px 0;
	}
	section {
		background: white;
		border: 1px solid var(--line);
		box-shadow: var(--shadow);
		border-radius: var(--radius);
		padding: 22px;
	}
	.fields {
		grid-template-columns: 1fr 1fr;
	}
	h2 {
		margin-top: 12px;
		letter-spacing: -0.035em;
		font-size: 23px;
	}
	footer {
		display: flex;
		gap: 10px;
		justify-content: flex-end;
		padding-top: 22px;
		border-top: 1px solid var(--line);
	}
	@media (max-width: 600px) {
		section {
			padding: 16px;
		}
		.fields {
			grid-template-columns: 1fr;
		}
	}
</style>
