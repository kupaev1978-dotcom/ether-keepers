// Слоистая SVG-иллюстрация Изумрудного мыса и шести его построек.
// Каждый слой — отдельная группа; вода, облака, листва и светлячки анимированы
// средствами CSS, а состояние построек берётся из сохранения.

import { foxCapeMarkup } from './fox';
import { guardianCapeMarkup } from './guardian';
import { sparkCapeMarkup } from './spark';
import islandBackgroundUrl from '../assets/island-v3/island-background.webp?url';
import bridgeSpriteUrl from '../assets/island-v3/bridge.webp?url';
import lighthouseSpriteUrl from '../assets/island-v3/lighthouse.webp?url';

type Rand = () => number;

let instanceSeq = 0;
let menuKey = '';

/** Опорные точки для свечения восстановленной постройки на новом острове. */
const ANCHORS: [number, number][] = [
  [244, 540],
  [350, 555],
  [68, 502],
  [318, 520],
  [346, 455],
  [108, 454],
];

function seeded(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function num(v: number): string {
  return (Math.round(v * 10) / 10).toString();
}

function spark(p: string, x: number, y: number, s: number, color: string, cls = ''): string {
  const c = cls ? ` class="${cls}"` : '';
  return `<use href="#${p}-spark" transform="translate(${num(x)} ${num(y)}) scale(${num(s)})" color="${color}"${c}/>`;
}

function tuft(p: string, x: number, y: number, s: number, color: string, rot = 0): string {
  return `<use href="#${p}-tuft" transform="translate(${num(x)} ${num(y)}) rotate(${num(rot)}) scale(${num(s)})" color="${color}"/>`;
}

function insideLake(x: number, y: number): boolean {
  return ((x - 284) / 66) ** 2 + ((y - 503) / 20) ** 2 < 0.84;
}

// ------------------------------------------------------------------ defs

function defs(p: string): string {
  return `<defs>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="874" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0b3658"/>
      <stop offset="0.24" stop-color="#0e627e"/>
      <stop offset="0.47" stop-color="#28979b"/>
      <stop offset="0.67" stop-color="#86cfb8"/>
      <stop offset="0.82" stop-color="#d5edc4"/>
      <stop offset="1" stop-color="#f5d59e"/>
    </linearGradient>
    <linearGradient id="${p}-horizon" x1="0" y1="340" x2="0" y2="560" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffe9b8" stop-opacity="0"/>
      <stop offset="0.55" stop-color="#ffe3ae" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#ffdca4" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${p}-sunAura" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff7cf" stop-opacity="0.55"/>
      <stop offset="0.45" stop-color="#ffe199" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#ffd27a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="0.65" stop-color="#def7f6" stop-opacity="0.78"/>
      <stop offset="1" stop-color="#bde7ea" stop-opacity="0.5"/>
    </linearGradient>
    <linearGradient id="${p}-far1" x1="0" y1="320" x2="0" y2="440" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#8fd6d2" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#5fa3b4" stop-opacity="0.16"/>
    </linearGradient>
    <linearGradient id="${p}-far2" x1="0" y1="380" x2="0" y2="560" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#74b9bd" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#3d7d94" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="${p}-farIsle" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7fc8a8"/>
      <stop offset="0.4" stop-color="#4f8f9a"/>
      <stop offset="1" stop-color="#37647f"/>
    </linearGradient>
    <linearGradient id="${p}-haze" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d6f7ee" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#d9f8f1" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#cdeff2" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${p}-cliff" x1="34" y1="455" x2="340" y2="655" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#9b9d8f"/>
      <stop offset="0.2" stop-color="#73786f"/>
      <stop offset="0.46" stop-color="#555b54"/>
      <stop offset="0.76" stop-color="#363f3d"/>
      <stop offset="1" stop-color="#1b292c"/>
    </linearGradient>
    <linearGradient id="${p}-cliffShade" x1="0" y1="510" x2="0" y2="660" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#07142c" stop-opacity="0.05"/>
      <stop offset="0.55" stop-color="#07122b" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#060b1d" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="${p}-cliffRim" x1="30" y1="520" x2="380" y2="600" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#d8eaec" stop-opacity="0.4"/>
      <stop offset="0.5" stop-color="#9fd4dd" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#7ac9c9" stop-opacity="0"/>
    </linearGradient>
    <pattern id="${p}-rockPat" width="44" height="34" patternUnits="userSpaceOnUse">
      <path d="M2 6l19-3l11 11l-14 12l-24-8Z" fill="#ffffff" fill-opacity="0.05"/>
      <path d="M24 20l16-4l6 12l-12 7Z" fill="#04091b" fill-opacity="0.08"/>
      <path d="M-8 26l14-5l4 11l-12 6Z" fill="#04091b" fill-opacity="0.06"/>
      <path d="M8 24l11 4l-8 9" fill="none" stroke="#e2f4f4" stroke-opacity="0.08" stroke-width="1"/>
    </pattern>
    <linearGradient id="${p}-turf" x1="50" y1="354" x2="350" y2="600" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#d8dfa4"/>
      <stop offset="0.2" stop-color="#b1cb8b"/>
      <stop offset="0.43" stop-color="#83ad72"/>
      <stop offset="0.7" stop-color="#54885e"/>
      <stop offset="1" stop-color="#315e4e"/>
    </linearGradient>
    <linearGradient id="${p}-turfShade" x1="0" y1="486" x2="0" y2="606" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0c4c4c" stop-opacity="0"/>
      <stop offset="0.72" stop-color="#0b4b50" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#083b49" stop-opacity="0.44"/>
    </linearGradient>
    <pattern id="${p}-grassPat" width="30" height="22" patternUnits="userSpaceOnUse">
      <path d="M4 18q-1-5-3-8M8 19q1-5 0-9M13 17q2-4 4-6" fill="none" stroke="#e3ffae" stroke-opacity="0.34" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M20 15q-1-4-3-6M25 20q1-6 2-9M16 21q2-4 3-8" fill="none" stroke="#0d5949" stroke-opacity="0.28" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M1 7q2-3 4-4M22 5q2-3 4-4" fill="none" stroke="#f2ffc4" stroke-opacity="0.22" stroke-width="1" stroke-linecap="round"/>
    </pattern>
    <linearGradient id="${p}-trail" x1="120" y1="586" x2="350" y2="552" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#8a7458"/>
      <stop offset="0.5" stop-color="#c2a678"/>
      <stop offset="1" stop-color="#9b8058"/>
    </linearGradient>
    <linearGradient id="${p}-trunk" x1="56" y1="298" x2="88" y2="392" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#a97557"/>
      <stop offset="0.45" stop-color="#724a3d"/>
      <stop offset="1" stop-color="#382a36"/>
    </linearGradient>
    <radialGradient id="${p}-treeA" cx="0.38" cy="0.28" r="0.78">
      <stop offset="0" stop-color="#d7e4ad"/>
      <stop offset="0.34" stop-color="#a1be82"/>
      <stop offset="0.68" stop-color="#5b895f"/>
      <stop offset="1" stop-color="#294f43"/>
    </radialGradient>
    <radialGradient id="${p}-treeB" cx="0.42" cy="0.3" r="0.76">
      <stop offset="0" stop-color="#cbdc9a"/>
      <stop offset="0.38" stop-color="#88aa73"/>
      <stop offset="0.72" stop-color="#4b7958"/>
      <stop offset="1" stop-color="#244b40"/>
    </radialGradient>
    <linearGradient id="${p}-pineA" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5fd08d"/>
      <stop offset="0.55" stop-color="#228c72"/>
      <stop offset="1" stop-color="#0e5a58"/>
    </linearGradient>
    <linearGradient id="${p}-pineB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3fa381"/>
      <stop offset="1" stop-color="#0c4f53"/>
    </linearGradient>
    <linearGradient id="${p}-lake" x1="214" y1="480" x2="350" y2="525" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0b637e"/>
      <stop offset="0.24" stop-color="#12859c"/>
      <stop offset="0.48" stop-color="#22a9b7"/>
      <stop offset="0.7" stop-color="#49cbcd"/>
      <stop offset="0.88" stop-color="#7ee4da"/>
      <stop offset="1" stop-color="#a6f1e6"/>
    </linearGradient>
    <linearGradient id="${p}-stream" x1="332" y1="520" x2="370" y2="546" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#46c8ce"/>
      <stop offset="0.55" stop-color="#61d8d9"/>
      <stop offset="1" stop-color="#94ede1"/>
    </linearGradient>
    <linearGradient id="${p}-fall" x1="342" y1="535" x2="360" y2="640" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#f2ffff" stop-opacity="0.96"/>
      <stop offset="0.22" stop-color="#a8ecf9" stop-opacity="0.88"/>
      <stop offset="0.6" stop-color="#4bb4d8" stop-opacity="0.72"/>
      <stop offset="1" stop-color="#b9ecff" stop-opacity="0.1"/>
    </linearGradient>
    <linearGradient id="${p}-pool" x1="314" y1="530" x2="360" y2="548" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#d6fafa"/>
      <stop offset="0.5" stop-color="#69d9eb"/>
      <stop offset="1" stop-color="#2a8fb8"/>
    </linearGradient>
    <radialGradient id="${p}-mist" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#f2ffff" stop-opacity="0.72"/>
      <stop offset="0.6" stop-color="#e1fbff" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#dcfbff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d4a066"/>
      <stop offset="0.5" stop-color="#ad7c4d"/>
      <stop offset="1" stop-color="#6f4a35"/>
    </linearGradient>
    <linearGradient id="${p}-woodDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7d5a44"/>
      <stop offset="1" stop-color="#3e2b2f"/>
    </linearGradient>
    <linearGradient id="${p}-stone" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="#e5d9bb"/>
      <stop offset="0.55" stop-color="#a79f8d"/>
      <stop offset="1" stop-color="#585d6e"/>
    </linearGradient>
    <linearGradient id="${p}-stoneDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#79808f"/>
      <stop offset="1" stop-color="#3a4159"/>
    </linearGradient>
    <linearGradient id="${p}-tower" x1="320" y1="330" x2="356" y2="390" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff6da"/>
      <stop offset="0.36" stop-color="#ecd7b2"/>
      <stop offset="0.74" stop-color="#c5a986"/>
      <stop offset="1" stop-color="#8f7a6b"/>
    </linearGradient>
    <linearGradient id="${p}-roof" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#d3b06e"/>
      <stop offset="0.48" stop-color="#9d784a"/>
      <stop offset="1" stop-color="#5c4137"/>
    </linearGradient>
    <linearGradient id="${p}-heart" x1="0" y1="-22" x2="0" y2="14" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#e4fff4"/>
      <stop offset="0.35" stop-color="#6eeebd"/>
      <stop offset="0.72" stop-color="#1daa83"/>
      <stop offset="1" stop-color="#0a5c59"/>
    </linearGradient>
    <radialGradient id="${p}-heartGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#9bffdb" stop-opacity="0.8"/>
      <stop offset="0.45" stop-color="#50e7b0" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#3fe0a8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-warmGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff5c0" stop-opacity="0.9"/>
      <stop offset="0.45" stop-color="#ffd979" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#ffca6a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-freshGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fffbe0" stop-opacity="0.95"/>
      <stop offset="0.4" stop-color="#ffe28e" stop-opacity="0.48"/>
      <stop offset="1" stop-color="#ffe08a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff3b8" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#fff3b8" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="${p}-smoke" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#f2f7f4" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#dfece8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${p}-moss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#79c98c" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#226b5d" stop-opacity="0.75"/>
    </linearGradient>
    <radialGradient id="${p}-contactShadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#102722" stop-opacity="0.52"/>
      <stop offset="0.65" stop-color="#102722" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#102722" stop-opacity="0"/>
    </radialGradient>

    <clipPath id="${p}-cliffClip"><path d="M28 462 C32 508 44 550 66 584 C94 622 138 646 200 656 C260 654 312 630 342 592 C366 560 380 510 382 458 Z"/></clipPath>
    <clipPath id="${p}-turfClip"><path d="M18 452 C26 416 52 392 88 380 C120 356 158 344 196 354 C230 342 268 340 302 356 C336 362 368 384 386 418 C396 442 393 474 380 506 C365 542 336 568 300 584 C264 600 222 606 180 604 C138 602 98 590 66 570 C38 550 22 520 18 486 C16 470 16 460 18 452 Z"/></clipPath>
    <clipPath id="${p}-lakeClip"><path d="M214 500 C216 488 232 480 254 478 C272 476 288 482 304 480 C326 478 348 486 354 498 C359 510 346 521 326 526 C300 532 268 531 242 527 C224 524 212 514 214 500 Z"/></clipPath>
    <clipPath id="${p}-streamClip"><path d="M340 516 C350 518 360 524 370 532 L362 548 C352 540 342 534 332 530 Z"/></clipPath>
    <clipPath id="${p}-fallClip"><path d="M342 536 C350 530 368 530 376 538 C376 566 370 596 360 620 C352 636 342 646 332 652 C324 642 318 624 316 600 C315 568 324 546 342 536 Z"/></clipPath>
    <clipPath id="${p}-poolClip"><path d="M314 538 C322 530 348 528 362 534 C370 540 364 548 350 550 C334 552 316 548 312 544 C310 540 311 538 314 538 Z"/></clipPath>

    <g id="${p}-spark"><path d="M0-1C.12-.2.2-.12 1 0 .2.12.12.2 0 1-.12.2-.2.12-1 0-.2-.12-.12-.2 0-1Z" fill="currentColor"/></g>
    <g id="${p}-tuft"><path d="M0 0q-1-3.2-2.4-5.8M0 0q.2-4-.3-6.6M0 0q1.6-3 2.9-4.9" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></g>
    <g id="${p}-flA"><circle cx="0" cy="-1.9" r="1.35" fill="#fff7cf"/><circle cx="1.8" cy="-0.6" r="1.35" fill="#fff7cf"/><circle cx="1.1" cy="1.5" r="1.35" fill="#fff7cf"/><circle cx="-1.1" cy="1.5" r="1.35" fill="#fff7cf"/><circle cx="-1.8" cy="-0.6" r="1.35" fill="#fff7cf"/><circle r="0.95" fill="#ffbd45"/></g>
    <g id="${p}-flB"><circle cx="0" cy="-1.9" r="1.3" fill="#ffe2ef"/><circle cx="1.8" cy="-0.6" r="1.3" fill="#ffe2ef"/><circle cx="1.1" cy="1.5" r="1.3" fill="#ffe2ef"/><circle cx="-1.1" cy="1.5" r="1.3" fill="#ffe2ef"/><circle cx="-1.8" cy="-0.6" r="1.3" fill="#ffe2ef"/><circle r="0.9" fill="#ffd15c"/></g>
    <g id="${p}-flC"><circle cx="0" cy="-1.9" r="1.3" fill="#e0ceff"/><circle cx="1.8" cy="-0.6" r="1.3" fill="#e0ceff"/><circle cx="1.1" cy="1.5" r="1.3" fill="#e0ceff"/><circle cx="-1.1" cy="1.5" r="1.3" fill="#e0ceff"/><circle cx="-1.8" cy="-0.6" r="1.3" fill="#e0ceff"/><circle r="0.9" fill="#ffec9e"/></g>
  </defs>`;
}

// ------------------------------------------------------------------ sky & clouds

function sky(p: string, rand: Rand): string {
  let stars = '';
  for (let i = 0; i < 34; i++) {
    const x = rand() * 402;
    const y = rand() * 262;
    const r = 0.5 + rand() * 0.9;
    const a = 0.22 + rand() * 0.5;
    stars += `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="#f2ffff" opacity="${num(a)}"/>`;
  }
  return `<g class="cape-layer cape-sky">
    <rect x="0" y="0" width="402" height="874" fill="url(#${p}-sky)"/>
    ${stars}
    <circle cx="334" cy="140" r="170" fill="url(#${p}-sunAura)"/>
    <rect x="0" y="330" width="402" height="250" fill="url(#${p}-horizon)"/>
    <path d="M-20 436 L30 376 L68 402 L106 356 L146 396 L182 368 L214 398 L252 350 L292 394 L330 364 L372 402 L424 362 L424 470 L-20 470 Z" fill="url(#${p}-far1)"/>
    <path d="M-20 474 L44 420 L86 448 L130 408 L176 442 L224 414 L274 446 L322 410 L370 438 L424 414 L424 560 L-20 560 Z" fill="url(#${p}-far2)"/>
    <ellipse cx="208" cy="430" rx="250" ry="26" fill="url(#${p}-mist)" opacity="0.55"/>
  </g>`;
}

function farIslet(p: string, x: number, y: number, s: number, opacity: number, delay: string): string {
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
    <g class="cape-float cape-float-slow" style="animation-delay:${delay}">
      <ellipse cx="0" cy="46" rx="46" ry="8" fill="url(#${p}-mist)" opacity="0.7"/>
      <path d="M-42 4 Q-30 -8 -8 -11 Q16 -15 40 -4 Q45 2 36 7 Q8 13 -22 10 Q-36 8 -42 4 Z" fill="#7bccb0"/>
      <path d="M-42 4 Q-30 -8 -8 -11 Q16 -15 40 -4 Q35 0 8 2 Q-15 3 -42 4 Z" fill="#b4efc2" opacity="0.75"/>
      <path d="M-38 7 Q-10 13 36 7 Q29 20 16 30 Q8 38 0 44 Q-8 36 -18 26 Q-30 15 -38 7 Z" fill="url(#${p}-farIsle)"/>
      <path d="M-30 10 Q-8 15 26 11" fill="none" stroke="rgba(216,247,233,0.4)" stroke-width="2" stroke-linecap="round"/>
      <path d="M-14 -8 L-10 -22 L-4 -13 L2 -25 L8 -10 Z" fill="#3f9179"/>
      <path d="M16 -7 L20 -19 L26 -10 L31 -18 L35 -6 Z" fill="#367f6e"/>
      <path d="M8 11 Q11 20 7 28" fill="none" stroke="rgba(222,255,255,0.65)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-6 14 Q-4 22 -7 29" fill="none" stroke="rgba(222,255,255,0.4)" stroke-width="1.6" stroke-linecap="round"/>
    </g>
  </g>`;
}

function farLayer(p: string): string {
  return `<g class="cape-layer cape-far">
    ${farIslet(p, 186, 290, 0.8, 0.92, '0s')}
    ${farIslet(p, 284, 285, 0.52, 0.78, '-3.5s')}
    <g class="cape-birds" fill="none" stroke="#ecfff3" stroke-width="1.6" stroke-linecap="round" opacity="0.72">
      <path d="M152 258q6-5 12 0q6-5 12 0M196 248q5-4 10 0q5-4 10 0M236 260q4-3 8 0q4-3 8 0"/>
    </g>
    <ellipse cx="110" cy="350" rx="150" ry="20" fill="url(#${p}-mist)" opacity="0.35"/>
  </g>`;
}

function cloud(p: string, x: number, y: number, s: number, cls: string, opacity: number): string {
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}">
    <g class="cape-cloud ${cls}">
      <ellipse cx="0" cy="0" rx="62" ry="17" fill="url(#${p}-cloud)"/>
      <ellipse cx="28" cy="-13" rx="40" ry="20" fill="url(#${p}-cloud)"/>
      <ellipse cx="-26" cy="-6" rx="30" ry="13" fill="url(#${p}-cloud)"/>
      <ellipse cx="58" cy="2" rx="26" ry="10" fill="url(#${p}-cloud)"/>
    </g>
  </g>`;
}

function cloudsBack(p: string): string {
  return `<g class="cape-layer cape-clouds-back">
    ${cloud(p, 72, 352, 1.05, 'cape-cloud-a', 0.62)}
    ${cloud(p, 318, 286, 0.95, 'cape-cloud-b', 0.5)}
    ${cloud(p, 206, 326, 0.68, 'cape-cloud-c', 0.4)}
  </g>`;
}

function cloudsFront(p: string): string {
  return `<g class="cape-layer cape-clouds-front">
    ${cloud(p, 22, 678, 1.35, 'cape-cloud-d', 0.5)}
    ${cloud(p, 382, 716, 1.3, 'cape-cloud-e', 0.44)}
    ${cloud(p, 196, 758, 1.6, 'cape-cloud-f', 0.32)}
    ${cloud(p, 326, 640, 0.72, 'cape-cloud-c', 0.3)}
  </g>`;
}

// ------------------------------------------------------------------ satellite & island rock

function satellite(p: string): string {
  return `<g class="cape-layer cape-satellite">
    <g class="cape-place" transform="translate(14 -112) scale(1.15)">
      <g class="cape-float cape-float-slow" style="animation-delay:-2.2s">
        <path d="M-12 426 C-6 417 9 414 25 418 C36 421 43 428 41 437 C38 451 33 462 25 472 C18 482 10 481 3 471 C-3 460 -8 446 -12 426 Z" fill="url(#${p}-cliff)"/>
        <path d="M-10 428 C8 432 24 430 42 428 C40 436 25 434 12 431 C3 430 -5 433 -10 437 Z" fill="#7fc86e" opacity="0.9"/>
        <path d="M-9 426 C0 417 26 414 43 428 C34 424 10 422 -4 431 Z" fill="#d6ef8c"/>
        <path d="M8 440l7-3l5 6l-7 9l-6-5Z" fill="#ffffff" opacity="0.1"/>
        <path d="M26 452l6-4l5 5l-5 8l-7-3Z" fill="#04091b" opacity="0.24"/>
        ${tuft(p, 4, 427, 0.8, '#e0f59c', -8)}
        ${tuft(p, 24, 426, 0.7, '#2c7a5d', 10)}
        ${spark(p, 31, 414, 1.4, '#fff5c0', 'cape-twinkle')}
      </g>
    </g>
  </g>`;
}

function cliffLayer(p: string, rand: Rand): string {
  let facets = '';
  for (let i = 0; i < 32; i++) {
    const x = 14 + rand() * 372;
    const y = 472 + rand() * 174;
    const w = 14 + rand() * 30;
    const h = 8 + rand() * 20;
    const lit = rand() > 0.45;
    const d = `M${num(x)} ${num(y)}l${num(w)} ${num(-3 - rand() * 4)}l${num(2 - w * 0.1)} ${num(h)}l${num(-w * 0.72)} ${num(h * 0.34)}l${num(-w * 0.34)} ${num(-h * 0.16)}Z`;
    const fill = lit ? `rgba(190,212,214,${num(0.08 + rand() * 0.1)})` : `rgba(5,10,28,${num(0.12 + rand() * 0.14)})`;
    facets += `<path d="${d}" fill="${fill}"/>`;
  }
  let cracks = '';
  for (let i = 0; i < 22; i++) {
    const x = 30 + rand() * 346;
    const y = 474 + rand() * 152;
    const d = `M${num(x)} ${num(y)}l${num(rand() * 6 - 3)} ${num(9 + rand() * 16)}l${num(rand() * 5 - 2)} ${num(8 + rand() * 14)}`;
    cracks += `<path d="${d}" fill="none" stroke="${rand() > 0.5 ? '#07112a' : '#c3e2e7'}" stroke-opacity="${num(0.16 + rand() * 0.24)}" stroke-width="${num(0.8 + rand() * 1.2)}" stroke-linecap="round"/>`;
  }
  let vines = '';
  for (let i = 0; i < 34; i++) {
    const t = rand();
    const x = 44 + t * 316;
    const y = 548 + Math.abs(t - 0.5) * 44 - rand() * 10;
    const len = 16 + rand() * 58;
    const bend = rand() * 18 - 9;
    const col = rand() > 0.5 ? `hsl(${num(118 + rand() * 26)} 46% ${num(24 + rand() * 15)}%)` : '#1b4d40';
    vines += `<path d="M${num(x)} ${num(y)}q${num(bend * 0.4)} ${num(len * 0.48)} ${num(bend)} ${num(len)}" fill="none" stroke="${col}" stroke-width="${num(1.6 + rand() * 2.2)}" stroke-linecap="round" opacity="0.86"/>`;
    if (rand() > 0.5) {
      vines += `<ellipse cx="${num(x + bend)}" cy="${num(y + len)}" rx="${num(3 + rand() * 2.6)}" ry="${num(1.5 + rand() * 1.4)}" fill="#75b760" opacity="0.86" transform="rotate(${num(rand() * 60 - 30)} ${num(x + bend)} ${num(y + len)})"/>`;
    }
  }
  return `<g class="cape-cliff">
    <path d="M20 456 C18 456 18 470 22 486 C34 532 58 574 94 602 C134 632 174 648 210 656 C252 654 298 634 330 604 C360 572 380 522 384 472 C386 462 382 454 372 450 C300 436 220 432 140 438 C92 442 48 448 20 456 Z" fill="url(#${p}-cliff)"/>
    <g clip-path="url(#${p}-cliffClip)">
      <rect x="0" y="430" width="402" height="240" fill="url(#${p}-rockPat)"/>
      ${facets}
      ${cracks}
      <path d="M20 462 C110 512 250 528 384 470 L386 502 C250 556 110 540 22 492 Z" fill="rgba(9,19,41,0.3)"/>
      <path d="M150 542 C174 570 190 604 204 644" fill="none" stroke="rgba(207,231,230,0.17)" stroke-width="18" stroke-linecap="round"/>
      <path d="M292 542 C268 572 248 606 228 642" fill="none" stroke="rgba(206,232,232,0.12)" stroke-width="14" stroke-linecap="round"/>
      <rect x="0" y="430" width="402" height="240" fill="url(#${p}-cliffShade)"/>
      <rect x="0" y="430" width="402" height="240" fill="url(#${p}-cliffRim)"/>
      <path d="M31 510 C91 531 143 535 194 530 C256 524 322 511 378 487 L375 500 C318 526 253 544 194 546 C127 548 72 536 37 522 Z" fill="rgba(8,18,38,0.3)"/>
      <path d="M44 524 C98 546 145 551 194 548 C257 544 316 526 367 505" fill="none" stroke="rgba(184,210,212,0.22)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M77 573 Q102 560 132 573 Q151 582 170 573 Q190 564 211 578 Q235 591 255 579 Q282 563 309 574 L298 590 Q272 582 252 597 Q226 610 203 596 Q184 584 164 598 Q137 612 111 595 Q92 584 80 590 Z" fill="rgba(18,65,54,0.72)"/>
      <path d="M86 576 Q104 567 121 579 M169 580 Q185 571 199 582 M255 584 Q275 572 293 581" fill="none" stroke="rgba(159,211,119,0.68)" stroke-width="3.2" stroke-linecap="round"/>
      <g fill="none" stroke-linecap="round" opacity="0.7">
        <path d="M111 594 C108 612 99 622 96 643" stroke="#372b35" stroke-width="4.2"/><path d="M111 594 C108 612 99 622 96 643" stroke="#9c7052" stroke-width="1.2"/>
        <path d="M153 599 C151 613 159 627 156 645" stroke="#302832" stroke-width="3.6"/><path d="M153 599 C151 613 159 627 156 645" stroke="#a67b58" stroke-width="1"/>
        <path d="M246 597 C253 613 246 628 251 648" stroke="#302832" stroke-width="4.6"/><path d="M246 597 C253 613 246 628 251 648" stroke="#94704f" stroke-width="1.2"/>
        <path d="M294 585 C302 602 296 617 305 634" stroke="#302832" stroke-width="3.8"/><path d="M294 585 C302 602 296 617 305 634" stroke="#94704f" stroke-width="1"/>
      </g>
      <g class="cape-sway cape-sway-b">${vines}</g>
    </g>
    <path d="M24 486 C42 538 74 580 118 612" fill="none" stroke="rgba(197,224,228,0.3)" stroke-width="2.8" stroke-linecap="round"/>
  </g>`;
}

function turfLayer(p: string, rand: Rand): string {
  let patches = '';
  for (let i = 0; i < 34; i++) {
    const x = 42 + rand() * 322;
    const y = 372 + rand() * 198;
    const rx = 12 + rand() * 28;
    const ry = 3.5 + rand() * 8;
    const light = rand() > 0.5;
    patches += `<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(rx)}" ry="${num(ry)}" fill="${light ? '#e5ffa0' : '#0b5a4a'}" opacity="${num(light ? 0.12 + rand() * 0.1 : 0.1 + rand() * 0.1)}" transform="rotate(${num(rand() * 14 - 7)} ${num(x)} ${num(y)})"/>`;
  }
  let pebbles = '';
  for (let i = 0; i < 26; i++) {
    const x = 118 + rand() * 224;
    const y = 522 + rand() * 50;
    pebbles += `<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(1.8 + rand() * 3)}" ry="${num(1 + rand() * 1.7)}" fill="#e0c997" opacity="0.4"/>`;
  }
  const paverPoints: [number, number, number][] = [
    [132, 550, -12], [151, 544, -10], [172, 539, -7], [194, 535, -3], [216, 533, 2],
    [239, 533, 6], [262, 535, 8], [285, 538, 11], [307, 542, 13], [329, 546, 16],
  ];
  const pavers = paverPoints.map(([x, y, angle], i) => `<g transform="rotate(${angle} ${x} ${y})">
    <path d="M${x - 5} ${y - 2}l3 -3l7 1l2 4l-4 3l-7 -1Z" fill="rgba(31,50,43,0.3)" transform="translate(1 2)"/>
    <path d="M${x - 5} ${y - 2}l3 -3l7 1l2 4l-4 3l-7 -1Z" fill="${i % 3 === 0 ? '#b9b29b' : '#d2c6a8'}"/>
    <path d="M${x - 2} ${y - 4}l7 1" fill="none" stroke="rgba(255,246,217,0.66)" stroke-width="1" stroke-linecap="round"/>
  </g>`).join('');
  return `<g class="cape-turf">
    <path d="M18 452 C26 416 52 392 88 380 C120 356 158 344 196 354 C230 342 268 340 302 356 C336 362 368 384 386 418 C396 442 393 474 380 506 C365 542 336 568 300 584 C264 600 222 606 180 604 C138 602 98 590 66 570 C38 550 22 520 18 486 C16 470 16 460 18 452 Z" fill="url(#${p}-turf)"/>
    <g clip-path="url(#${p}-turfClip)">
      <rect x="8" y="330" width="390" height="282" fill="url(#${p}-grassPat)" opacity="0.68"/>
      ${patches}
      <path d="M185 356 C245 344 312 366 365 404 C332 372 262 350 185 356 Z" fill="#efffc2" opacity="0.36"/>
      <path d="M124 550 C168 530 216 524 268 530 C306 534 334 540 356 548" fill="none" stroke="url(#${p}-trail)" stroke-width="22" stroke-linecap="round" opacity="0.92"/>
      <path d="M124 550 C168 530 216 524 268 530 C306 534 334 540 356 548" fill="none" stroke="#f0d8a6" stroke-width="13" stroke-linecap="round" opacity="0.52"/>
      ${pavers}
      ${pebbles}
      <rect x="8" y="468" width="390" height="138" fill="url(#${p}-turfShade)"/>
    </g>
    <path d="M19 450 C27 415 53 391 89 379 C121 355 159 343 197 353 C231 341 269 339 303 355 C337 361 369 383 387 417" fill="none" stroke="rgba(236,255,180,0.62)" stroke-width="3.2" stroke-linecap="round"/>
  </g>`;
}

// ------------------------------------------------------------------ plants

function foliageCluster(p: string, cx: number, cy: number, rx: number, ry: number, grad: string, rand: Rand, delay: number): string {
  let blobs = '';
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 0.72;
    const bx = cx + Math.cos(a) * rx * d;
    const by = cy + Math.sin(a) * ry * d;
    const br = Math.min(rx, ry) * (0.34 + rand() * 0.24);
    const bw = br * 1.25;
    blobs += `<path d="M${num(bx - bw * 0.94)} ${num(by)} Q${num(bx - bw * 0.9)} ${num(by - br * 0.78)} ${num(bx - bw * 0.38)} ${num(by - br * 0.92)} Q${num(bx + bw * 0.12)} ${num(by - br * 1.1)} ${num(bx + bw * 0.32)} ${num(by - br * 0.76)} Q${num(bx + bw * 1.02)} ${num(by - br * 0.62)} ${num(bx + bw * 0.94)} ${num(by - br * 0.08)} Q${num(bx + bw * 1.08)} ${num(by + br * 0.54)} ${num(bx + bw * 0.42)} ${num(by + br * 0.77)} Q${num(bx - bw * 0.12)} ${num(by + br * 1.08)} ${num(bx - bw * 0.5)} ${num(by + br * 0.68)} Q${num(bx - bw * 1.02)} ${num(by + br * 0.56)} ${num(bx - bw * 0.94)} ${num(by)} Z" fill="url(#${p}-${grad})"/>`;
  }
  let lights = '';
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 0.72;
    const bx = cx + Math.cos(a) * rx * d - rx * 0.1;
    const by = cy + Math.sin(a) * ry * d - ry * 0.12;
    lights += `<ellipse cx="${num(bx)}" cy="${num(by)}" rx="${num(1.6 + rand() * 2.6)}" ry="${num(0.9 + rand() * 1.4)}" fill="${rand() > 0.5 ? '#d8e8ae' : '#f3f0d0'}" opacity="${num(0.14 + rand() * 0.22)}"/>`;
  }
  for (let i = 0; i < 4; i++) {
    const bx = cx + (rand() * 2 - 1) * rx * 0.6;
    const by = cy + (rand() * 2 - 1) * ry * 0.5;
    lights += `<circle cx="${num(bx)}" cy="${num(by)}" r="${num(1.4 + rand())}" fill="${i % 2 ? '#f3edbd' : '#edcfda'}" opacity="0.68"/>`;
  }
  const crown = `M${num(cx - rx * 0.78)} ${num(cy + ry * 0.12)} Q${num(cx - rx * 1.02)} ${num(cy - ry * 0.34)} ${num(cx - rx * 0.48)} ${num(cy - ry * 0.54)} Q${num(cx - rx * 0.32)} ${num(cy - ry * 1.03)} ${num(cx + rx * 0.05)} ${num(cy - ry * 0.8)} Q${num(cx + rx * 0.62)} ${num(cy - ry * 1.03)} ${num(cx + rx * 0.67)} ${num(cy - ry * 0.49)} Q${num(cx + rx * 1.08)} ${num(cy - ry * 0.29)} ${num(cx + rx * 0.78)} ${num(cy + ry * 0.1)} Q${num(cx + rx * 0.72)} ${num(cy + ry * 0.65)} ${num(cx + rx * 0.25)} ${num(cy + ry * 0.67)} Q${num(cx - rx * 0.12)} ${num(cy + ry * 0.98)} ${num(cx - rx * 0.44)} ${num(cy + ry * 0.61)} Q${num(cx - rx * 0.95)} ${num(cy + ry * 0.68)} ${num(cx - rx * 0.78)} ${num(cy + ry * 0.12)} Z`;
  return `<g class="cape-foliage" style="animation-delay:${num(delay)}s">
    <ellipse cx="${num(cx + 2)}" cy="${num(cy + ry * 0.58)}" rx="${num(rx * 0.76)}" ry="${num(ry * 0.28)}" fill="rgba(8,57,48,0.28)"/>
    <path d="${crown}" fill="url(#${p}-${grad})" opacity="0.94"/>
    ${blobs}
    ${lights}
  </g>`;
}

function treeLayer(p: string, rand: Rand): string {
  return `<g class="cape-tree cape-place" transform="translate(88 430) scale(1.32) translate(-72 -392)">
    <ellipse cx="72" cy="390" rx="35" ry="8" fill="rgba(7,38,40,0.42)"/>
    <path d="M54 390 Q62 379 65 360 Q67 387 58 396 Z" fill="#3f2d39"/>
    <path d="M80 390 Q78 378 76 361 Q88 379 87 393 Z" fill="#3f2d39"/>
    <path d="M62 390 C64 370 64 349 69 330 C72 318 68 307 60 296 C68 300 75 306 78 315 C77 337 78 360 81 387 Z" fill="url(#${p}-trunk)"/>
    <path d="M68 385 C69 359 70 340 73 321" fill="none" stroke="rgba(242,196,128,0.55)" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M68 383 Q58 390 52 394 M77 385 Q87 391 94 393 M70 382 Q67 389 65 395" fill="none" stroke="#49343a" stroke-width="4" stroke-linecap="round"/>
    <path d="M68 383 Q58 390 52 394 M77 385 Q87 391 94 393" fill="none" stroke="rgba(194,145,95,0.55)" stroke-width="1.1" stroke-linecap="round"/>
    <g fill="none" stroke="#4a3238" stroke-linecap="round">
      <path d="M72 334 Q55 316 39 309" stroke-width="5.5"/>
      <path d="M73 327 Q83 304 101 292" stroke-width="5"/>
      <path d="M74 340 Q92 329 112 327" stroke-width="4.6"/>
      <path d="M55 316 Q45 298 46 281" stroke-width="4"/>
      <path d="M97 297 Q108 286 121 281" stroke-width="3.6"/>
    </g>
    <g fill="none" stroke="rgba(206,150,96,0.5)" stroke-width="1.5" stroke-linecap="round">
      <path d="M72 334 Q55 316 39 309M73 327 Q83 304 101 292M55 316 Q45 298 46 281"/>
    </g>
    ${foliageCluster(p, 46, 289, 37, 27, 'treeA', rand, -0.4)}
    ${foliageCluster(p, 103, 294, 34, 25, 'treeB', rand, -2.6)}
    ${foliageCluster(p, 72, 265, 41, 31, 'treeA', rand, -1.4)}
    ${foliageCluster(p, 119, 324, 28, 22, 'treeB', rand, -3.2)}
    ${foliageCluster(p, 35, 323, 27, 21, 'treeA', rand, -2.0)}
    ${foliageCluster(p, 78, 310, 33, 25, 'treeB', rand, -0.9)}
    ${spark(p, 28, 268, 1.5, '#fff6c0', 'cape-twinkle')}
    ${spark(p, 124, 284, 1.2, '#fff6c0', 'cape-twinkle cape-twinkle-late')}
  </g>`;
}

function pine(p: string, x: number, y: number, h: number, variant: number): string {
  let layers = '';
  const n = 6;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    const cy = y - h * 0.2 - t * h * 0.72;
    const spread = h * (0.08 + (1 - t) * 0.3);
    const droop = h * 0.055;
    const fill = (k + variant) % 2 === 0 ? `url(#${p}-pineA)` : `url(#${p}-pineB)`;
    layers += `<path d="M${num(x)} ${num(cy - h * 0.14)} Q${num(x - spread * 0.5)} ${num(cy - h * 0.04)} ${num(x - spread)} ${num(cy + droop)} Q${num(x - spread * 0.4)} ${num(cy + droop * 0.45)} ${num(x)} ${num(cy + droop * 0.7)} Q${num(x + spread * 0.4)} ${num(cy + droop * 0.45)} ${num(x + spread)} ${num(cy + droop)} Q${num(x + spread * 0.5)} ${num(cy - h * 0.04)} ${num(x)} ${num(cy - h * 0.14)} Z" fill="${fill}"/>`;
    layers += `<path d="M${num(x)} ${num(cy)} q${num(-spread * 0.5)} ${num(-h * 0.025)} ${num(-spread * 0.86)} ${num(droop * 0.8)}" fill="none" stroke="rgba(180,242,160,0.26)" stroke-width="0.9" stroke-linecap="round"/>`;
  }
  return `<g class="cape-pine" style="animation-delay:${num(-variant * 1.3)}s">
    <path d="M${num(x)} ${num(y)} v${num(-h * 0.82)}" fill="none" stroke="#453746" stroke-width="${num(Math.max(2, h * 0.045))}" stroke-linecap="round"/>
    ${layers}
  </g>`;
}

function pinesAndBushes(p: string, rand: Rand): string {
  let pines = '';
  const pinesDef: [number, number, number, number][] = [
    [370, 420, 68, 1],
    [336, 404, 84, 0],
    [304, 392, 70, 1],
    [376, 452, 54, 0],
  ];
  for (const [x, y, h, v] of pinesDef) pines += pine(p, x, y, h, v);

  let bushes = '';
  const bushDef: [number, number, number][] = [
    [106, 430, 16],
    [210, 584, 20],
    [300, 580, 18],
    [76, 558, 17],
    [284, 452, 16],
    [362, 574, 16],
  ];
  for (const [bx, by, br] of bushDef) {
    let blobs = '';
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * br;
      const ex = bx + Math.cos(a) * d;
      const ey = by + Math.sin(a) * d * 0.58;
      const col = `hsl(${num(128 + rand() * 24)} 46% ${num(22 + rand() * 19)}%)`;
      blobs += `<ellipse cx="${num(ex)}" cy="${num(ey)}" rx="${num(3.6 + rand() * 4)}" ry="${num(2.2 + rand() * 2.8)}" fill="${col}" opacity="0.92"/>`;
    }
    let dots = '';
    for (let i = 0; i < 4; i++) {
      dots += `<circle cx="${num(bx + (rand() * 2 - 1) * br * 0.65)}" cy="${num(by - rand() * br * 0.4)}" r="2.4" fill="${i % 2 ? '#ffd1df' : '#fff2a4'}" opacity="0.9"/>`;
    }
    bushes += `<g class="cape-foliage cape-foliage-small" style="animation-delay:${num(-rand() * 4)}s">${blobs}${dots}</g>`;
  }
  return `<g class="cape-pines">${pines}</g>${bushes}`;
}

// ------------------------------------------------------------------ water

function waterLayer(p: string, rand: Rand): string {
  const lake =
    'M214 500 C216 488 232 480 254 478 C272 476 288 482 304 480 C326 478 348 486 354 498 C359 510 346 521 326 526 C300 532 268 531 242 527 C224 524 212 514 214 500 Z';
  const stream =
    'M340 516 C350 518 360 524 370 532 L362 548 C352 540 342 534 332 530 Z';
  const fall =
    'M342 536 C350 530 368 530 376 538 C376 566 370 596 360 620 C352 636 342 646 332 652 C324 642 318 624 316 600 C315 568 324 546 342 536 Z';
  const pool =
    'M314 538 C322 530 348 528 362 534 C370 540 364 548 350 550 C334 552 316 548 312 544 C310 540 311 538 314 538 Z';

  let wavesA = '';
  let wavesB = '';
  let glints = '';
  for (let i = 0; i < 26; i++) {
    const x = 222 + rand() * 124;
    const y = 484 + rand() * 40;
    if (!insideLake(x, y)) continue;
    const w = 6 + rand() * 8;
    const amp = 1.6 + rand() * 1.6;
    const light = rand() > 0.35;
    const d = `M${num(x)} ${num(y)}q${num(w * 0.5)} ${num(-amp)} ${num(w)} 0q${num(w * 0.5)} ${num(amp)} ${num(w)} 0`;
    const col = light ? 'rgba(244,255,255,0.7)' : 'rgba(10,72,90,0.46)';
    const op = num(light ? 0.52 + rand() * 0.3 : 0.36 + rand() * 0.22);
    const sw = num(1.5 + rand() * 0.9);
    const el = `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}"/>`;
    if (i % 2 === 0) wavesA += el;
    else wavesB += el;
  }
  for (let i = 0; i < 18; i++) {
    const x = 230 + rand() * 104;
    const y = 486 + rand() * 34;
    if (!insideLake(x, y)) continue;
    const len = 5 + rand() * 10;
    glints += `<path d="M${num(x)} ${num(y)}h${num(len)}" stroke="#ffffff" stroke-width="${num(1.4 + rand() * 0.8)}" stroke-linecap="round" opacity="${num(0.45 + rand() * 0.4)}"/>`;
  }

  const pads: [number, number, number][] = [
    [244, 512, 9],
    [272, 497, 7],
    [314, 494, 6],
    [334, 517, 8],
  ];
  let lilies = '';
  for (const [lx, ly, lr] of pads) {
    lilies += `<ellipse cx="${num(lx + 1.5)}" cy="${num(ly + 2.2)}" rx="${num(lr * 1.15)}" ry="${num(lr * 0.6)}" fill="rgba(8,66,74,0.3)"/>`;
    lilies += `<ellipse cx="${num(lx)}" cy="${num(ly)}" rx="${num(lr)}" ry="${num(lr * 0.52)}" fill="#3d8a4f" transform="rotate(-7 ${num(lx)} ${num(ly)})"/>`;
    lilies += `<path d="M${num(lx)} ${num(ly)}l${num(lr * 0.9)} ${num(-lr * 0.22)}l${num(-lr * 0.34)} ${num(lr * 0.26)}Z" fill="#a6e37e" opacity="0.72"/>`;
  }
  for (const [lx, ly] of [
    [272, 496],
    [334, 516],
  ]) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      lilies += `<ellipse cx="${num(lx + Math.cos(a) * 3.4)}" cy="${num(ly - 1 + Math.sin(a) * 2.2)}" rx="2.8" ry="1.7" fill="${i % 2 ? '#ffe4f0' : '#fff7fc'}" opacity="0.95" transform="rotate(${num(a * 57.3)} ${num(lx + Math.cos(a) * 3.4)} ${num(ly - 1 + Math.sin(a) * 2.2)})"/>`;
    }
    lilies += `<ellipse cx="${lx}" cy="${ly - 1}" rx="2" ry="1.6" fill="#ffd15c"/>`;
  }

  let reeds = '';
  for (let i = 0; i < 10; i++) {
    const x = 216 + rand() * 12;
    const y = 510 + rand() * 12;
    const h = 13 + rand() * 15;
    reeds += `<path d="M${num(x)} ${num(y)}q${num(rand() * 6 - 3)} ${num(-h * 0.5)} ${num(rand() * 5 - 2.5)} ${num(-h)}" fill="none" stroke="#2c7660" stroke-width="1.8" stroke-linecap="round" opacity="0.86"/>`;
    if (rand() > 0.5) reeds += `<ellipse cx="${num(x)}" cy="${num(y - h)}" rx="2.3" ry="5" fill="#6b4b3a" opacity="0.92"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const x = 260 + rand() * 42;
    const y = 528 + rand() * 3;
    const h = 10 + rand() * 12;
    reeds += `<path d="M${num(x)} ${num(y)}q${num(rand() * 5 - 2.5)} ${num(-h * 0.5)} ${num(rand() * 4 - 2)} ${num(-h)}" fill="none" stroke="#2c7660" stroke-width="1.6" stroke-linecap="round" opacity="0.84"/>`;
  }

  let streamLines = '';
  for (let i = 0; i < 4; i++) {
    const off = i * 5.5;
    const d = `M${num(338 + off * 0.3)} ${num(520 + off * 0.8)}C${num(348 + off * 0.25)} ${num(522 + off * 0.7)} ${num(358 + off * 0.15)} ${num(527 + off * 0.5)} ${num(366 - off * 0.2)} ${num(532 + off * 0.5)}`;
    streamLines += `<path class="cape-flow" d="${d}" fill="none" stroke="${i % 2 ? 'rgba(244,255,255,0.8)' : 'rgba(15,84,100,0.42)'}" stroke-width="${num(1.5 + (i % 2 ? 0.7 : 0.3))}" stroke-linecap="round" stroke-dasharray="${i % 2 ? '9 14' : '6 16'}" opacity="${i % 2 ? 0.8 : 0.55}" style="animation-duration:${num(1.6 + i * 0.28)}s;animation-delay:${num(-i * 0.4)}s"/>`;
  }

  let fallA = '';
  let fallB = '';
  for (let i = 0; i < 22; i++) {
    const x = 322 + rand() * 50;
    const y0 = 540 + rand() * 18;
    const y1 = 586 + rand() * 58;
    const bend = rand() * 12 - 6;
    const d = `M${num(x)} ${num(y0)}C${num(x + bend * 0.5)} ${num(y0 + 28)} ${num(x + bend)} ${num(y1 - 28)} ${num(x + bend * 0.4)} ${num(y1)}`;
    const el = `<path d="${d}" fill="none" stroke="rgba(247,255,255,0.62)" stroke-width="${num(1.1 + rand() * 1.8)}" stroke-linecap="round" stroke-dasharray="9 18" opacity="${num(0.3 + rand() * 0.45)}"/>`;
    if (i % 2 === 0) fallA += el;
    else fallB += el;
  }

  return `<g class="cape-water">
    <g class="cape-lake">
      <path d="${lake}" fill="none" stroke="#214f45" stroke-width="10" stroke-linejoin="round" opacity="0.9"/>
      <path d="${stream}" fill="none" stroke="#214f45" stroke-width="9" stroke-linejoin="round" opacity="0.9"/>
      <path d="${stream}" fill="url(#${p}-stream)"/>
      <path d="${lake}" fill="url(#${p}-lake)"/>
      <g clip-path="url(#${p}-lakeClip)">
        <ellipse cx="252" cy="486" rx="46" ry="10" fill="rgba(7,58,76,0.32)"/>
        <ellipse cx="306" cy="487" rx="38" ry="8" fill="rgba(8,66,80,0.24)"/>
        <ellipse cx="286" cy="514" rx="56" ry="11" fill="rgba(196,250,240,0.2)"/>
        <path d="M232 502 Q262 484 304 484 Q280 494 256 506 Q238 513 232 502 Z" fill="rgba(12,70,84,0.24)"/>
        <path d="M292 508 Q318 500 350 506 Q330 516 302 520 Q286 518 292 508 Z" fill="rgba(224,255,250,0.2)"/>
        <path d="${lake}" fill="none" stroke="rgba(234,255,255,0.42)" stroke-width="3.4"/>
        <g class="cape-waves cape-waves-a">${wavesA}</g>
        <g class="cape-waves cape-waves-b">${wavesB}</g>
        <g class="cape-glints">${glints}</g>
      </g>
      ${lilies}
      <g class="cape-sway cape-sway-a">${reeds}</g>
    </g>
    <g class="cape-stream">
      <g clip-path="url(#${p}-streamClip)">${streamLines}</g>
      <path d="M342 520 Q352 523 362 529" fill="none" stroke="rgba(244,255,255,0.72)" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
    </g>
    <g class="cape-waterfall">
      <path d="M314 540 C328 548 350 552 364 540" fill="none" stroke="#214f45" stroke-width="7" stroke-linecap="round" opacity="0.8"/>
      <path d="${pool}" fill="url(#${p}-pool)"/>
      <g clip-path="url(#${p}-poolClip)">
        <path d="M318 536 q18 9 42 4 q10 -2 14 -6" fill="none" stroke="#f2ffff" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
        <ellipse cx="342" cy="538" rx="22" ry="5" fill="rgba(246,255,255,0.4)"/>
      </g>
      <path d="${fall}" fill="url(#${p}-fall)"/>
      <g clip-path="url(#${p}-fallClip)">
        <path d="M342 536 C349 532 356 532 358 533 C350 574 340 618 328 650 L316 602 C318 570 324 550 342 536 Z" fill="rgba(32,120,160,0.28)"/>
        <path d="M358 534 C364 532 370 534 374 538 C372 570 366 598 358 622 C350 642 342 652 332 659 C336 626 344 582 350 552 Z" fill="rgba(12,84,124,0.24)"/>
        <g class="cape-fall-a">${fallA}</g>
        <g class="cape-fall-b">${fallB}</g>
      </g>
      <path d="M342 537 C350 531 368 531 375 538" fill="none" stroke="#f4ffff" stroke-width="3" stroke-linecap="round" opacity="0.86"/>
      <g class="cape-mist">
        <ellipse cx="346" cy="634" rx="54" ry="12" fill="url(#${p}-mist)"/>
        <ellipse cx="324" cy="638" rx="32" ry="8" fill="url(#${p}-mist)" opacity="0.8"/>
        <ellipse cx="366" cy="642" rx="34" ry="8" fill="url(#${p}-mist)" opacity="0.66"/>
      </g>
    </g>
  </g>`;
}

// ------------------------------------------------------------------ buildings

interface BuildingArt {
  ruined: string;
  restored: string;
}

function bridgeArt(_p: string): BuildingArt {
  const x = 51;
  const y = 418;
  const w = 108;
  const h = 72;
  const sprite = `<image href="${bridgeSpriteUrl}" x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
  return {
    ruined: `<g>
      <image href="${bridgeSpriteUrl}" x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" style="filter:saturate(.42) brightness(.72)"/>
      <path d="M42 381l5 5l-4 5M52 394l-3 5l4 4M61 386l-3 4" fill="none" stroke="#302c32" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M4 393l9 -5M95 383l8 5" fill="none" stroke="#563f35" stroke-width="2.2" stroke-linecap="round"/>
    </g>`,
    restored: `<g>${sprite}</g>`,
  };
}

function pierArt(p: string): BuildingArt {
  const bx = 218;
  const by = 432;
  return {
    ruined: `<g>
      <ellipse cx="${bx - 2}" cy="${by + 8}" rx="14" ry="3.4" fill="none" stroke="rgba(228,255,250,0.5)" stroke-width="1"/>
      <ellipse cx="${bx + 7}" cy="${by + 4}" rx="7" ry="2" fill="none" stroke="rgba(228,255,250,0.4)" stroke-width="0.9"/>
      <path d="M${bx - 11} ${by + 3}l7 -13l4 1l-5 13Z" fill="#6a5650"/>
      <path d="M${bx + 4} ${by + 1}l2 -9l3 1l-1 9Z" fill="#56443f"/>
      <path d="M${bx - 13} ${by - 8}l15 -3l1 3l-15 4Z" fill="url(#${p}-wood)" opacity="0.85" transform="rotate(-4 ${bx - 5} ${by - 8})"/>
      <path d="M${bx - 9} ${by - 2}l4 -8" fill="none" stroke="#3e2c2a" stroke-width="1.2" stroke-linecap="round" opacity="0.7"/>
    </g>`,
    restored: `<g>
      <path d="M${bx - 19} ${by + 2}l33 -4l4 6l-34 4Z" fill="url(#${p}-wood)"/>
      <path d="M${bx - 19} ${by + 2}l33 -4l1 1.6l-33 4Z" fill="#e1b77b" opacity="0.55"/>
      <g stroke="#3e2c2a" stroke-width="1" stroke-linecap="round" opacity="0.62">
        <path d="M${bx - 15} ${by - 1}l1 6"/>
        <path d="M${bx - 8} ${by - 1.8}l1 6"/>
        <path d="M${bx - 1} ${by - 2.6}l1 6"/>
        <path d="M${bx + 6} ${by - 3.4}l1 6"/>
        <path d="M${bx + 12} ${by - 4}l1 6"/>
      </g>
      <path d="M${bx + 6} ${by + 3}v-18" fill="none" stroke="#563d36" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M${bx + 6} ${by - 15}q-5 -1 -7 5" fill="none" stroke="#563d36" stroke-width="2" stroke-linecap="round"/>
      <path d="M${bx - 5} ${by - 16}l8 -5l4 5l-7 9l-8 -4Z" fill="#c9a14e"/>
      <path d="M${bx - 3} ${by - 14}l5 -2.5l2.5 3l-4.5 6l-4.5 -3Z" fill="#fff0ae"/>
      <circle cx="${bx - 1}" cy="${by - 9}" r="28" fill="url(#${p}-warmGlow)" class="cape-lantern"/>
      <ellipse cx="${bx - 1}" cy="${by + 9}" rx="10" ry="4.5" fill="rgba(255,227,150,0.36)" class="cape-lantern"/>
    </g>`,
  };
}

function lighthouseArt(_p: string): BuildingArt {
  const bx = 339;
  const by = 386;
  const width = 82;
  const height = 103;
  const imageX = bx - width / 2;
  const imageY = by - height;
  return {
    ruined: `<g>
      <image href="${lighthouseSpriteUrl}" x="${imageX}" y="${imageY}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" style="filter:saturate(.38) brightness(.68)"/>
      <path d="M${bx - 9} ${by - 63}l5 7l-4 8l5 7M${bx + 5} ${by - 40}l-4 5l3 6M${bx - 13} ${by - 13}l7 4" fill="none" stroke="#282b35" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M${bx - 5} ${by - 83}h10v9h-10Z" fill="#242a32" opacity=".84"/>
    </g>`,
    restored: `<g><image href="${lighthouseSpriteUrl}" x="${imageX}" y="${imageY}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet"/></g>`,
  };
}

function hutArt(p: string): BuildingArt {
  const bx = 151;
  const by = 391;
  let straw = '';
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = bx - 27 + t * 52;
    straw += `<path d="M${num(x)} ${num(by - 18 - Math.sin(t * Math.PI) * 13)}l-1 -7" fill="none" stroke="#584035" stroke-width="1" stroke-linecap="round" opacity="0.45"/>`;
  }
  return {
    ruined: `<g>
      <ellipse cx="${bx}" cy="${by + 2}" rx="27" ry="5" fill="rgba(8,38,41,0.34)"/>
      <path d="M${bx - 24} ${by}l2 -15l16 -2l3 -7l9 3l-2 20l-9 1l-4 3Z" fill="url(#${p}-stoneDark)"/>
      <path d="M${bx - 16} ${by - 10}l12 -4l6 5l-10 5Z" fill="rgba(255,255,255,0.09)"/>
      <path d="M${bx + 10} ${by - 4}l14 -12l4 3l-12 14Z" fill="url(#${p}-wood)" opacity="0.95"/>
      <path d="M${bx - 14} ${by - 18}l12 -9M${bx - 2} ${by - 13}l15 4" fill="none" stroke="#4b3a37" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
      <ellipse cx="${bx - 16}" cy="${by - 6}" rx="4.4" ry="1.8" fill="#8a7a62" opacity="0.8"/>
      <ellipse cx="${bx - 6}" cy="${by - 3}" rx="3" ry="1.4" fill="#756b60" opacity="0.75"/>
      <path d="M${bx - 22} ${by - 12}q5 -4 10 1" fill="none" stroke="#5c8f66" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
    </g>`,
    restored: `<g>
      <ellipse cx="${bx}" cy="${by + 2}" rx="34" ry="6" fill="rgba(8,38,41,0.42)"/>
      <path d="M${bx - 25} ${by}l2 -18l46 -2l4 19l-16 1l-3 3l-12 -1l-5 2Z" fill="url(#${p}-stone)"/>
      <path d="M${bx - 17} ${by - 19}h35v16h-35Z" fill="url(#${p}-woodDark)"/>
      <g fill="none" stroke="#4c3330" stroke-width="1.1" opacity="0.55">
        <path d="M${bx - 17} ${by - 10}h35M${bx - 8} ${by - 19}v16M${bx + 4} ${by - 19}v16"/>
      </g>
      <path d="M${bx - 30} ${by - 18}L${bx - 3} ${by - 47}L${bx + 27} ${by - 19}L${bx + 17} ${by - 15}L${bx - 3} ${by - 35}L${bx - 21} ${by - 15}Z" fill="url(#${p}-roof)"/>
      ${straw}
      <path d="M${bx - 30} ${by - 18}L${bx - 3} ${by - 47}L${bx + 27} ${by - 19}" fill="none" stroke="#e2c684" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
      <path d="M${bx + 11} ${by - 44}h7v12h-7Z" fill="#74615a"/>
      <path d="M${bx + 10} ${by - 46}h9v3h-9Z" fill="#4d4448"/>
      <g class="cape-smoke">
        <ellipse cx="${bx + 15}" cy="${by - 52}" rx="4" ry="3" fill="url(#${p}-smoke)"/>
        <ellipse cx="${bx + 18}" cy="${by - 58}" rx="5" ry="3.6" fill="url(#${p}-smoke)" opacity="0.7"/>
        <ellipse cx="${bx + 15}" cy="${by - 64}" rx="6" ry="4.2" fill="url(#${p}-smoke)" opacity="0.45"/>
      </g>
      <path d="M${bx - 7} ${by - 18}v-15q5 -5 10 0v15Z" fill="#4f3530"/>
      <path d="M${bx - 2} ${by - 16}q2 -2 4 0v7h-4Z" fill="#f9d986"/>
      <path d="M${bx + 5} ${by - 16}h7v7h-7Z" fill="#ffdd86" class="cape-lantern"/>
      <path d="M${bx + 8.5} ${by - 16}v7M${bx + 5} ${by - 12.5}h7" fill="none" stroke="#8c5d3e" stroke-width="0.8"/>
      <circle cx="${bx + 8}" cy="${by - 12}" r="16" fill="url(#${p}-warmGlow)" class="cape-lantern"/>
      <path d="M${bx + 5} ${by - 8}h8v3h-8Z" fill="#6b4a37"/>
      <g fill="#ffbfd4">
        <circle cx="${bx + 6.5}" cy="${by - 9}" r="1.2"/>
        <circle cx="${bx + 9.5}" cy="${by - 9}" r="1.2"/>
      </g>
      <circle cx="${bx + 8}" cy="${by - 9}" r="1.1" fill="#ffeb9c"/>
    </g>`,
  };
}

function gardenArt(p: string): BuildingArt {
  const cx = 221;
  const cy = 391;
  let stones = '';
  let ruined = '';
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    const x = cx + Math.cos(a) * 16;
    const y = cy + Math.sin(a) * 5.5 - 5;
    const h = 10 + (i % 2) * 4;
    stones += `<path d="M${num(x - 4)} ${num(y + 5)}l1 -${h}l6 -1l1 ${h}l-3 2Z" fill="url(#${p}-stone)"/>`;
    stones += `<path d="M${num(x - 3)} ${num(y + 4 - h)}l6 -1" fill="none" stroke="#fff2c7" stroke-width="0.9" stroke-linecap="round" opacity="0.65"/>`;
    const rx = cx + Math.cos(a + 0.5) * (11 + (i % 3) * 3);
    const ry = cy + Math.sin(a + 0.5) * (4 + (i % 2) * 2) - 3;
    ruined += `<path d="M${num(rx - 5)} ${num(ry + 1)}l2 -6l5 -1l3 5l-4 3Z" fill="${i % 2 ? '#6b6e7d' : '#51556a'}" opacity="0.85"/>`;
  }
  return {
    ruined: `<g>
      ${ruined}
      <path d="M${cx - 3} ${cy + 1}l1 -9l5 -1l2 9l-5 2Z" fill="#54566b" opacity="0.85"/>
      <path d="M${cx - 11} ${cy + 1}q1 -5 3 -8M${cx + 8} ${cy + 1}q2 -4 4 -7" fill="none" stroke="#587344" stroke-width="1" stroke-linecap="round" opacity="0.75"/>
    </g>`,
    restored: `<g>
      <ellipse cx="${cx}" cy="${cy + 2}" rx="22" ry="6" fill="rgba(12,45,42,0.34)"/>
      ${stones}
      <path d="M${cx - 8} ${cy + 1}l2 -6l12 -1l2 7Z" fill="url(#${p}-stone)"/>
      <ellipse cx="${cx}" cy="${cy - 6}" rx="6.5" ry="2.2" fill="#7bc8cc"/>
      <ellipse cx="${cx}" cy="${cy - 6}" rx="4.6" ry="1.3" fill="#d9ffff" opacity="0.8" class="cape-bowl-glow"/>
      <path d="M${cx} ${cy - 6}q-2 -9 3 -13" fill="none" stroke="rgba(210,254,250,0.85)" stroke-width="1.4" stroke-linecap="round" class="cape-bowl-glow"/>
      ${spark(p, cx + 1, cy - 18, 1.6, '#d9ffff', 'cape-twinkle')}
      <g fill="#ffd8e7">
        <circle cx="${cx - 14}" cy="${cy + 3}" r="1.4"/>
        <circle cx="${cx + 13}" cy="${cy + 2}" r="1.3"/>
        <circle cx="${cx + 4}" cy="${cy + 5}" r="1.2" fill="#fff2ac"/>
        <circle cx="${cx - 5}" cy="${cy + 5}" r="1.2" fill="#d9c6ff"/>
      </g>
    </g>`,
  };
}

function heartArt(p: string): BuildingArt {
  const cx = 279;
  const by = 383;
  let leaves = '';
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? -1 : 1;
    const t = i / 17;
    const x = cx + side * (12 + Math.sin(t * Math.PI) * 10) + (i % 3) - 1;
    const y = by - 5 - t * 29;
    leaves += `<ellipse cx="${num(x)}" cy="${num(y)}" rx="2.1" ry="1.2" fill="hsl(${num(132 + (i % 5) * 4)} 48% ${num(27 + (i % 4) * 4)}%)" transform="rotate(${num(side * 25 + i * 12)} ${num(x)} ${num(y)})" opacity="0.9"/>`;
  }
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.15;
    const r0 = 13;
    const r1 = 22 + (i % 2) * 6;
    rays += `<path d="M${num(Math.cos(a) * r0)} ${num(Math.sin(a) * r0)}L${num(Math.cos(a) * r1)} ${num(Math.sin(a) * r1)}" fill="none" stroke="rgba(159,255,217,0.4)" stroke-width="1.3" stroke-linecap="round"/>`;
  }
  return {
    ruined: `<g>
      <path d="M${cx - 13} ${by + 1}l3 -9l20 -1l3 9l-8 2l-10 -3Z" fill="#4e5369"/>
      <path d="M${cx - 9} ${by - 8}l4 -15l6 -2l4 13l-7 -3Z" fill="url(#${p}-stoneDark)"/>
      <path d="M${cx - 2} ${by - 20}l3 8l-1 4" fill="none" stroke="#1f213b" stroke-width="1.1" stroke-linecap="round" opacity="0.7"/>
      <path d="M${cx - 12} ${by - 12}q4 9 3 15M${cx + 13} ${by - 10}q-3 7 -2 11" fill="none" stroke="#45684d" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
    </g>`,
    restored: `<g>
      <ellipse cx="${cx}" cy="${by + 2}" rx="17" ry="4.5" fill="rgba(8,45,41,0.35)"/>
      <path d="M${cx - 15} ${by + 1}l3 -7l24 -1l3 8l-11 3l-11 -1Z" fill="url(#${p}-stone)"/>
      <g fill="none" stroke="#5f4a3c" stroke-width="3.2" stroke-linecap="round">
        <path d="M${cx - 12} ${by - 5}Q${cx - 21} ${by - 24} ${cx - 13} ${by - 37}"/>
        <path d="M${cx + 12} ${by - 5}Q${cx + 21} ${by - 24} ${cx + 13} ${by - 37}"/>
      </g>
      <g fill="none" stroke="rgba(206,157,98,0.55)" stroke-width="1.1" stroke-linecap="round">
        <path d="M${cx - 12} ${by - 5}Q${cx - 21} ${by - 24} ${cx - 13} ${by - 37}"/>
        <path d="M${cx + 12} ${by - 5}Q${cx + 21} ${by - 24} ${cx + 13} ${by - 37}"/>
      </g>
      ${leaves}
      <circle cx="${cx}" cy="${by - 21}" r="34" fill="url(#${p}-heartGlow)" class="cape-heart-glow"/>
      <g transform="translate(${cx} ${by - 21}) scale(0.86)">
        <g class="cape-heart-rays">${rays}</g>
        <path d="M0 14C-16 4 -21 -8 -13 -17C-7 -23 0 -19 0 -13C0 -19 7 -23 13 -17C21 -8 16 4 0 14Z" fill="url(#${p}-heart)" class="cape-heart-core"/>
        <path d="M0 -13C-7 -19 -13 -17 -13 -8C-7 -10 -3 -9 0 -5Z" fill="rgba(255,255,255,0.55)"/>
        <path d="M0 12L-8 -3L0 -10L6 -2Z" fill="rgba(12,100,93,0.36)"/>
        <path d="M0 12L4 0L9 -7L12 -3L5 8Z" fill="rgba(218,255,240,0.38)"/>
        ${spark(p, -6, -10, 4.5, '#ffffff', 'cape-twinkle')}
        ${spark(p, 10, -14, 2.2, '#fff3b5', 'cape-twinkle cape-twinkle-late')}
      </g>
    </g>`,
  };
}

const BUILDINGS: ((p: string) => BuildingArt)[] = [bridgeArt, pierArt, lighthouseArt, hutArt, gardenArt, heartArt];

/** Куда и насколько крупно ставится каждая постройка на новом острове. */
const BUILDING_PLACES: [number, number, number, number, number][] = [
  [244, 540, 1.02, 51, 418],
  [350, 555, 1.8, 225, 431],
  [68, 502, 0.86, 339, 386],
  [318, 520, 1.2, 151, 391],
  [346, 455, 1.6, 221, 391],
  [108, 454, 1.05, 279, 383],
];

const SITE_FOUNDATIONS: [number, number, number, number][] = [
  [51, 420, 56, 9],
  [218, 436, 25, 7],
  [339, 388, 40, 7],
  [151, 394, 32, 6],
  [221, 396, 24, 5],
  [279, 385, 19, 5],
];

function siteBlend(p: string, index: number): string {
  switch (index) {
    case 0:
      return `<path d="M-6 417l5 -4l8 1l3 4l-12 2Z M96 418l5 -4l8 1l3 4l-11 2Z" fill="#8c9279" opacity="0.58"/>
        ${tuft(p, 5, 418, 0.82, '#8ba96a', -12)}${tuft(p, 99, 418, 0.78, '#547c50', 10)}`;
    case 1:
      return `<path d="M193 434q7 -5 13 -2M232 434q7 -4 13 -1" fill="none" stroke="#668552" stroke-width="2.2" stroke-linecap="round" opacity="0.74"/>
        <ellipse cx="238" cy="440" rx="5" ry="1.5" fill="none" stroke="rgba(220,250,239,0.55)" stroke-width="0.9"/>
        ${tuft(p, 197, 434, 0.78, '#668b55', -8)}${tuft(p, 240, 433, 0.68, '#4c7651', 14)}`;
    case 2:
      return `${tuft(p, 301, 386, 0.9, '#6f945a', -12)}${tuft(p, 377, 386, 0.78, '#487653', 14)}
        <path d="M302 389q8 -4 14 -1M369 389q7 -4 12 -1" fill="none" stroke="#82965b" stroke-width="1.8" stroke-linecap="round" opacity="0.64"/>`;
    case 3:
      return `<path d="M141 395l5 -2l5 2l-2 2h-7ZM151 399l4 -2l5 2l-2 2h-6ZM162 396l4 -2l5 2l-2 2h-6Z" fill="#b2a47e" opacity="0.68"/>
        ${tuft(p, 121, 391, 0.78, '#718f55', -14)}${tuft(p, 181, 391, 0.72, '#4e7850', 10)}`;
    case 4:
      return `${tuft(p, 198, 396, 0.78, '#668b55', -10)}${tuft(p, 243, 396, 0.72, '#4c7850', 12)}
        <path d="M199 398q8 -4 14 -1M236 399q7 -4 13 -1" fill="none" stroke="#7a9d61" stroke-width="1.8" stroke-linecap="round" opacity="0.62"/>`;
    case 5:
      return `<g fill="none" stroke-linecap="round">
          <path d="M262 383q6 1 9 5q4 2 8 1" stroke="#443b32" stroke-width="2.5" opacity="0.82"/>
          <path d="M262 382q6 1 9 5q4 2 8 1" stroke="#81935c" stroke-width="1" opacity="0.78"/>
          <path d="M296 384q-5 1-8 5q-4 2-8 1" stroke="#443b32" stroke-width="2.3" opacity="0.78"/>
          <path d="M296 383q-5 1-8 5q-4 2-8 1" stroke="#81935c" stroke-width="0.9" opacity="0.72"/>
        </g>
        ${tuft(p, 264, 386, 0.72, '#668b55', -14)}${tuft(p, 294, 386, 0.72, '#557f52', 12)}`;
    default:
      return '';
  }
}

const SITE_MOSS_RUNS: [number, number, number, number, number, number][][] = [
  [[4, 418, 8, 410, 14, 412], [98, 418, 94, 410, 88, 412]],
  [[198, 434, 202, 426, 207, 427], [239, 434, 235, 426, 230, 428]],
  [[303, 386, 308, 377, 318, 380], [375, 386, 370, 377, 360, 380]],
  [[122, 391, 126, 384, 133, 386], [180, 391, 176, 384, 169, 386]],
  [[198, 396, 203, 388, 210, 390], [244, 396, 239, 388, 232, 390]],
  [[263, 385, 268, 377, 274, 380], [295, 385, 291, 377, 284, 380]],
];

function mossGrowth(p: string, index: number): string {
  const runs = SITE_MOSS_RUNS[index]!;
  return `<g class="cape-moss-growth">${runs.map(([sx, sy, cx, cy, ex, ey], i) => `
    <path class="cape-moss-vine" d="M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}" fill="none" stroke="url(#${p}-moss)" stroke-width="2.4" stroke-linecap="round" style="animation-delay:${num(i * 0.13)}s"/>
    <path class="cape-moss-leaf" d="M${ex} ${ey}q-3 -5 -7 -4q1 4 7 5ZM${ex} ${ey}q3 -5 7 -3q-1 5 -7 5Z" fill="url(#${p}-moss)" style="animation-delay:${num(0.3 + i * 0.13)}s"/>`).join('')}</g>`;
}

function buildingsLayer(p: string, restored: number, fresh: number): string {
  let html = '';
  BUILDINGS.forEach((_, i) => {
    const [tx, ty, sc, ax, ay] = BUILDING_PLACES[i]!;
    const transform = `translate(${tx} ${ty}) scale(${sc}) translate(${-ax} ${-ay})`;
    const [cx, cy, rx, ry] = SITE_FOUNDATIONS[i]!;
    const built = i < restored;
    html += `<g class="cape-site-shadow" transform="${transform}" pointer-events="none" opacity="${built ? 0.78 : 0.5}">
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${p}-contactShadow)"/>
    </g>`;
  });
  BUILDINGS.forEach((make, i) => {
    const art = make(p);
    const built = i < restored;
    const isFresh = built && i === fresh;
    const cls = isFresh ? 'cape-building is-built is-fresh' : built ? 'cape-building is-built' : 'cape-building is-locked';
    const [tx, ty, sc, ax, ay] = BUILDING_PLACES[i]!;
    html += `<g class="${cls}" data-building="${i}">
      <g class="cape-place" transform="translate(${tx} ${ty}) scale(${sc}) translate(${-ax} ${-ay})">
        <g class="b-ruined">${art.ruined}</g>
        <g class="b-restored">${art.restored}</g>
      </g>
    </g>`;
  });
  BUILDINGS.forEach((_, i) => {
    const [tx, ty, sc, ax, ay] = BUILDING_PLACES[i]!;
    const transform = `translate(${tx} ${ty}) scale(${sc}) translate(${-ax} ${-ay})`;
    const built = i < restored;
    const isFresh = built && i === fresh;
    html += `<g class="cape-site-blend" transform="${transform}" pointer-events="none" opacity="${built ? 0.92 : 0.52}">${siteBlend(p, i)}${isFresh ? mossGrowth(p, i) : ''}</g>`;
  });
  if (fresh >= 0 && fresh < ANCHORS.length) {
    const [ax, ay] = ANCHORS[fresh]!;
    let sparks = '';
    let rays = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = 20 + (i % 4) * 9;
      sparks += spark(p, ax + Math.cos(a) * r, ay + Math.sin(a) * r * 0.72, 1.2 + (i % 3) * 0.6, i % 2 ? '#fff5b5' : '#e1fff1', 'cape-burst-spark');
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r0 = 10 + (i % 3) * 2;
      const r1 = 31 + (i % 3) * 4;
      rays += `<path class="cape-burst-ray" d="M${num(Math.cos(a) * r0)} ${num(Math.sin(a) * r0)}L${num(Math.cos(a) * r1)} ${num(Math.sin(a) * r1)}" stroke="${i % 2 ? '#fff2ad' : '#c6fff0'}" stroke-width="${i % 3 ? 1.4 : 2}" stroke-linecap="round"/>`;
    }
    html += `<g class="cape-fresh-burst">
      <circle cx="${ax}" cy="${ay}" r="52" fill="url(#${p}-freshGlow)" class="cape-fresh-glow"/>
      <g class="cape-burst-rays" transform="translate(${ax} ${ay})">${rays}</g>
      <circle cx="${ax}" cy="${ay}" r="13" fill="url(#${p}-freshGlow)" class="cape-flash-core"/>
      <circle cx="${ax}" cy="${ay}" r="4.5" fill="#fffef0" class="cape-flash-center"/>
      <circle cx="${ax}" cy="${ay}" r="26" fill="none" stroke="rgba(255,240,170,0.8)" stroke-width="2.5" class="cape-burst-ring"/>
      <circle cx="${ax}" cy="${ay}" r="17" fill="none" stroke="rgba(219,255,239,0.88)" stroke-width="1.5" class="cape-burst-ring cape-burst-ring-secondary"/>
      ${sparks}
    </g>`;
  }
  return html;
}

// ------------------------------------------------------------------ ground details & fireflies

function groundDetails(p: string, rand: Rand): string {
  let grass = '';
  for (let i = 0; i < 52; i++) {
    const x = 28 + rand() * 346;
    const y = 376 + rand() * 212;
    if (((x - 284) / 74) ** 2 + ((y - 503) / 28) ** 2 < 1) continue;
    const s = 1.15 + rand() * 0.95;
    const col = rand() > 0.5 ? '#d8f78b' : '#1c6d51';
    grass += tuft(p, x, y, s, col, rand() * 16 - 8);
  }
  let flowers = '';
  const flowerDefs = ['flA', 'flB', 'flC'];
  for (let i = 0; i < 34; i++) {
    const x = 34 + rand() * 334;
    const y = 388 + rand() * 194;
    if (((x - 284) / 74) ** 2 + ((y - 503) / 28) ** 2 < 1) continue;
    const id = flowerDefs[i % 3]!;
    const s = 1.8 + rand() * 0.8;
    flowers += `<use href="#${p}-${id}" transform="translate(${num(x)} ${num(y)}) scale(${num(s)})"/>`;
  }
  const rocks: [number, number, number, number][] = [
    [44, 566, 11, 8],
    [94, 582, 12, 8],
    [308, 590, 12, 8],
    [364, 548, 13, 9],
    [74, 524, 9, 6],
    [48, 492, 10, 7],
    [47, 486, 12, 9],
    [108, 483, 11, 8],
    [188, 476, 12, 8],
    [202, 496, 11, 8],
    [323, 471, 10, 7],
    [376, 474, 11, 8],
    [126, 582, 10, 7],
    [194, 593, 13, 8],
    [281, 581, 10, 7],
    [379, 490, 10, 7],
  ];
  let rockHtml = '';
  for (const [rx, ry, rw, rh] of rocks) {
    rockHtml += `<g class="cape-stone">
      <ellipse cx="${rx + 1}" cy="${ry + 1.5}" rx="${num(rw * 1.08)}" ry="${num(rh * 0.45)}" fill="rgba(14,40,43,0.3)"/>
      <path d="M${rx - rw} ${ry}l${num(rw * 0.4)} ${-rh}l${rw} ${num(-rh * 0.25)}l${num(rw * 0.7)} ${num(rh * 0.8)}l${num(-rw * 0.55)} ${num(rh * 0.6)}Z" fill="url(#${p}-stoneDark)"/>
      <path d="M${rx - rw} ${ry}l${num(rw * 0.4)} ${-rh}l${num(rw)} ${num(-rh * 0.25)}l${num(-rw * 0.1)} ${num(rh * 0.62)}l${num(-rw * 0.68)} ${num(rh * 0.22)}Z" fill="url(#${p}-stone)"/>
      <path d="M${rx - rw} ${ry}l${num(rw * 0.4)} ${-rh}l${num(rw * 0.25)} ${num(rh * 0.56)}l${num(-rw * 0.55)} ${num(rh * 0.42)}Z" fill="rgba(245,255,229,0.34)"/>
      <path d="M${rx - rw * 0.55} ${ry - rh * 0.56}q${num(rw * 0.36)} ${-rh * 0.55} ${num(rw * 0.96)} ${-rh * 0.08}" fill="none" stroke="rgba(116,160,91,0.78)" stroke-width="${num(Math.max(1.5, rh * 0.24))}" stroke-linecap="round"/>
    </g>`;
  }
  return `<g class="cape-ground">${grass}${flowers}${rockHtml}</g>`;
}

function fireflies(p: string): string {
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
  return `<g class="cape-layer cape-fireflies">${html}</g>`;
}

function foreground(p: string, rand: Rand): string {
  let motes = '';
  for (let i = 0; i < 8; i++) {
    motes += spark(p, 26 + rand() * 350, 560 + rand() * 190, 1 + rand() * 1.6, i % 2 ? '#fff6c8' : '#d9fff0', i % 3 === 0 ? 'cape-twinkle cape-twinkle-late' : 'cape-twinkle');
  }
  return `<g class="cape-layer cape-foreground">${motes}</g>`;
}

// ------------------------------------------------------------------ scene assembly

function sceneMarkup(p: string, restored: number, fresh: number, fox = false, guardian = false, sparkStage = 0): string {
  const rand = seeded(48271);
  return `${defs(p)}
    <g class="cape-root">
      <image class="cape-diorama-background" href="${islandBackgroundUrl}" x="0" y="0" width="402" height="874" preserveAspectRatio="xMidYMid slice" pointer-events="none"/>
      <g class="cape-layer cape-isle">
        ${buildingsLayer(p, restored, fresh)}
        ${sparkStage > 0 ? sparkCapeMarkup(sparkStage) : ''}
        ${guardian ? guardianCapeMarkup(p) : ''}
        ${fox ? foxCapeMarkup(p) : ''}
      </g>
      ${fireflies(p)}
      ${foreground(p, rand)}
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
