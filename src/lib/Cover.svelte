<script lang="ts">
  let { variant }: { variant: number } = $props();
  const colors = [
    ['#ff8951', '#ffb27e', '#f76327', '#df4819'],
    ['#aba2fa', '#cdc6ff', '#9285ee', '#7566d7'],
    ['#77cdb8', '#aff0db', '#4fbaa3', '#269e8b'],
  ];
  let palette = $derived(colors[variant]);
</script>

<svg class="cover" aria-hidden="true" viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice">
  <rect width="360" height="160" fill={palette[0]}/>
  {#if variant===0}
    <path d="M0 0h235L0 156z" fill={palette[1]}/>
    <path d="M0 116 170 0h44L0 145zM56 160 297 0h63v160" fill={palette[2]}/>
    <path d="M170 160 360 33v44l-125 83zm96 0 94-63v63z" fill={palette[3]}/>
    <g transform="translate(180 80) rotate(-31)" fill="#242224">
      <rect x="-84" y="-8" width="168" height="16" rx="4"/>
      <path d="M-33-5h66v4h-66" fill="#77716c"/>
      {#each [-1,1] as side}
        <g transform={'scale('+side+' 1)'}>
          {#each [43,28,17] as h,i}
            <rect x={35+i*16} y={-h} width={i===2?9:14} height={2*h} rx="4"/>
            <path d={'M'+(38+i*16)+' '+(5-h)+'v'+(h-3)} stroke="#585150" stroke-width="2.5" stroke-linecap="round"/>
          {/each}
        </g>
      {/each}
    </g>
  {:else if variant===1}
    {#each [232,198,164,130,96,62] as r,i}
      <circle cx="207" cy="182" {r} fill="none" stroke={palette[[1,1,2,2,3,3][i]]} stroke-width="24"/>
    {/each}
    <g transform="translate(180 84) rotate(15)" fill="#232132">
      <path d="M-25-12Q-53-62 0-62T25-12" fill="none" stroke="#232132" stroke-width="16"/>
      <path d="M-29 46C-63 23-53-28 0-28S63 23 29 46Z"/>
      <path d="M-40 13Q-39-9-15-16M-32-49Q-28-65 1-65" fill="none" stroke="#575368" stroke-width="5" stroke-linecap="round"/>
      <circle r="20" cy="10" fill="#383548"/>
      <path d="M-10 10h20M-5 3v14M5 3v14" stroke="#afa5fd" stroke-width="3"/>
    </g>
  {:else}
    {#each [0,1,2,3] as i}
      <path transform={'translate('+(i*100-105)+' 0)'} d="M0 160 100 0h100L100 160" fill={palette[i]}/>
      <path transform={'translate('+(i*100-105)+' 0)'} d="M0 160 100 0h100z" fill="white" opacity=".15"/>
    {/each}
    <g transform="translate(180 80) rotate(-20)">
      <circle r="61" fill="#202b2b"/>
      <circle r="54" fill="none" stroke="#475653" stroke-width="3"/>
      {#each [0,120,240] as angle}
        <path transform={'rotate('+angle+')'} d="M-25-31Q0-51 25-31" fill="none" stroke="#76cfb9" stroke-width="13" stroke-linecap="round"/>
      {/each}
      <circle r="14" fill="#8de1cb" stroke="#506864" stroke-width="6"/>
    </g>
  {/if}
</svg>
