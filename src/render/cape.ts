// Изумрудный мыс: живописный растровый фон, шесть растровых построек
// с отдельными состояниями «руины/восстановлено», герои и лёгкие анимации
// воды, водопада, облаков и дыма поверх фона.

import { foxCapeMarkup } from './fox';
import { guardianCapeMarkup } from './guardian';
import { sparkCapeMarkup } from './spark';
import islandBackgroundUrl from '../assets/island/background.webp';
import bridgeRestoredUrl from '../assets/island/buildings/bridge-restored.webp';
import bridgeRuinedUrl from '../assets/island/buildings/bridge-ruined.webp';
import pierRestoredUrl from '../assets/island/buildings/pier-restored.webp';
import pierRuinedUrl from '../assets/island/buildings/pier-ruined.webp';
import lighthouseRestoredUrl from '../assets/island/buildings/lighthouse-restored.webp';
import lighthouseRuinedUrl from '../assets/island/buildings/lighthouse-ruined.webp';
import hutRestoredUrl from '../assets/island/buildings/hut-restored.webp';
import hutRuinedUrl from '../assets/island/buildings/hut-ruined.webp';
import gardenRestoredUrl from '../assets/island/buildings/garden-restored.webp';
import gardenRuinedUrl from '../assets/island/buildings/garden-ruined.webp';
import heartRestoredUrl from '../assets/island/buildings/heart-restored.webp';
import heartRuinedUrl from '../assets/island/buildings/heart-ruined.webp';

let instanceSeq = 0;
let menuKey = '';

interface BuildingPlace {
  name: string;
  restored: string;
  ruined: string;
  /** Точка основания постройки в координатах сцены 402×874. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Все шесть построек — растровые спрайты в едином стиле острова. */
const BUILDINGS: BuildingPlace[] = [
  { name: 'Мостик', restored: bridgeRestoredUrl, ruined: bridgeRuinedUrl, x: 244, y: 540, w: 104, h: 69 },
  { name: 'Фонарь у причала', restored: pierRestoredUrl, ruined: pierRuinedUrl, x: 348, y: 555, w: 88, h: 88 },
  { name: 'Маяк', restored: lighthouseRestoredUrl, ruined: lighthouseRuinedUrl, x: 72, y: 505, w: 78, h: 98 },
  { name: 'Хижина хранителя', restored: hutRestoredUrl, ruined: hutRuinedUrl, x: 316, y: 522, w: 90, h: 90 },
  { name: 'Каменный сад', restored: gardenRestoredUrl, ruined: gardenRuinedUrl, x: 342, y: 458, w: 92, h: 92 },
  { name: 'Сердце острова', restored: heartRestoredUrl, ruined: heartRuinedUrl, x: 112, y: 458, w: 86, h: 86 },
];

const PLANT_TUFTS: [number, number, number][] = [
  [48, 532, 0.9],
  [132, 526, 0.8],
  [198, 556, 0.82],
  [286, 556, 0.76],
  [368, 520, 0.7],
  [304, 436, 0.72],
  [156, 406, 0.72],
];

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function num(v: number): string {
  return (Math.round(v * 10) / 10).toString();
}

function defs(p: string): string {
  return `<defs>
    <radialGradient id="${p}-contactShadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#0a1c1d" stop-opacity="0.55"/>
      <stop offset="0.62" stop-color="#0a1c1d" stop-opacity="0.24"/>
      <stop offset="1" stop-color="#0a1c1d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-freshGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fffbe0" stop-opacity="0.95"/>
      <stop offset="0.38" stop-color="#ffe28e" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#ffe08a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-moss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8cc98c" stop-opacity="0.95"/>
      <stop offset="1" stop-color="#2f7a5c" stop-opacity="0.78"/>
    </linearGradient>
    <linearGradient id="${p}-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f2feff" stop-opacity="0.55"/>
      <stop offset="0.65" stop-color="#d8f1f4" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#bde1e8" stop-opacity="0.08"/>
    </linearGradient>
    <radialGradient id="${p}-smoke" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#f3f7f1" stop-opacity="0.55"/>
      <stop offset="0.6" stop-color="#dfe9e4" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#dfe9e4" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${p}-waterClip">
      <path d="M246 396C262 388 292 390 312 404C328 414 332 430 318 444C304 458 286 470 284 486C282 502 298 518 312 532C326 546 318 562 292 568C262 574 228 564 212 544C198 526 208 502 228 484C242 470 250 458 246 442C242 426 236 410 246 396Z"/>
    </clipPath>
    <clipPath id="${p}-fallClip">
      <path d="M264 356C274 350 294 352 302 362C302 382 298 404 288 420C280 430 270 430 262 418C256 402 256 376 264 356Z"/>
    </clipPath>
  </defs>`;
}

function plantLayer(): string {
  let html = '';
  for (const [x, y, s] of PLANT_TUFTS) {
    html += `<path d="M0 0q-1-3.1-2.3-5.5M0 0q.2-3.8-.3-6.2M0 0q1.5-2.8 2.8-4.6" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="rgba(196,226,135,.5)" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  return `<g class="cape-plants" pointer-events="none">${html}</g>`;
}

function ambientAnimations(p: string): string {
  return `<g class="cape-ambient" pointer-events="none">
    <g class="cape-clouds-animated" opacity="0.5">
      <g class="cape-cloud cape-cloud-a" opacity="0.45">
        <ellipse cx="52" cy="248" rx="64" ry="18" fill="url(#${p}-cloud)"/>
        <ellipse cx="78" cy="236" rx="42" ry="17" fill="url(#${p}-cloud)"/>
        <ellipse cx="26" cy="242" rx="30" ry="11" fill="url(#${p}-cloud)"/>
      </g>
      <g class="cape-cloud cape-cloud-d" opacity="0.36">
        <ellipse cx="344" cy="176" rx="58" ry="17" fill="url(#${p}-cloud)"/>
        <ellipse cx="326" cy="166" rx="36" ry="14" fill="url(#${p}-cloud)"/>
      </g>
      <g class="cape-cloud cape-cloud-f" opacity="0.24">
        <ellipse cx="188" cy="700" rx="86" ry="20" fill="url(#${p}-cloud)"/>
        <ellipse cx="230" cy="688" rx="54" ry="18" fill="url(#${p}-cloud)"/>
      </g>
    </g>
    <g class="cape-water-anim" clip-path="url(#${p}-waterClip)">
      <g class="cape-waves cape-waves-a">
        <path d="M236 434q14-5 28 0M268 456q16-5 32 0M240 492q15-5 30 0M260 526q16-5 32 0" fill="none" stroke="rgba(240,255,255,.36)" stroke-width="1.8" stroke-linecap="round"/>
      </g>
      <g class="cape-waves cape-waves-b">
        <path d="M246 416q15-4 30 0M254 472q17-5 34 0M232 516q16-5 32 0M270 548q14-4 28 0" fill="none" stroke="rgba(203,250,244,.3)" stroke-width="1.5" stroke-linecap="round"/>
      </g>
      <g class="cape-glints">
        <path d="M250 442h18M276 468h22M236 506h16M272 536h20" stroke="rgba(255,255,255,.42)" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    </g>
    <g class="cape-waterfall-anim" clip-path="url(#${p}-fallClip)">
      <path class="cape-fall-a" d="M270 354C270 374 272 396 278 418M280 352C280 376 282 398 286 416M290 354C290 374 288 396 282 418" fill="none" stroke="rgba(244,255,255,.55)" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="7 11"/>
      <path class="cape-fall-b" d="M274 356C274 378 276 398 281 418M286 354C286 376 286 396 284 416" fill="none" stroke="rgba(210,250,255,.45)" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="5 13"/>
    </g>
    <g class="cape-mist">
      <ellipse cx="282" cy="418" rx="26" ry="8" fill="rgba(236,255,255,.28)"/>
      <ellipse cx="278" cy="424" rx="16" ry="5" fill="rgba(236,255,255,.22)"/>
    </g>
  </g>`;
}

function hutSmoke(p: string, building: BuildingPlace): string {
  const cx = building.x + 4;
  const top = building.y - building.h * 0.76;
  return `<g class="cape-smoke-puffs" pointer-events="none">
    ${[0, 1, 2].map((i) => `<g class="cape-smoke" style="animation-delay:${-i * 1.15}s" transform="translate(${num(cx + i * 1.5)} ${num(top)})"><ellipse cx="0" cy="${-i * 8}" rx="${4 + i}" ry="${3 + i * 0.7}" fill="url(#${p}-smoke)"/></g>`).join('')}
  </g>`;
}

function mossGrowth(p: string, b: BuildingPlace): string {
  const y = b.y - b.h * 0.12;
  return `<g class="cape-moss-growth" pointer-events="none">
    <path class="cape-moss-vine" d="M${num(b.x - 22)} ${num(y + 3)}q10-7 21-2" fill="none" stroke="url(#${p}-moss)" stroke-width="2.4" stroke-linecap="round"/>
    <path class="cape-moss-leaf" d="M${num(b.x - 2)} ${num(y - 1)}q-4-6-9-4q1 5 9 6ZM${num(b.x - 2)} ${num(y - 1)}q4-6 9-3q-2 6-9 5Z" fill="url(#${p}-moss)"/>
    <path class="cape-moss-leaf" d="M${num(b.x + 20)} ${num(y + 3)}q-4-5-8-3q1 4 8 5Z" fill="url(#${p}-moss)" style="animation-delay:.18s"/>
  </g>`;
}

function buildingsLayer(p: string, restored: number, fresh: number): string {
  let html = '';
  BUILDINGS.forEach((b, i) => {
    const built = i < restored;
    const isFresh = built && i === fresh;
    const cls = isFresh ? 'cape-building is-built is-fresh' : built ? 'cape-building is-built' : 'cape-building is-locked';
    const state = built ? 'restored' : i === restored ? 'next' : 'locked';
    html += `<g class="${cls}" data-building="${i}" data-name="${b.name}" data-state="${state}" role="button" tabindex="0" aria-label="${b.name}: ${built ? 'восстановлено' : i === restored ? 'выбрать для восстановления' : 'закрыто'}">
      <ellipse class="cape-site-shadow" cx="${b.x}" cy="${num(b.y - b.h * 0.05)}" rx="${num(b.w * 0.5)}" ry="${num(Math.max(5, b.h * 0.13))}" fill="url(#${p}-contactShadow)" pointer-events="none" opacity="${built ? 0.8 : 0.5}"/>
      <g class="cape-place" transform="translate(${b.x} ${b.y})">
        <g class="b-ruined"><image href="${b.ruined}" x="${num(-b.w / 2)}" y="${-b.h}" width="${b.w}" height="${b.h}" preserveAspectRatio="xMidYMax meet"/></g>
        <g class="b-restored"><image href="${b.restored}" x="${num(-b.w / 2)}" y="${-b.h}" width="${b.w}" height="${b.h}" preserveAspectRatio="xMidYMax meet"/></g>
        ${isFresh ? mossGrowth(p, b) : ''}
      </g>
    </g>`;
  });
  if (restored > 3) html += hutSmoke(p, BUILDINGS[3]!);
  if (fresh >= 0 && fresh < BUILDINGS.length) {
    const b = BUILDINGS[fresh]!;
    const ax = b.x;
    const ay = b.y - b.h * 0.42;
    let sparks = '';
    let rays = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = 20 + (i % 4) * 9;
      const sx = ax + Math.cos(a) * r;
      const sy = ay + Math.sin(a) * r * 0.72;
      sparks += `<circle class="cape-burst-spark" cx="${num(sx)}" cy="${num(sy)}" r="${num(1.5 + (i % 3) * 0.5)}" fill="${i % 2 ? '#fff5b5' : '#e1fff1'}" style="animation-delay:${num((i % 5) * 0.08)}s"/>`;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r0 = 10 + (i % 3) * 2;
      const r1 = 31 + (i % 3) * 4;
      rays += `<path class="cape-burst-ray" d="M${num(Math.cos(a) * r0)} ${num(Math.sin(a) * r0)}L${num(Math.cos(a) * r1)} ${num(Math.sin(a) * r1)}" stroke="${i % 2 ? '#fff2ad' : '#c6fff0'}" stroke-width="${i % 3 ? 1.4 : 2}" stroke-linecap="round"/>`;
    }
    html += `<g class="cape-fresh-burst" pointer-events="none">
      <circle cx="${ax}" cy="${num(ay)}" r="52" fill="url(#${p}-freshGlow)" class="cape-fresh-glow"/>
      <g class="cape-burst-rays" transform="translate(${ax} ${num(ay)})">${rays}</g>
      <circle cx="${ax}" cy="${num(ay)}" r="13" fill="url(#${p}-freshGlow)" class="cape-flash-core"/>
      <circle cx="${ax}" cy="${num(ay)}" r="4.5" fill="#fffef0" class="cape-flash-center"/>
      <circle cx="${ax}" cy="${num(ay)}" r="26" fill="none" stroke="rgba(255,240,170,0.8)" stroke-width="2.5" class="cape-burst-ring"/>
      <circle cx="${ax}" cy="${num(ay)}" r="17" fill="none" stroke="rgba(219,255,239,0.88)" stroke-width="1.5" class="cape-burst-ring cape-burst-ring-secondary"/>
      ${sparks}
    </g>`;
  }
  return html;
}

function fireflies(): string {
  const pts: [number, number, number, number, number][] = [
    [48, 520, -13, -18, 5.2],
    [124, 486, 16, -9, 6.1],
    [236, 452, -10, -24, 4.6],
    [344, 474, 12, -15, 5.8],
    [190, 584, -15, -13, 6.5],
    [310, 392, 9, -21, 5.1],
    [92, 564, 14, -16, 5.6],
    [286, 562, -12, -20, 4.9],
  ];
  let html = '';
  for (let i = 0; i < pts.length; i++) {
    const [x, y, fx, fy, ft] = pts[i]!;
    html += `<g class="cape-firefly" style="--fx:${fx}px;--fy:${fy}px;animation-duration:${ft}s;animation-delay:${num(-i * 0.9)}s">
      <circle cx="${x}" cy="${y}" r="8" fill="#fff6a4" opacity="0.16"/>
      <circle cx="${x}" cy="${y}" r="2.6" fill="#fffbe0"/>
    </g>`;
  }
  return `<g class="cape-layer cape-fireflies" pointer-events="none">${html}</g>`;
}

function foregroundTwinkles(): string {
  const rand = seeded(48271);
  let motes = '';
  for (let i = 0; i < 8; i++) {
    const x = 26 + rand() * 350;
    const y = 560 + rand() * 190;
    motes += `<circle class="${i % 3 === 0 ? 'cape-twinkle cape-twinkle-late' : 'cape-twinkle'}" cx="${num(x)}" cy="${num(y)}" r="${num(1 + rand() * 1.4)}" fill="${i % 2 ? '#fff6c8' : '#d9fff0'}"/>`;
  }
  return `<g class="cape-layer cape-foreground" pointer-events="none">${motes}</g>`;
}

function sceneMarkup(p: string, restored: number, fresh: number, fox = false, guardian = false, sparkStage = 0): string {
  return `${defs(p)}
    <g class="cape-root">
      <image class="cape-diorama-background" href="${islandBackgroundUrl}" x="0" y="0" width="402" height="874" preserveAspectRatio="xMidYMid slice" pointer-events="none"/>
      ${ambientAnimations(p)}
      <g class="cape-layer cape-isle">
        ${buildingsLayer(p, restored, fresh)}
        ${plantLayer()}
        ${sparkStage > 0 ? sparkCapeMarkup(sparkStage, 210, 498) : ''}
        ${guardian ? guardianCapeMarkup(p, 196, 396, 0.96) : ''}
        ${fox ? foxCapeMarkup(p, 96, 540, 1.12) : ''}
      </g>
      ${fireflies()}
      ${foregroundTwinkles()}
    </g>`;
}

export function paintCape(restored = 0, fresh = -1, fox = false, guardian = false, sparkStage = 1): void {
  const art = document.querySelector<SVGSVGElement>('.menu-art');
  if (!art) return;
  const key = `${restored}:${fresh}:${fox ? 1 : 0}:${guardian ? 1 : 0}:${sparkStage}`;
  if (key === menuKey && art.childNodes.length > 0) return;
  menuKey = key;
  const p = `ck${++instanceSeq}`;
  art.innerHTML = sceneMarkup(p, restored, fresh, fox, guardian, sparkStage);
}

export function paintIslandPreview(host: HTMLElement, restored: number, fresh = -1): void {
  const p = `cp${++instanceSeq}`;
  host.innerHTML = `<svg class="cape-preview" viewBox="0 210 402 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sceneMarkup(p, restored, fresh, false, false, 0)}</svg>`;
}
