<script lang="ts">
	import type { ProgramSummary } from '#lib/domain/models.ts';
	import { count } from '#lib/domain/helpers.ts';
	import Icon from '../ui/Icon.svelte';
	import ProgramCover from './ProgramCover.svelte';
	let { program, list }: { program: ProgramSummary; list: boolean } = $props();
</script>

<a class={{ list }} href={'/programs/' + program.id}>
	<div class="cover"><ProgramCover variant={(3 - (program.id % 3)) % 3} /></div>
	<div class="content">
		<h2>{program.name}</h2>
		<div class="stats">
			<span><i><Icon name="blocks" /></i>{count(program.blockCount, 'block')}</span>
			<span><i><Icon name="calendar" /></i>{count(program.weekCount, 'week')}</span>
			<span><i><Icon name="workout" size={20} /></i>{count(program.workoutCount, 'workout')}</span>
		</div>
	</div>
	<div class="open"><Icon name="diagonal" size={19} /></div>
</a>

<style>
	a {
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-rows: auto 1fr;
		border-radius: var(--radius);
		overflow: hidden;
		background: white;
		box-shadow:
			var(--shadow),
			0 0 0 1px #1421390b;
		transition:
			box-shadow var(--speed),
			transform var(--speed);
	}
	a:hover {
		transform: translateY(-3px);
		box-shadow:
			0 8px 26px #14193818,
			0 0 0 1px #14213914;
	}
	.cover {
		grid-column: 1/-1;
		aspect-ratio: 2;
		overflow: hidden;
	}
	.content {
		padding: 21px 0 23px 22px;
		min-width: 0;
		grid-column: 1/-1;
		grid-row: 2;
	}
	h2 {
		font-size: clamp(19px, 1.65vw, 22px);
		font-weight: 800;
		letter-spacing: -0.045em;
		line-height: 1.35;
		margin: 0 50px 16px 0;
	}
	.open {
		grid-column: 2;
		grid-row: 2;
		align-self: start;
		margin: 25px 21px 0 0;
		color: var(--muted);
	}
	a:hover .open {
		color: var(--orange);
	}
	.stats,
	span {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.stats {
		font-size: 13px;
		font-weight: 650;
		color: var(--muted);
		gap: 6px 18px;
		flex-wrap: wrap;
		padding-right: 12px;
	}
	.list {
		grid-template-columns: 132px 1fr auto;
		grid-template-rows: auto;
		align-items: center;
		padding: 12px 20px 12px 12px;
		border-radius: 14px;
	}
	.list .cover {
		grid-area: auto;
		border-radius: 9px;
	}
	.list .content {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		grid-area: auto;
		padding: 0 20px;
	}
	.list h2,
	.list .open {
		margin: 0;
		grid-area: auto;
		align-self: center;
	}
	.list .stats {
		flex-shrink: 0;
	}
	@media (max-width: 1050px) {
		.stats {
			gap: 6px 12px;
			font-size: 12px;
		}
		.content {
			padding-left: 16px;
		}
	}
	@media (max-width: 820px) {
		.list .content {
			display: grid;
			gap: 6px;
			padding: 0 10px;
		}
		.list {
			grid-template-columns: 86px 1fr auto;
			padding: 10px;
		}
		.list .cover {
			aspect-ratio: 1.3;
		}
	}
	@media (max-width: 550px) {
		.list {
			grid-template-columns: 62px 1fr;
		}
		.list .open,
		.list .stats i {
			display: none;
		}
		.list h2 {
			font-size: 16px;
		}
		.list .stats {
			gap: 4px 8px;
			padding: 0;
			font-size: 11px;
		}
		.list .cover {
			aspect-ratio: 1;
		}
	}
</style>
