import type { StoryArtKind } from '../core/story';

/**
 * Процедурные SVG-иллюстрации сцен первых десяти уровней. Без внешних
 * ассетов: ночное небо, свет Эфира, Искра, древо, дыхание, слияние и
 * облачный лисёнок нарисованы фигурами и градиентами.
 */

function eggArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="se-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d1b3a"/><stop offset="1" stop-color="#123f52"/></linearGradient>` +
    `<radialGradient id="se-glow" cx=".5" cy=".5" r=".5"><stop stop-color="#ffe08a" stop-opacity=".85"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="se-shell" cx=".38" cy=".28" r=".85"><stop stop-color="#f5f7ff"/><stop offset=".55" stop-color="#c7d2fe"/><stop offset="1" stop-color="#6d5bd0"/></radialGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#se-sky)"/>` +
    `<g fill="#fff">` +
    `<circle cx="38" cy="30" r="1.5"/><circle cx="92" cy="18" r="1"/><circle cx="252" cy="26" r="1.6"/>` +
    `<circle cx="286" cy="52" r="1"/><circle cx="214" cy="14" r="1.1"/><circle cx="142" cy="40" r="1"/>` +
    `</g>` +
    `<path d="M0 132Q80 104 160 126T320 120V180H0Z" fill="#0a2735"/>` +
    `<path d="M0 150Q90 132 180 146T320 142V180H0Z" fill="#071c28"/>` +
    `<path d="M76 140l14-30 12 24 16-36 14 34 14-22 12 30Z" fill="#0c3a3f" opacity=".7" class="story-float"/>` +
    `<ellipse cx="160" cy="106" rx="84" ry="58" fill="url(#se-glow)" class="story-glow"/>` +
    `<g stroke="#ffe08a" stroke-width="2.4" stroke-linecap="round" opacity=".85" class="story-rays">` +
    `<path d="M122 54l-12-14M198 54l12-14M108 104H88M212 104h20"/>` +
    `</g>` +
    `<ellipse cx="160" cy="110" rx="40" ry="52" fill="url(#se-shell)" stroke="#1b1547" stroke-width="3.5"/>` +
    `<g fill="none" stroke="#ffe08a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="story-glow">` +
    `<path d="M148 70l9 16-10 12 12 18-8 10"/>` +
    `<path d="M170 88l10-6M170 114l12 8M160 88l-2-8"/>` +
    `</g>` +
    `<ellipse cx="160" cy="114" rx="9" ry="12" fill="#ffe9a8" opacity=".35" class="story-glow"/>` +
    `<g fill="#19c993"><path d="M118 164l10-16 8 16ZM194 166l12-18 8 18Z"/></g>` +
    `<g stroke="#0f6b52" stroke-width="2.5" stroke-linecap="round"><path d="M128 164l4-18M196 166l-4-16M160 164v-12"/></g>` +
    `</svg>`
  );
}

function treeArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0b2238"/><stop offset="1" stop-color="#14495a"/></linearGradient>` +
    `<radialGradient id="st-leaf" cx=".35" cy=".3" r=".8"><stop stop-color="#b8f5d8"/><stop offset=".55" stop-color="#19c993"/><stop offset="1" stop-color="#0c5c53"/></radialGradient>` +
    `<radialGradient id="st-core" cx=".5" cy=".5" r=".5"><stop stop-color="#fff3b0"/><stop offset="1" stop-color="#f0a52b" stop-opacity=".1"/></radialGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#st-sky)"/>` +
    `<g fill="#fff" opacity=".85"><circle cx="44" cy="26" r="1.4"/><circle cx="86" cy="44" r="1"/><circle cx="270" cy="30" r="1.5"/><circle cx="240" cy="18" r="1"/></g>` +
    `<circle cx="268" cy="46" r="17" fill="#fff3c9" opacity=".9"/><circle cx="274" cy="42" r="15" fill="#0b2238"/>` +
    `<path d="M0 150Q96 122 196 140T320 132V180H0Z" fill="#0a2735"/>` +
    `<g class="story-float">` +
    `<path d="M146 150c4-30 2-58-2-82h32c-6 26-6 54-2 82Z" fill="#4a2f26" stroke="#241713" stroke-width="3"/>` +
    `<path d="M148 128l-30-22M170 136l32-24M154 100l-22-20M172 106l24-20" fill="none" stroke="#4a2f26" stroke-width="8" stroke-linecap="round"/>` +
    `<circle cx="160" cy="58" r="46" fill="url(#st-leaf)" opacity=".96"/>` +
    `<circle cx="118" cy="78" r="30" fill="#0f8f74"/>` +
    `<circle cx="204" cy="78" r="32" fill="#14a883"/>` +
    `<circle cx="160" cy="34" r="28" fill="#2bd4a3"/>` +
    `<circle cx="160" cy="62" r="30" fill="url(#st-core)" class="story-glow"/>` +
    `<path d="M160 40l6 14 14 2-11 9 3 15-12-8-12 8 3-15-11-9 14-2Z" fill="#fff3b0"/>` +
    `</g>` +
    `<g fill="#ffe08a"><circle cx="78" cy="112" r="2.4" class="story-glow"/><circle cx="242" cy="102" r="2" class="story-glow"/><circle cx="104" cy="64" r="1.8"/><circle cx="224" cy="52" r="2"/></g>` +
    `</svg>`
  );
}

function breathArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1b1238"/><stop offset="1" stop-color="#3a1b3f"/></linearGradient>` +
    `<linearGradient id="sb-flame" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#ff4d6d"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>` +
    `<radialGradient id="sb-scar" cx=".4" cy=".3" r=".8"><stop stop-color="#b8f5d8"/><stop offset=".5" stop-color="#19c993"/><stop offset="1" stop-color="#0c5c53"/></radialGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#sb-sky)"/>` +
    `<g fill="#fff" opacity=".8"><circle cx="40" cy="28" r="1.3"/><circle cx="276" cy="34" r="1.5"/><circle cx="204" cy="20" r="1"/><circle cx="252" cy="148" r="1"/></g>` +
    `<path d="M0 156Q120 136 220 152T320 146V180H0Z" fill="#241326"/>` +
    `<g class="story-float" transform="translate(58 52)">` +
    `<path d="M34 78Q10 80 4 42Q28 46 38 66Z" fill="url(#sb-scar)" stroke="#1b1547" stroke-width="2.5"/>` +
    `<path d="M12 42Q2 42 0 24L20 30M54 42Q64 42 66 24L46 30" fill="url(#sb-scar)" stroke="#1b1547" stroke-width="2.5"/>` +
    `<rect x="10" y="26" width="48" height="40" rx="19" fill="url(#sb-scar)" stroke="#1b1547" stroke-width="2.5"/>` +
    `<circle cx="26" cy="44" r="4" fill="#21183c"/><circle cx="44" cy="44" r="4" fill="#21183c"/>` +
    `<circle cx="25" cy="43" r="1.2" fill="#fff"/><circle cx="43" cy="43" r="1.2" fill="#fff"/>` +
    `<path d="M28 56q6 5 12 0" fill="none" stroke="#21183c" stroke-width="2.4" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="story-glow">` +
    `<path d="M128 86c26-16 52-6 74-22 20-15 48-8 62 2 12 9 6 22-6 21-16-2-22 12-42 12-14 0-18 12-36 8-22-5-40-4-52-21Z" fill="url(#sb-flame)" opacity=".92"/>` +
    `<path d="M138 88c22-8 42-2 62-14 16-10 36-4 46 4-10 1-18 10-34 10-12 0-14 8-28 6-18-3-32 0-46-6Z" fill="#fff3b0" opacity=".85"/>` +
    `</g>` +
    `<g fill="#ffd166"><circle cx="286" cy="78" r="3" class="story-glow"/><circle cx="300" cy="98" r="2"/><circle cx="262" cy="56" r="2.2"/><circle cx="148" cy="120" r="1.8"/></g>` +
    `</svg>`
  );
}

function fusionArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c1d3f"/><stop offset="1" stop-color="#12303f"/></linearGradient>` +
    `<radialGradient id="sf-fire" cx=".4" cy=".3" r=".8"><stop stop-color="#ffd0d8"/><stop offset=".5" stop-color="#ff4d6d"/><stop offset="1" stop-color="#7a1230"/></radialGradient>` +
    `<radialGradient id="sf-water" cx=".4" cy=".3" r=".8"><stop stop-color="#d6f2ff"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#0b4f78"/></radialGradient>` +
    `<radialGradient id="sf-steam" cx=".5" cy=".5" r=".5"><stop stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#bae6fd" stop-opacity=".1"/></radialGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#sf-sky)"/>` +
    `<g fill="#fff" opacity=".8"><circle cx="34" cy="30" r="1.3"/><circle cx="288" cy="28" r="1.4"/><circle cx="248" cy="52" r="1"/></g>` +
    `<path d="M0 156Q100 138 200 152T320 146V180H0Z" fill="#0a2532"/>` +
    `<g class="story-float">` +
    `<circle cx="68" cy="100" r="34" fill="url(#sf-fire)" stroke="#2a1440" stroke-width="3"/>` +
    `<path d="M68 78c6 10 14 14 10 24-3 8-12 10-18 6-7-4-6-13-1-18 1 4 4 6 6 5-2-6-1-11 3-17Z" fill="#ffe08a"/>` +
    `<circle cx="252" cy="100" r="34" fill="url(#sf-water)" stroke="#2a1440" stroke-width="3"/>` +
    `<path d="M252 76c10 14 18 20 16 28-2 8-10 12-16 12s-14-4-16-12c-2-8 6-14 16-28Z" fill="#e0f4ff" opacity=".9"/>` +
    `</g>` +
    `<g fill="none" stroke="#ffe08a" stroke-width="3" stroke-linecap="round" class="story-glow">` +
    `<path d="M108 92q24 10 46 4M212 92q-24 10-46 4"/>` +
    `<path d="M148 88l8 8-10 6M172 88l-8 8 10 6"/>` +
    `</g>` +
    `<g class="story-float">` +
    `<ellipse cx="160" cy="104" rx="44" ry="32" fill="url(#sf-steam)" class="story-glow"/>` +
    `<path d="M138 108q8-16 22-12t16 16q12-4 20 6-16 10-34 6-18 4-32-4 4-8 8-12Z" fill="#f0fbff" opacity=".82"/>` +
    `<path d="M146 86q-10-12 2-18M160 82q-4-14 8-18M176 86q4-12 14-10" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".65"/>` +
    `</g>` +
    `<g fill="#bae6fd"><circle cx="160" cy="146" r="2.6" class="story-glow"/><circle cx="128" cy="44" r="1.8"/><circle cx="196" cy="40" r="2"/></g>` +
    `</svg>`
  );
}

function foxArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="sx-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#141b4a"/><stop offset="1" stop-color="#27406b"/></linearGradient>` +
    `<linearGradient id="sx-fox" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffd9a0"/><stop offset="1" stop-color="#f08a3c"/></linearGradient>` +
    `<radialGradient id="sx-moon" cx=".4" cy=".35" r=".8"><stop stop-color="#fffbe0"/><stop offset="1" stop-color="#ffe08a"/></radialGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#sx-sky)"/>` +
    `<g fill="#fff" opacity=".85"><circle cx="36" cy="32" r="1.4"/><circle cx="92" cy="20" r="1"/><circle cx="214" cy="26" r="1.3"/><circle cx="266" cy="58" r="1"/><circle cx="150" cy="36" r="1"/></g>` +
    `<circle cx="270" cy="40" r="20" fill="url(#sx-moon)" class="story-glow"/>` +
    `<g class="story-float">` +
    `<path d="M92 130q-14-22 8-34 8-20 34-20t38 20q22 10 10 34Z" fill="#dbe9ff" opacity=".9"/>` +
    `<ellipse cx="108" cy="136" rx="26" ry="18" fill="#dbe9ff"/>` +
    `<ellipse cx="196" cy="136" rx="30" ry="20" fill="#dbe9ff"/>` +
    `<ellipse cx="248" cy="140" rx="22" ry="14" fill="#dbe9ff"/>` +
    `</g>` +
    `<g class="story-float">` +
    `<path d="M166 134q-26 4-36-16 20-14 38 2 8 10-2 14Z" fill="url(#sx-fox)"/>` +
    `<path d="M150 116q-4-14 12-14 12 0 12 12-10-2-24 2Z" fill="#fff3d6"/>` +
    `<ellipse cx="186" cy="132" rx="22" ry="18" fill="url(#sx-fox)"/>` +
    `<path d="M164 112l-10-18 20 8M206 112l10-18-20 8" fill="#f08a3c" stroke="#5a2a14" stroke-width="2" stroke-linejoin="round"/>` +
    `<circle cx="186" cy="108" r="19" fill="url(#sx-fox)"/>` +
    `<path d="M170 104q8-12 20-8-8 4-10 12-4 2-10-4ZM202 104q-8-12-20-8 8 4 10 12 4 2 10-4Z" fill="#fff3d6" opacity=".8"/>` +
    `<g fill="none" stroke="#5a2a14" stroke-width="2.4" stroke-linecap="round"><path d="M176 108q4 5 8 0M190 108q4 5 8 0"/><path d="M183 115q3 2 6 0"/></g>` +
    `<path d="M168 138q16 10 34 0" fill="none" stroke="#5a2a14" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` +
    `</g>` +
    `<g class="story-float" transform="translate(238 108)">` +
    `<path d="M16 30Q-4 32-2 16 2 4 16 10L26 4l6 8 8-2q-2 12-14 14Z" fill="#19c993" stroke="#1b1547" stroke-width="2"/>` +
    `<circle cx="12" cy="18" r="2" fill="#21183c"/><circle cx="24" cy="18" r="2" fill="#21183c"/>` +
    `</g>` +
    `<g fill="#ffe08a"><circle cx="98" cy="98" r="2.4" class="story-glow"/><circle cx="128" cy="78" r="1.6"/><circle cx="226" cy="92" r="1.8"/></g>` +
    `</svg>`
  );
}

function journeyArt(): string {
  return (
    `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="sj-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#111b43"/><stop offset="1" stop-color="#154763"/></linearGradient>` +
    `<radialGradient id="sj-glow" cx=".5" cy=".5" r=".5"><stop stop-color="#fff2ad" stop-opacity=".95"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="sj-island" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#68d5ac"/><stop offset="1" stop-color="#126557"/></linearGradient>` +
    `</defs>` +
    `<rect width="320" height="180" fill="url(#sj-sky)"/>` +
    `<g fill="#fff" opacity=".8"><circle cx="32" cy="30" r="1.4"/><circle cx="90" cy="22" r="1"/><circle cx="140" cy="38" r="1.2"/><circle cx="206" cy="20" r="1.4"/><circle cx="280" cy="36" r="1"/><circle cx="244" cy="66" r="1.1"/></g>` +
    `<path d="M0 132Q80 118 160 134T320 122V180H0Z" fill="#0c3146"/>` +
    `<path d="M49 104Q86 82 121 102L108 116Q83 110 62 124Z" fill="url(#sj-island)" stroke="#163d4d" stroke-width="3"/>` +
    `<path d="M195 68Q229 48 266 70L252 84Q228 78 208 92Z" fill="url(#sj-island)" stroke="#163d4d" stroke-width="3"/>` +
    `<path d="M95 101Q148 48 218 70" fill="none" stroke="#ffe08a" stroke-width="2.5" stroke-dasharray="5 7" class="story-glow"/>` +
    `<circle cx="95" cy="101" r="27" fill="url(#sj-glow)" class="story-glow"/><circle cx="231" cy="70" r="32" fill="url(#sj-glow)" class="story-glow"/>` +
    `<path d="M94 88l4 10 10 2-8 6 2 11-8-6-9 6 3-11-8-6 10-2Z" fill="#fff2ad" class="story-float"/>` +
    `<path d="M230 55l5 12 12 2-9 8 3 12-11-6-10 6 3-12-9-8 12-2Z" fill="#fff2ad" class="story-float"/>` +
    `<g fill="#ffe08a"><circle cx="156" cy="66" r="2.4" class="story-glow"/><circle cx="178" cy="85" r="1.8" class="story-glow"/><circle cx="137" cy="90" r="1.6"/></g>` +
    `</svg>`
  );
}

const ART: Record<StoryArtKind, () => string> = { egg: eggArt, tree: treeArt, breath: breathArt, fusion: fusionArt, fox: foxArt, journey: journeyArt };

export function storyArtSvg(kind: StoryArtKind): string {
  return (ART[kind] ?? eggArt)();
}
