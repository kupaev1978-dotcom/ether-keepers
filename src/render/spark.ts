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

/** Локальная SVG-фигурка Искры: природный силуэт и общая схема для всех экранов. */
export function sparkSvg(stage: number, tint: string): string {
  const p = `sp${++sparkSequence}`;
  const broadWings = stage >= 4;
  const horns = stage >= 2;
  const crest = stage >= 5;
  const halo = stage >= 6;
  const wing = (side: number): string => `
    <g class="wing" transform="translate(60 67) scale(${side} 1)">
      <path d="M5 3 C-3 -17 -17 -41 -48 -48 C-47 -28 -38 -10 -20 1 C-31 -4 -40 -3 -47 1 C-31 14 -12 17 4 10Z"
        fill="url(#${p}-wing)" stroke="#356f67" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M2 6Q-19 -23 -45 -45M-19 -14L-39 -25M-27 -2L-43 -1" fill="none"
        stroke="rgba(235,255,241,.7)" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M-43 -43Q-33 -31 -19 -24" fill="none" stroke="rgba(20,83,79,.38)" stroke-width="1.2"/>
    </g>`;
  const smallWing = (side: number): string => `
    <g class="wing" transform="translate(60 67) scale(${side} .72)">
      <path d="M5 4Q-8 -21 -34 -24Q-32 -5 -12 8Q-24 4 -31 8Q-13 21 4 12Z"
        fill="url(#${p}-wing)" stroke="#356f67" stroke-width="2" stroke-linejoin="round"/>
      <path d="M2 7Q-13 -9 -31 -21M-17 -4L-29 -2" fill="none" stroke="rgba(235,255,241,.7)" stroke-width="1.4" stroke-linecap="round"/>
    </g>`;
  const wings = broadWings ? wing(-1) + wing(1) : smallWing(-1) + smallWing(1);
  const hornMarkup = horns
    ? `<path d="M41 34Q34 25 39 17Q46 23 48 32M74 33Q79 24 75 17Q68 23 67 32" fill="url(#${p}-horn)" stroke="#645a40" stroke-width="1.6" stroke-linejoin="round"/>`
    : `<path d="M42 35Q35 30 37 25Q43 27 47 33M73 34Q79 29 76 25Q70 27 67 33" fill="#b8e9d0" stroke="#56796c" stroke-width="1.4" stroke-linejoin="round"/>`;
  return `<svg class="spark-character" aria-hidden="true" viewBox="0 0 120 116" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="${p}-scale" cx="34%" cy="23%" r="82%"><stop stop-color="#f1fff1"/><stop offset=".35" stop-color="${tint}"/><stop offset="1" stop-color="#176b68"/></radialGradient>
      <linearGradient id="${p}-belly" x1=".18" y1="0" x2=".82" y2="1"><stop stop-color="#fff0c6"/><stop offset=".55" stop-color="#e8c99b"/><stop offset="1" stop-color="#a37c61"/></linearGradient>
      <linearGradient id="${p}-wing" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eaffd9" stop-opacity=".88"/><stop offset=".55" stop-color="${tint}" stop-opacity=".52"/><stop offset="1" stop-color="#277b78" stop-opacity=".78"/></linearGradient>
      <linearGradient id="${p}-horn" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0ba"/><stop offset="1" stop-color="#9a7952"/></linearGradient>
      <radialGradient id="${p}-heart-glow"><stop stop-color="#fff8cf" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc965" stop-opacity=".5"/><stop offset="1" stop-color="#ffc965" stop-opacity="0"/></radialGradient>
      <pattern id="${p}-scales" width="12" height="9" patternUnits="userSpaceOnUse"><path d="M0 1Q3 6 6 6Q9 6 12 1M-6 1Q-3 6 0 6Q3 6 6 1" fill="none" stroke="#efffe9" stroke-opacity=".28" stroke-width=".8"/></pattern>
    </defs>
    ${halo ? '<ellipse cx="60" cy="32" rx="34" ry="7" fill="none" stroke="#fff0a6" stroke-width="3" opacity=".9"/>' : ''}
    <g class="body" stroke="#31554d" stroke-linejoin="round" stroke-linecap="round">
      ${wings}
      <ellipse cx="59" cy="103" rx="27" ry="5" fill="rgba(11,28,37,.28)" stroke="none"/>
      <path d="M48 75Q36 86 29 102Q28 107 33 108Q40 106 47 97L56 87M70 78Q80 88 88 102Q90 107 85 108Q78 106 72 98L65 88" fill="url(#${p}-scale)" stroke-width="2.2"/>
      <path d="M30 101l-4 3M34 103l-2 4M85 102l4 3M81 103l2 4" fill="none" stroke="#e8d9a8" stroke-width="1.6"/>
      <path d="M51 75Q83 83 99 67Q108 59 104 49Q98 59 91 58Q83 57 76 64L63 59Z" fill="url(#${p}-scale)" stroke-width="2.4"/>
      <path d="M100 57Q106 51 105 43Q112 51 108 61Q105 67 98 68Z" fill="#c7efbd" stroke-width="1.3"/>
      <path d="M39 64Q39 49 43 39Q47 30 60 29Q75 29 79 41Q83 51 79 70Q75 87 60 89Q45 87 39 72Z" fill="url(#${p}-scale)" stroke-width="2.6"/>
      <path d="M42 45Q48 55 48 72Q55 83 65 84Q76 79 78 68Q78 48 73 38Q63 34 53 37Z" fill="url(#${p}-scales)" stroke="none"/>
      <path d="M48 63Q58 58 71 63L74 81Q60 89 46 80Z" fill="url(#${p}-belly)" stroke-width="1.5"/>
      <path d="M50 69Q60 72 71 69M49 75Q60 78 72 75" fill="none" stroke="#b08b68" stroke-opacity=".55" stroke-width="1.1"/>
      <g class="head">
      <path d="M43 45Q39 34 45 25L51 31M76 44Q81 33 76 25L70 31" fill="url(#${p}-scale)" stroke-width="2.2"/>
      ${hornMarkup}
      ${crest ? '<path d="M50 29L54 20L60 27L66 19L71 29" fill="#f1d184" stroke="#806a43" stroke-width="1.5" stroke-linejoin="round"/>' : ''}
      <path d="M45 42Q50 34 60 34Q71 34 76 43Q78 54 72 59Q65 64 60 64Q53 64 47 59Q42 53 45 42Z" fill="url(#${p}-scale)" stroke-width="2.2"/>
      <path d="M47 53Q53 55 59 54Q68 56 74 52Q72 63 61 65Q51 64 47 53Z" fill="#b6d3a7" stroke="#587166" stroke-width="1.1"/>
      <g class="eyes">
        <ellipse cx="53" cy="45" rx="4.3" ry="6.1" fill="#fff4d8" stroke="none"/>
        <ellipse cx="68" cy="45" rx="4.3" ry="6.1" fill="#fff4d8" stroke="none"/>
        <g class="pupil"><ellipse cx="53" cy="46" rx="2.2" ry="4.1" fill="#203631" stroke="none"/><ellipse cx="68" cy="46" rx="2.2" ry="4.1" fill="#203631" stroke="none"/><circle cx="52" cy="44" r=".9" fill="#fff" stroke="none"/><circle cx="67" cy="44" r=".9" fill="#fff" stroke="none"/></g>
      </g>
      <path class="brows" d="M48 38Q53 35 57 38M64 38Q69 35 73 38" fill="none" stroke="#31554d" stroke-width="1.7"/>
      <path class="lids" d="M49 47Q53 52 57 47M64 47Q68 52 72 47" fill="none" stroke="#31554d" stroke-width="2"/>
      <path d="M57 55Q60 57 63 55" fill="none" stroke="#715c43" stroke-width="1.4"/>
      <ellipse cx="60" cy="36" rx="20" ry="17" fill="url(#${p}-heart-glow)" opacity=".36" stroke="none"/>
      <g class="heart"><path d="M60 38C55 33 50 39 60 47C70 39 65 33 60 38Z" fill="#ffd47a" stroke="#fff2c0" stroke-width="1"/></g>
      </g>
    </g>
    <g class="stars" fill="#fff1a8"><path d="M17 27l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z"/><path d="M101 30l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8Z"/></g>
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
