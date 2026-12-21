<script lang="ts">
	import type { Workout } from '#lib/domain/models.ts';
	let { workout }: { workout: Workout } = $props();
	const columns = [
		['sets', 'Sets'],
		['reps', 'Reps'],
		['weight', 'Weight (kg)'],
		['rpe', 'RPE'],
		['rir', 'RIR'],
	] as const;
</script>

<table aria-label={workout.name}>
	<thead>
		<tr>
			<th scope="col">Exercise</th>{#each columns as [, label]}<th scope="col">{label}</th>{/each}
		</tr>
	</thead>
	<tbody>
		{#each workout.exercises as row}
			<tr>
				<th scope="row">{row.name}</th>
				{#each columns as [key, label]}
					<td>
						<span aria-hidden="true">{key === 'weight' ? 'Kg' : label}</span>{row[key] ?? '—'}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table {
		border-collapse: separate;
		border-spacing: 0;
		width: 100%;
		table-layout: fixed;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		border: 1px solid var(--line);
		border-radius: 12px;
		overflow: hidden;
	}
	th,
	td {
		text-align: center;
		padding: 10px 6px;
	}
	th:first-child {
		width: 32%;
		text-align: left;
		padding-left: 14px;
	}
	th:nth-child(4) {
		width: 20%;
	}
	thead {
		color: var(--muted);
		background: var(--shade);
		font-size: 12px;
	}
	tbody :is(td, th) {
		border-top: 1px solid var(--line);
	}
	span {
		display: none;
	}
	@media (max-width: 600px) {
		thead {
			position: absolute;
			clip-path: inset(50%);
			width: 1px;
			height: 1px;
			overflow: hidden;
		}
		tr {
			display: grid;
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
		tbody tr + tr {
			border-top: 1px solid var(--line);
		}
		tbody :is(td, th) {
			border: 0;
		}
		th:first-child {
			grid-column: 1/-1;
			width: auto;
			background: var(--shade);
			padding: 8px 12px;
		}
		td {
			padding: 8px 2px;
			font-size: 13px;
		}
		span {
			display: block;
			font-size: 11px;
			color: var(--muted);
			font-weight: 700;
		}
	}
</style>
