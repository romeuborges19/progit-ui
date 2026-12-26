<script lang="ts">
	const paths = {
		grip: 'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
		left: 'm15 6-6 6 6 6',
		right: 'm9 6 6 6-6 6',
		check: 'm5 12 4 4L19 6',
		info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4',
		up: 'm6 15 6-6 6 6',
		diagonal: 'M5 19 19 5M6 5h13v13',
		edit: 'm15 5 4 4M4 20l5-1L21 7l-4-4L5 15z',
		copy: 'M8 8h12v13H8zM4 16V3h12',
		trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-7 4v7m3-7v7',
		login: 'M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5',
		plus: 'M12 5v14M5 12h14',
		back: 'M20 12H4m7-7-7 7 7 7',
		arrow: 'M4 12h16m-7-7 7 7-7 7',
		grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
		list: 'M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1',
		blocks: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
		calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
		workout: 'M7 7v10m10-10v10M4 9v6m16-6v6M7 12h10M2 12h2m16 0h2',
		user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
		close: 'M6 6l12 12M6 18 18 6',
		sort: 'M7 20V4L3 8m14-4v16l4-4',
		down: 'm6 9 6 6 6-6',
	};
	let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg
	aria-hidden="true"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<path d={paths[name]} />
</svg>

<style>
	svg {
		flex: none;
		vertical-align: middle;
	}
</style>
