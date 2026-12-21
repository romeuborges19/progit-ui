<script lang="ts">
	let { variant }: { variant: number } = $props();
	const uid = $props.id();
	const palette = [
		['#ffad61', '#ff642e', '#e73c14', '#ffdfad'],
		['#d2c2ff', '#a390ff', '#7454da', '#efe7ff'],
		['#8be6d4', '#48c7b3', '#18a291', '#d4fff2'],
	];
	let colors = $derived(palette[variant]);
	const fill = (name: string) => 'url(#' + uid + name + ')';
</script>

<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
	<defs>
		<linearGradient id={uid + 'bg'} x2="1" y2="1">
			<stop stop-color={colors[0]} /><stop offset=".59" stop-color={colors[1]} /><stop
				offset="1"
				stop-color={colors[2]}
			/>
		</linearGradient>
		<linearGradient id={uid + 'rubber'} x2=".18" y2="1">
			<stop stop-color="#575960" /><stop offset=".25" stop-color="#272830" /><stop
				offset=".65"
				stop-color="#191922"
			/><stop offset="1" stop-color="#090a11" />
		</linearGradient>
		<linearGradient id={uid + 'steel'} x2="0" y2="1">
			<stop stop-color="#767884" /><stop offset=".3" stop-color="#e6e5ef" /><stop
				offset=".5"
				stop-color="#888b99"
			/><stop offset=".8" stop-color="#525361" /><stop offset="1" stop-color="#252536" />
		</linearGradient>
		<pattern id={uid + 'dots'} width="5" height="5" patternUnits="userSpaceOnUse">
			<circle cx="2" cy="2" r=".8" fill="white" opacity=".26" />
		</pattern>
	</defs>
	<rect width="400" height="200" fill={fill('bg')} />
	{#if variant === 0}
		<path d="M0 0h180L0 126zM0 149 213 0h63L0 193z" fill={colors[3]} opacity=".33" />
		<path
			d="M38 200 324 0h29L67 200zM160 200 400 32v61L247 200zM315 200l85-59v59z"
			fill={colors[2]}
			opacity=".6"
		/>
		<path d="M0 0h180L0 126zM400 200H183l217-152z" fill={fill('dots')} />
		<g class="object" transform="translate(200 100) rotate(-29)">
			<rect x="-107" width="214" y="-10" height="20" rx="4" fill={fill('steel')} />
			{#each Array(25) as _, i}<path
					d="M0 -9v18"
					transform={'translate(' + (i * 3 - 36) + ' 0)'}
					stroke="#1a1a26"
					opacity=".38"
				/>{/each}
			{#each [-1, 1] as side}
				<g transform={'scale(' + side + ' 1)'}>
					{#each [49, 40, 26] as h, i}
						<g transform={'translate(' + (42 + i * 19) + ' 0)'}>
							<rect
								y={-h}
								width={i === 2 ? 13 : 20}
								height={2 * h}
								rx="5"
								fill={fill('rubber')}
								stroke="#17171f"
								stroke-width="1.5"
							/>
							<path
								d={'M4 ' + (6 - h) + 'h' + (i === 2 ? 5 : 11)}
								stroke="#929199"
								stroke-width="2.5"
								stroke-linecap="round"
							/>
							<path
								d={'M4 ' + (12 - h) + 'v' + (h - 6)}
								stroke="#ffffff30"
								stroke-width="2.5"
								stroke-linecap="round"
							/>
						</g>
					{/each}
					<path d="M38 -14V14M97 -9V9" stroke="#242530" stroke-width="5" stroke-linecap="round" />
				</g>
			{/each}
		</g>
	{:else if variant === 1}
		{#each [246, 204, 162, 120, 78] as r, i}
			<circle
				cx="218"
				cy="200"
				{r}
				fill="none"
				stroke={i < 2 ? colors[3] : colors[2]}
				opacity={i < 2 ? 0.34 : 0.45}
				stroke-width="29"
			/>
		{/each}
		<path d="M0 0h190Q52 54 36 200H0ZM400 200H264Q258 99 400 70Z" fill={fill('dots')} />
		<g class="object" transform="translate(199 108) rotate(14)">
			<path d="M-31-16Q-76-80 0-80T31-16" fill="none" stroke={fill('rubber')} stroke-width="21" />
			<path
				d="M-47-58Q-44-85 3-85"
				fill="none"
				stroke="#80818a"
				stroke-width="4"
				stroke-linecap="round"
			/>
			<path d="M-34 58C-85 21-57-38 0-38S85 21 34 58Z" fill={fill('rubber')} />
			<path
				d="M-51 13Q-50-18-17-28"
				fill="none"
				stroke="#888991"
				stroke-width="5"
				stroke-linecap="round"
			/>
			<circle cy="12" r="27" fill="#31313f" stroke="#12121b" stroke-width="3" />
			<g transform="translate(-16 -2) scale(.8)" fill={colors[0]}>
				<path d="M0 31 11 5h8L8 31zm12 0L23 5h8L20 31zm12 0L35 5h5L29 31z" />
			</g>
		</g>
	{:else}
		{#each [0, 1, 2, 3, 4] as i}
			<g transform={'translate(' + (i * 112 - 116) + ' 0)'}>
				<path d="M0 200 112 0h78L78 200z" fill={i % 2 ? colors[2] : colors[3]} opacity=".33" />
				<path d="M0 200 112 0H78z" fill={colors[3]} opacity=".48" />
			</g>
		{/each}
		<path d="M0 200 112 0h78L78 200ZM290 200 400 0v200z" fill={fill('dots')} />
		<g class="object" transform="translate(200 100) rotate(-25) scale(.94 1)">
			<circle cx="9" cy="5" r="76" fill="#14151c" />
			<circle r="76" fill={fill('rubber')} />
			<circle r="68" stroke="#5c6069" stroke-width="3" fill="none" />
			{#each [0, 120, 240] as angle}
				<g transform={'rotate(' + angle + ')'}>
					<path
						d="M-31-37Q0-59 31-37"
						fill="none"
						stroke="#101119"
						stroke-width="22"
						stroke-linecap="round"
					/>
					<path
						d="M-31-36Q0-58 31-36"
						fill="none"
						stroke={colors[1]}
						stroke-width="16"
						stroke-linecap="round"
					/>
					<path
						d="M-6 35h12M-6 41h12M-6 47h12"
						stroke="#484c56"
						stroke-width="2.5"
						stroke-linecap="round"
					/>
				</g>
			{/each}
			<circle r="19" fill={colors[0]} stroke={fill('steel')} stroke-width="8" />
		</g>
	{/if}
</svg>

<style>
	svg {
		width: 100%;
		height: 100%;
		display: block;
	}
	.object {
		filter: drop-shadow(1px 9px 5px #16112040);
	}
</style>
