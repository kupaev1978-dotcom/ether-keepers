import sparkSpriteUrl from '../assets/characters/spark.webp';

const SKIN_TINTS: Record<string, string> = {
  emerald: '#21c995',
  azure: '#36a9ed',
  amber: '#f39a42',
  violet: '#a579e8',
  rose: '#e879a7',
  gold: '#dfb848',
};
let sparkSequence = 0;

export function sparkTintForSkin(skin: string): string {
  return SKIN_TINTS[skin] ?? SKIN_TINTS.emerald!;
}

/** Дружелюбная игровая Искра: округлые пропорции и выразительное лицо прежней «живой» версии. */
export function sparkSvg(stage: number, tint: string): string {
  const p = `sp${++sparkSequence}`;
  const wings = stage >= 4
    ? `<g transform="translate(60 67)"><g class="wing">
        <path d="M-15 20Q-45 22-56-27Q-28-23-15 6L-24-4Z" fill="url(#${p}-wing)" stroke="#35466f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-21 9L-45-17L-31 10" fill="none" stroke="#fff1c4" stroke-width="2" stroke-linecap="round"/>
      </g></g><g transform="translate(60 67) scale(-1 1)"><g class="wing">
        <path d="M-15 20Q-45 22-56-27Q-28-23-15 6L-24-4Z" fill="url(#${p}-wing)" stroke="#35466f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-21 9L-45-17L-31 10" fill="none" stroke="#fff1c4" stroke-width="2" stroke-linecap="round"/>
      </g></g>`
    : '';
  return `<svg class="spark-character" aria-hidden="true" viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="${p}-scale" cx="35%" cy="25%" r="80%"><stop stop-color="#edfff9"/><stop offset=".43" stop-color="${tint}"/><stop offset="1" stop-color="#342568"/></radialGradient>
      <linearGradient id="${p}-wing" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6d4"/><stop offset=".58" stop-color="${tint}"/><stop offset="1" stop-color="#6475b5"/></linearGradient>
      <linearGradient id="${p}-belly" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff8d9"/><stop offset="1" stop-color="#f1d69d"/></linearGradient>
    </defs>
    ${stage >= 6 ? `<ellipse cx="60" cy="11" rx="44" ry="8" stroke="#fff6b0" stroke-width="4" fill="none"/>` : ''}
    <g class="body" stroke="#29365f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M64 82Q101 105 108 70Q93 85 69 67Z" fill="url(#${p}-scale)"/>
      <path d="M103 73Q112 64 108 55Q120 63 114 75Q110 82 103 82Z" fill="#f2d889" stroke-width="1.5"/>
      ${wings}
      <ellipse cx="60" cy="80" rx="27" ry="23" fill="url(#${p}-scale)"/>
      <ellipse cx="60" cy="86" rx="15" ry="13" fill="url(#${p}-belly)" stroke="none"/>
      <g class="head">
        <path d="M34 43Q18 46 14 22Q31 23 43 36M86 43Q102 46 106 22Q89 23 77 36" fill="url(#${p}-scale)" stroke-width="2.2"/>
        ${stage >= 2 ? `<path d="M35 32L29 9L48 25M85 32L91 9L72 25" fill="#ffdc83" stroke="#77614a" stroke-width="1.6"/>` : ''}
        <rect x="22" y="20" width="76" height="62" rx="30" fill="url(#${p}-scale)"/>
        ${stage >= 5 ? `<path d="M41 22L37 6L51 14L60 2L69 14L83 6L79 22Z" fill="#ffd359" stroke="#a67b42" stroke-width="1.5"/>` : ''}
        ${stage >= 3 ? `<path d="M60 76L67 83L60 91L53 83Z" fill="#fff4ac" stroke="#a8864b" stroke-width="1.5"/>` : ''}
        <ellipse cx="33" cy="63" rx="7" ry="3.5" fill="#ff8eaa" opacity=".55" stroke="none"/>
        <ellipse cx="87" cy="63" rx="7" ry="3.5" fill="#ff8eaa" opacity=".55" stroke="none"/>
        <g class="eyes">
          <ellipse cx="43" cy="50" rx="11" ry="14" fill="#fffdf3" stroke="none"/>
          <ellipse cx="77" cy="50" rx="11" ry="14" fill="#fffdf3" stroke="none"/>
          <g class="pupil">
            <ellipse cx="44" cy="52" rx="7" ry="10" fill="#21183c" stroke="none"/>
            <ellipse cx="78" cy="52" rx="7" ry="10" fill="#21183c" stroke="none"/>
            <circle cx="41" cy="48" r="3" fill="#fff" stroke="none"/>
            <circle cx="75" cy="48" r="3" fill="#fff" stroke="none"/>
          </g>
        </g>
        <path class="brows" d="M32 36Q41 30 50 36M70 36Q79 30 88 36" fill="none" stroke="#29365f" stroke-width="3.2"/>
        <path class="lids" d="M32 52Q43 63 54 52M66 52Q77 63 88 52" fill="none" stroke="#29365f" stroke-width="4.5"/>
        <ellipse cx="60" cy="68" rx="21" ry="11" fill="#fff2ca" stroke="none"/>
        <path class="smile" d="M50 67Q60 78 70 67" fill="none" stroke="#754d56" stroke-width="2.8"/>
        <path class="heart" d="M99 12C85-4 72 15 99 34C126 15 113-4 99 12Z" fill="#ff538c" stroke="#fff" stroke-width="2"/>
      </g>
      <g class="stars" fill="#ffec82"><path d="M12 3L16 13L25 16L16 20L12 30L8 20L0 16L8 13Z"/><path d="M105 59L109 70L120 74L109 78L105 89L101 78L90 74L101 70Z"/></g>
    </g>
  </svg>`;
}

/** Объёмный спрайт Искры в сцене острова: рост стадии слегка меняет масштаб, нажатие открывает развитие. */
export function sparkCapeMarkup(stage = 1, x = 210, y = 498): string {
  const growthStage = Math.max(1, Math.min(6, Math.floor(stage)));
  const scale = 1 + (growthStage - 1) * 0.035;
  return (
    `<g class="cape-spark cape-hero cape-place" data-hero="spark" role="button" tabindex="0" aria-label="Искра: открыть развитие" data-stage="${growthStage}" transform="translate(${x} ${y}) scale(${scale.toFixed(3)})">` +
    `<rect class="cape-hit" x="-32" y="-64" width="64" height="68" fill="transparent" pointer-events="all"/>` +
    `<ellipse class="cape-sprite-shadow" cx="0" cy="1" rx="24" ry="3.5"/>` +
    `<g class="cape-spark-hover"><g class="cape-spark-frame">` +
    `<image class="cape-character-image" href="${sparkSpriteUrl}" x="-41" y="-73" width="82" height="73" preserveAspectRatio="xMidYMax meet"/>` +
    `</g></g></g>`
  );
}
