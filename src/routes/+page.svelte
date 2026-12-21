<script lang="ts">
	import { onMount, tick } from "svelte";
	import {
		api,
		login,
		logout,
		signedIn,
		readGuestPlans,
		type Named,
		type Program,
		type Block,
		type Week,
		type Workout,
		type Exercise,
	} from "../lib/plan";
	import { fromDetail, fromBlock, fromWorkout, type BlockDetail, type WorkoutDetail, type ProgramDetail } from "../lib/detail";
	import Editor from "../lib/Editor.svelte";
	import Cover from "../lib/Cover.svelte";
	import Icon from "../lib/Icon.svelte";
	import logo from "../lib/assets/favicon.svg";
	import "./style.css";

	let programs = $state<Program[]>([]),
		catalog = $state<Named[]>([]);
	let account = $state(""),
		opening = $state<Program>(),
		ready = $state(false),
		busy = $state(false),
		error = $state("");
	let program = $state<Program>(),
		block = $state<Block>(),
		week = $state<Week>(),
		pending = $state<Workout>();
	let selected = $state<Workout>();
	let destination = $state<number | "new">("new");
	let newBlockName = $state("");
	let editing = $state(false),
		list = $state(false),
		sort = $state("Newest first");
	let sorted = $derived(
		sort === "Name A–Z"
			? [...programs].sort((a, b) => a.name.localeCompare(b.name))
			: sort === "Oldest first"
				? [...programs].reverse()
				: programs,
	);
	let dialog: HTMLDialogElement,
		mode = $state(""),
		title = $state(""),
		username = $state(""),
		password = $state(""),
		first_name = $state(""),
		last_name = $state("");
	let deleting = $derived(mode === "Delete workout" || mode === "Delete week");
	let registering = $derived(mode === "Create account");
	function persist() {
		if (!account) localStorage.setItem("progit.guest", JSON.stringify(programs));
	}
	async function run(action: () => Promise<void>) {
		if (busy) return;
		error = "";
		busy = true;
		try {
			await action();
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
		} finally {
			busy = false;
		}
	}
	async function load() {
		ready = false;
		if (signedIn()) {
			const user = await api<{ username: string }>("/me");
			const remote = await api<Named[]>("/program");
			catalog = await api<Named[]>("/exercise");
			programs = remote.reverse().map((p) => ({
				...p, blocks: [], summaryOnly: true,
			}));
			account = user.username;
		} else {
			programs =
				readGuestPlans(localStorage.getItem("progit.guest"));
			catalog = [
				"Bench press",
				"Squat",
				"Deadlift",
				"Pull-up",
				"Barbell row",
				"Overhead press",
			].map((name, id) => ({ name, id }));
			account = "";
		}
		ready = true;
	}
	onMount(() => {
		void run(load);
	});
	function home() {
		opening = undefined;
		selected = undefined;
		program = undefined;
		block = undefined;
		week = undefined;
		pending = undefined;
		editing = false;
		error = "";
		window.scrollTo(0, 0);
	}
	function open(p: Program) {
		home();
		if (!account) {
			program = p;
			return;
		}
		opening = p;
		void run(async () => {
			const detail = await api<ProgramDetail>("/program/" + p.id);
			const index = programs.indexOf(p);
			programs[index] = fromDetail(detail);
			program = programs[index];
			opening = undefined;
		});
	}
	function start(b?: Block, w?: Week, workout?: Workout) {
		selected = workout;
		firstWorkout = !b;
		block = b;
		week = w;
		editing = true;
		error = "";
		window.scrollTo(0, 0);
	}
	function modal(action: string, b?: Block, w?: Week, workout?: Workout) {
		week = w;
		selected = workout;
		destination = b?.id ?? "new";
		newBlockName = "";
		mode = action;
		block = b;
		error = "";
		title =
			action === "Add block"
				? "Block " + ((program?.blocks.length ?? 0) + 1)
				: "Week " + ((b?.weeks.length ?? 0) + 1);
		dialog.showModal();
	}
	function selectDestination(value: number | "new") {
		const defaultName = (id: number | "new") =>
			"Week " + ((program?.blocks.find((b) => b.id === id)?.weeks.length ?? 0) + 1);
		if (title === defaultName(destination)) title = defaultName(value);
		destination = value;
	}
	function leave() {
		logout();
		home();
		void run(load);
	}
	async function create(
		path: string,
		name: string,
		extra = {},
	): Promise<number> {
		if (!account) return Date.now();
		if (!signedIn())
			throw Error("Session expired. Sign out and sign in again.");
		return (await api<Named>(path, { name, ...extra })).id;
	}
	function blockPath(p: Program) {
		return "/program/" + p.id + "/training-block";
	}
	function weekPath(p: Program, b: Block) {
		return blockPath(p) + "/" + b.id + "/week";
	}
	async function addBlock(p: Program, name: string) {
		const id = await create(blockPath(p), name);
		p.blocks.push({ id, name, weeks: [] });
		block = p.blocks.at(-1);
		persist();
	}
	async function addWeek(p: Program, b: Block, name: string) {
		const id = await create(weekPath(p, b), name);
		b.weeks.push({ id, name, workouts: [] });
		week = b.weeks.at(-1);
		persist();
	}
	async function copyWeek(p: Program, source: Block, original: Week) {
		const name = title.trim();
		const target = p.blocks.find((b) => b.id === destination);
		const blockName = newBlockName.trim();
		if (account) {
			const body = {
				name,
				training_block_id: target && target.id !== source.id ? target.id : undefined,
				new_training_block: destination === "new" ? { name: blockName } : undefined,
			};
			const path = weekPath(p, source) + "/" + original.id + "/copy";
			const result = fromBlock(await api<BlockDetail>(path, body));
			if (target) p.blocks[p.blocks.indexOf(target)] = result;
			else p.blocks.push(result);
			block = p.blocks.find((b) => b.id === result.id);
			week = block?.weeks.find((w) => !target?.weeks.some((old) => old.id === w.id));
		} else {
			if (!target) await addBlock(p, blockName);
			else block = target;
			const copy = $state.snapshot(original);
			block!.weeks.push({ ...copy, name, id: Date.now() });
			week = block!.weeks.at(-1);
			persist();
		}
	}
	async function deleteWeek(p: Program, parent: Block, target: Week) {
		if (account) {
			await api<void>(weekPath(p, parent) + "/" + target.id, undefined, "DELETE");
		}
		parent.weeks = parent.weeks.filter((item) => item.id !== target.id);
		persist();
	}
	async function deleteWorkout(parent: Week, workout: Workout) {
		if (account) await api<void>("/workout/" + workout.id, undefined, "DELETE");
		parent.workouts = parent.workouts.filter((item) => item !== workout);
		persist();
	}
	async function submitModal() {
		if (mode === "Copy week") await copyWeek(program!, block!, week!);
		else if (mode === "Delete week") await deleteWeek(program!, block!, week!);
		else if (mode === "Delete workout") await deleteWorkout(week!, selected!);
		else if (mode === "Add block") await addBlock(program!, title.trim());
		else if (mode === "Add week")
			await addWeek(program!, block!, title.trim());
		else {
			if (registering) {
				await api("/auth/user", {
					username,
					password,
					first_name,
					last_name,
				});
				mode = "Sign in";
			}
			await login(username, password);
			password = "";
			dialog.close();
			home();
			await load();
			return;
		}
		dialog.close();
		if (deleting) return;
		await tick();
		const targetId = week ? "week-" + block?.id + "-" + week.id : "block-" + block?.id;
		document
			.getElementById(targetId)
			?.scrollIntoView({ block: "center" });
	}
	let firstWorkout = $state(false);
	function newProgram() {
		home();
		start();
	}
	function cancel() {
		const returnTo = selected && week && block ? "week-" + block.id + "-" + week.id : undefined;
		editing = false;
		selected = undefined;
		pending = undefined;
		error = "";
		firstWorkout = false;
		if (returnTo) {
			void tick().then(() => document.getElementById(returnTo)?.scrollIntoView({ block: "center" }));
		} else window.scrollTo(0, 0);
	}
	function save(
		programName: string,
		name: string,
		focus: string,
		items: Exercise[],
	) {
		void run(async () => {
			const changed = !selected || JSON.stringify(items) !== JSON.stringify(selected.exercises);
			const ids: number[] = [];
			for (const item of changed ? items : []) {
				const original = selected?.exercises.find((row) => row.id === item.id);
				if (original?.exerciseId && original.name === item.name) {
					ids.push(original.exerciseId);
					continue;
				}
				const label = item.name.trim();
				let move = catalog.find(
					(m) => m.name.toLowerCase() === label.toLowerCase(),
				);
				if (!move) {
					move = {
						name: label,
						id: await create("/exercise", label),
					};
					catalog.push(move);
				}
				ids.push(move.id);
			}
			if (selected && week) {
				const exercises = changed ? items.map(({id, sets, reps, weight, rpe, rir}, i) => ({
					id, exercise_id: ids[i], exercise_order: i + 1, sets, reps, weight, rpe, rir,
				})) : undefined;
				const updated = account
					? fromWorkout(await api<WorkoutDetail>("/workout/" + selected.id,
						{ name, focus, exercises }, "PUT"))
					: { id: selected.id, name, focus, exercises: items.map((item) => ({
						...item, name: item.name.trim(),
					})) };
				week.workouts[week.workouts.indexOf(selected)] = updated;
				persist();
				cancel();
				return;
			}
			if (!program) {
				const id = await create("/program", programName);
				programs.unshift({ id, name: programName, blocks: [] });
				program = programs[0];
				persist();
			}
			if (!block) await addBlock(program, "Block 1");
			if (!week) await addWeek(program, block!, "Week 1");
			if (!pending) {
				const id = await create(
					weekPath(program, block!) + "/" + week!.id + "/workout",
					name,
					{ focus },
				);
				week!.workouts.push({ name, id, focus, exercises: [] });
				pending = week!.workouts.at(-1)!;
				persist();
			}
			// Resume at the first unconfirmed exercise after a failed request.
			for (let i = pending.exercises.length; i < items.length; i++) {
				const { name, sets, reps, weight, rpe, rir } = items[i];
				const targets = { sets, reps, weight, rpe, rir };
				const saved = account
					? await api<{ id: number }>("/workout/" + pending.id + "/exercise", {
							exercise_id: ids[i],
							exercise_order: i + 1,
							...targets,
						})
					: undefined;
				pending.exercises.push({ id: saved?.id, exerciseId: ids[i], name: name.trim(), ...targets });
				persist();
			}
			cancel();
		});
	}
	function setCount(workout: Workout) {
		const total = workout.exercises.reduce((n, e) => n + e.sets, 0);
		return total === 1 ? "1 set" : total + " sets";
	}
	function stats(p: Program) {
		const weeks = p.blocks.flatMap((b) => b.weeks);
		return [
			p.blocks.length,
			weeks.length,
			weeks.flatMap((w) => w.workouts).length,
		];
	}
	const icons = ["blocks", "calendar", "workout"] as const;
</script>

<svelte:head
	><title
		>Progit · {editing
			? selected ? "Edit workout" : "New workout"
			: (program?.name ?? "My programs")}</title
	></svelte:head
>
<header>
	<nav>
		<button class="brand" onclick={home} disabled={busy}
			><img src={logo} alt="" />Progit</button
		>
		<div class="user">
			<span class="avatar"><Icon name="user" /></span>{account || "Guest"}
		</div>
		{#if account}<button disabled={busy} onclick={leave}>Sign out</button>
		{:else}<button
				class="outline"
				disabled={busy}
				onclick={() => modal("Sign in")}>Sign in</button
			>{/if}
	</nav>
</header>
<main class={{ narrow: editing || program }}>
	{#if !ready}
		{#if error}<p role="alert">{error}</p>
			<button onclick={() => run(load)}>Retry</button><button
				onclick={leave}>Use guest workspace</button
			>{:else}Loading programs…{/if}
	{:else if editing}
		<button class="back" disabled={busy} onclick={cancel}
			><Icon name="back" />{program?.name ?? "My programs"}</button
		>
		<h1>{selected ? "Edit workout" : firstWorkout ? "New program" : "New workout"}</h1>
		<p>
			{firstWorkout
				? "Create your first workout in Block 1, Week 1."
				: block?.name + " / " + week?.name}
		</p>
		<Editor
			first={firstWorkout}
			initial={selected}
			{catalog}
			{save}
			{cancel}
			{busy}
			locked={!!pending}
		/>
		{#if error}<p role="alert">
				{error}
				{pending ? "Saved exercises will be kept." : ""}
			</p>{/if}
	{:else if program}
		<button class="back" onclick={home}
			><Icon name="back" />My programs</button
		>
		<div class="row">
			<h1>{program.name}</h1>
			<button class="outline" onclick={() => modal("Add block")}
				><Icon name="plus" />Add block</button
			>
		</div>
		{#each program.blocks as b}
			<section id={"block-" + b.id}>
				<div class="row">
					<h2>{b.name}</h2>
					<button class="outline" onclick={() => modal("Add week", b)}
						><Icon name="plus" />Add week</button
					>
				</div>
				{#each b.weeks as w (w.id)}
					<article id={"week-" + b.id + "-" + w.id}>
						<div class="row week-heading">
							<h3>{w.name}</h3>
							<div class="week-actions">
								<button onclick={() => modal("Copy week", b, w)}>Copy week</button>
								<button class="delete" onclick={() => modal("Delete week", b, w)}>Delete week</button>
							</div>
						</div>
						{#each w.workouts as workout}
							<details>
								<summary
									><Icon
										name="workout"
										size={22}
									/>{workout.name}<small
										>{setCount(workout)}</small
									><Icon name="down" /></summary
								>
								{#if workout.focus}<p>{workout.focus}</p>{/if}
								{#if workout.exercises.length}
									<div class="workout-table">
										<table aria-label={workout.name}>
											<thead>
												<tr>
													<th scope="col">Exercise name</th>
													<th scope="col">Sets</th>
													<th scope="col">Reps</th>
													<th scope="col">Weight (kg)</th>
													<th scope="col">RPE</th>
													<th scope="col">RIR</th>
												</tr>
											</thead>
											<tbody>
												{#each workout.exercises as exercise}
													<tr>
														<th scope="row">{exercise.name}</th>
														<td>{exercise.sets}</td>
														<td>{exercise.reps}</td>
														<td>{exercise.weight ?? "—"}</td>
														<td>{exercise.rpe ?? "—"}</td>
														<td>{exercise.rir ?? "—"}</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
								{:else}
									<p>No exercises planned.</p>
								{/if}
								<div class="workout-actions">
									<button onclick={() => start(b, w, workout)}>Edit workout</button>
									<button class="delete" onclick={() => modal("Delete workout", b, w, workout)}>Delete workout</button>
								</div>
							</details>
						{/each}
						<button
							class="next"
							onclick={() => start(b, w)}><Icon name="plus" />Add workout</button
						>
					</article>
				{/each}
			</section>
		{/each}
	{:else}
		<div class="row hero">
			<h1>My programs</h1>
			<button class="primary" disabled={busy} onclick={newProgram}
				><Icon name="plus" size={21} />New program</button
			>
		</div>
		{#if opening && error}
			<p role="alert">Couldn’t open {opening.name}. {error}</p>
			<button onclick={() => opening && open(opening)}>Retry</button>
		{/if}
		<div class="toolbar">
			<strong
				>{programs.length}
				{programs.length === 1 ? "program" : "programs"}</strong
			>
			<label class="sort"
				><Icon name="sort" size={16} />{sort}<Icon
					name="down"
					size={15}
				/>
				<select aria-label="Sort programs" bind:value={sort}
					><option>Newest first</option><option>Oldest first</option
					><option>Name A–Z</option></select
				></label
			>
			<div class="switch">
				<button
					aria-label="Grid view"
					aria-pressed={!list}
					onclick={() => (list = false)}><Icon name="grid" /></button
				>
				<button
					aria-label="List view"
					aria-pressed={list}
					onclick={() => (list = true)}><Icon name="list" /></button
				>
			</div>
		</div>
		<div class={{ cards: true, list }}>
			{#each sorted as p}
				<button class="card" disabled={busy} onclick={() => open(p)}>
					<Cover variant={(3 - (p.id % 3)) % 3} />
					<div class="body">
						<div class="row">
							<h2>{p.name}</h2>
							<Icon name="arrow" size={20} />
						</div>
						<div class="stats">
							{#if opening === p && busy}Loading program…
							{:else if p.summaryOnly}View program
							{:else}
								{#each stats(p) as count, i}
									<span
										><Icon
											name={icons[i]}
											size={16}
										/>{count}
										{["block", "week", "workout"][
											i
										]}{count === 1 ? "" : "s"}</span
									>
								{/each}
							{/if}
						</div>
					</div>
				</button>
			{:else}<section>
					Use New program to create your first workout.
				</section>{/each}
		</div>
		{#if !account}<p class="note">
				Guest workspace · Includes sample programs and saves changes in
				this browser.
			</p>{/if}
	{/if}
</main>
<dialog
	bind:this={dialog}
	oncancel={(e) => {
		if (busy) e.preventDefault();
	}}
>
	<form
		onsubmit={(e) => {
			e.preventDefault();
			void run(submitModal);
		}}
	>
		<div class="row">
			<h2>{mode}</h2>
			<button
				type="button"
				disabled={busy}
				aria-label="Close"
				onclick={() => dialog.close()}><Icon name="close" /></button
			>
		</div>
		{#if mode === "Delete week"}
			<p>Delete <strong>{week?.name}</strong> from <strong>{block?.name}</strong>?
				This removes all workouts and planned exercises in the week.
				Logged sessions and sets will be kept.</p>
		{:else if mode === "Delete workout"}
			<p>Delete <strong>{selected?.name}</strong> and its planned exercises from {week?.name}? Logged sessions will be kept.</p>
		{:else if mode === "Copy week"}
			<label>Week name<input required pattern=".*\S.*" bind:value={title} /></label>
			<label>Destination block
				<select bind:value={() => destination, selectDestination} disabled={busy}>
					{#each program?.blocks ?? [] as option}
						<option value={option.id}>{option.name}{option === block ? " (current)" : ""}</option>
					{/each}
					<option value="new">New block</option>
				</select>
			</label>
			{#if destination === "new"}
				<label>New block name<input required pattern=".*\S.*" bind:value={newBlockName} /></label>
			{/if}
		{:else if mode.startsWith("Add")}
			<label
				>Name<input
					required
					pattern=".*\S.*"
					bind:value={title}
				/></label
			>
		{:else}
			{#if registering}
				<label
					>First name<input required bind:value={first_name} /></label
				>
				<label>Last name<input required bind:value={last_name} /></label
				>
			{/if}
			<label
				>Username<input
					required
					autocomplete="username"
					bind:value={username}
				/></label
			>
			<label
				>Password<input
					required
					type="password"
					autocomplete={registering
						? "new-password"
						: "current-password"}
					bind:value={password}
				/></label
			>
		{/if}
		{#if error}<p role="alert">{error}</p>{/if}
		{#if deleting}
			<button type="button" disabled={busy} onclick={() => dialog.close()}>Cancel</button>
		{/if}
		<button class={deleting ? "primary danger" : "primary"} disabled={busy}>{mode}</button>
		{#if registering || mode === "Sign in"}<button
				type="button"
				disabled={busy}
				onclick={() => {
					mode = registering ? "Sign in" : "Create account";
					error = "";
				}}>{registering ? "Sign in" : "Create account"}</button
			>{/if}
	</form>
</dialog>
