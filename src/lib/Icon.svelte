<script lang="ts">
  const paths = {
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

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={paths[name]}/></svg>
