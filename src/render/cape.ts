// Слоистая SVG-иллюстрация Изумрудного мыса и шести его построек.
// Каждый слой — отдельная группа; вода, облака, листва и светлячки анимированы
// средствами CSS, а состояние построек берётся из сохранения.

import { foxCapeMarkup } from './fox';
import { guardianCapeMarkup } from './guardian';

type Rand = () => number;

let instanceSeq = 0;
let menuKey = '';

/** Опорные точки для свечения восстановленной постройки. */
const ANCHORS: [number, number][] = [
  [54, 392],
  [218, 414],
  [339, 326],
  [151, 360],
  [221, 372],
  [279, 348],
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
  const main = ((x - 170) / 76) ** 2 + ((y - 420) / 22) ** 2 < 0.86;
  const bay = ((x - 192) / 26) ** 2 + ((y - 400) / 8.5) ** 2 < 0.85;
  const right = ((x - 222) / 21) ** 2 + ((y - 414) / 12) ** 2 < 0.82;
  return main || bay || right;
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
    <linearGradient id="${p}-cliff" x1="34" y1="372" x2="322" y2="652" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#8d99ae"/>
      <stop offset="0.2" stop-color="#687894"/>
      <stop offset="0.46" stop-color="#46526f"/>
      <stop offset="0.76" stop-color="#2a3152"/>
      <stop offset="1" stop-color="#12172f"/>
    </linearGradient>
    <linearGradient id="${p}-cliffShade" x1="0" y1="410" x2="0" y2="656" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#07142c" stop-opacity="0.05"/>
      <stop offset="0.55" stop-color="#07122b" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#060b1d" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="${p}-cliffRim" x1="40" y1="410" x2="380" y2="560" gradientUnits="userSpaceOnUse">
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
    <linearGradient id="${p}-turf" x1="58" y1="342" x2="336" y2="458" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ddf58c"/>
      <stop offset="0.2" stop-color="#aee478"/>
      <stop offset="0.43" stop-color="#72cd6c"/>
      <stop offset="0.7" stop-color="#3ca35f"/>
      <stop offset="1" stop-color="#1a745b"/>
    </linearGradient>
    <linearGradient id="${p}-turfShade" x1="0" y1="384" x2="0" y2="458" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0c4c4c" stop-opacity="0"/>
      <stop offset="0.72" stop-color="#0b4b50" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#083b49" stop-opacity="0.44"/>
    </linearGradient>
    <pattern id="${p}-grassPat" width="30" height="22" patternUnits="userSpaceOnUse">
      <path d="M4 18q-1-5-3-8M8 19q1-5 0-9M13 17q2-4 4-6" fill="none" stroke="#e3ffae" stroke-opacity="0.34" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M20 15q-1-4-3-6M25 20q1-6 2-9M16 21q2-4 3-8" fill="none" stroke="#0d5949" stroke-opacity="0.28" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M1 7q2-3 4-4M22 5q2-3 4-4" fill="none" stroke="#f2ffc4" stroke-opacity="0.22" stroke-width="1" stroke-linecap="round"/>
    </pattern>
    <linearGradient id="${p}-trail" x1="30" y1="420" x2="300" y2="380" gradientUnits="userSpaceOnUse">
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
      <stop offset="0" stop-color="#e8ffb8"/>
      <stop offset="0.34" stop-color="#9be487"/>
      <stop offset="0.68" stop-color="#45aa67"/>
      <stop offset="1" stop-color="#0f5f4d"/>
    </radialGradient>
    <radialGradient id="${p}-treeB" cx="0.42" cy="0.3" r="0.76">
      <stop offset="0" stop-color="#d9ffa5"/>
      <stop offset="0.38" stop-color="#7bd67d"/>
      <stop offset="0.72" stop-color="#2e9760"/>
      <stop offset="1" stop-color="#0b5347"/>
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
    <linearGradient id="${p}-lake" x1="94" y1="391" x2="250" y2="449" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0b637e"/>
      <stop offset="0.24" stop-color="#12859c"/>
      <stop offset="0.48" stop-color="#22a9b7"/>
      <stop offset="0.7" stop-color="#49cbcd"/>
      <stop offset="0.88" stop-color="#7ee4da"/>
      <stop offset="1" stop-color="#a6f1e6"/>
    </linearGradient>
    <linearGradient id="${p}-stream" x1="210" y1="408" x2="296" y2="450" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#46c8ce"/>
      <stop offset="0.55" stop-color="#61d8d9"/>
      <stop offset="1" stop-color="#94ede1"/>
    </linearGradient>
    <linearGradient id="${p}-fall" x1="232" y1="440" x2="256" y2="632" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#f2ffff" stop-opacity="0.96"/>
      <stop offset="0.22" stop-color="#a8ecf9" stop-opacity="0.88"/>
      <stop offset="0.6" stop-color="#4bb4d8" stop-opacity="0.72"/>
      <stop offset="1" stop-color="#b9ecff" stop-opacity="0.1"/>
    </linearGradient>
    <linearGradient id="${p}-pool" x1="236" y1="436" x2="290" y2="458" gradientUnits="userSpaceOnUse">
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

    <clipPath id="${p}-cliffClip"><path d="M29 405 C22 421 25 443 37 462 C48 481 66 499 84 519 C101 537 120 548 138 568 C153 584 164 607 178 625 C190 641 202 649 211 634 C222 613 231 592 247 575 C263 558 282 543 297 522 C315 500 337 482 355 456 C371 433 383 412 373 396 C347 376 299 370 230 371 C157 370 83 378 29 405 Z"/></clipPath>
    <clipPath id="${p}-turfClip"><path d="M29 405 C43 388 64 380 88 376 C108 367 133 362 156 356 C181 348 206 344 233 347 C258 346 285 351 310 360 C336 365 359 375 373 392 C382 402 379 415 365 423 C343 435 313 438 287 441 C253 451 218 455 184 448 C152 455 112 452 83 442 C59 436 38 425 29 405 Z"/></clipPath>
    <clipPath id="${p}-lakeClip"><path d="M94 419 C94 411 105 405 118 403 C132 401 148 402 160 401 C171 400 180 391 192 391 C203 391 210 397 221 400 C232 402 243 403 248 410 C251 415 247 421 238 426 C230 432 218 439 203 443 C185 448 162 449 144 445 C125 441 108 435 100 428 C96 425 94 423 94 419 Z"/></clipPath>
    <clipPath id="${p}-streamClip"><path d="M222 408 C236 410 249 416 261 422 C271 427 282 431 292 436 L282 451 C268 445 254 440 241 436 C230 433 218 430 208 426 Z"/></clipPath>
    <clipPath id="${p}-fallClip"><path d="M238 444 C250 438 270 438 282 446 C282 482 276 522 266 560 C259 588 248 612 236 630 C227 614 221 590 219 564 C218 520 224 478 238 444 Z"/></clipPath>
    <clipPath id="${p}-poolClip"><path d="M236 440 C244 436 262 435 274 438 C282 440 288 443 290 447 C288 452 280 455 268 456 C254 457 242 453 236 448 C233 445 233 442 236 440 Z"/></clipPath>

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
  </g>`;
}

function cliffLayer(p: string, rand: Rand): string {
  let facets = '';
  for (let i = 0; i < 34; i++) {
    const x = 10 + rand() * 385;
    const y = 400 + rand() * 245;
    const w = 12 + rand() * 30;
    const h = 8 + rand() * 22;
    const lit = rand() > 0.45;
    const d = `M${num(x)} ${num(y)}l${num(w)} ${num(-3 - rand() * 4)}l${num(2 - w * 0.1)} ${num(h)}l${num(-w * 0.72)} ${num(h * 0.34)}l${num(-w * 0.34)} ${num(-h * 0.16)}Z`;
    const fill = lit ? `rgba(190,212,214,${num(0.08 + rand() * 0.1)})` : `rgba(5,10,28,${num(0.12 + rand() * 0.14)})`;
    facets += `<path d="${d}" fill="${fill}"/>`;
  }
  let cracks = '';
  for (let i = 0; i < 26; i++) {
    const x = 32 + rand() * 345;
    const y = 404 + rand() * 210;
    const d = `M${num(x)} ${num(y)}l${num(rand() * 6 - 3)} ${num(9 + rand() * 18)}l${num(rand() * 5 - 2)} ${num(8 + rand() * 16)}`;
    cracks += `<path d="${d}" fill="none" stroke="${rand() > 0.5 ? '#07112a' : '#c3e2e7'}" stroke-opacity="${num(0.16 + rand() * 0.24)}" stroke-width="${num(0.7 + rand() * 1.1)}" stroke-linecap="round"/>`;
  }
  let vines = '';
  for (let i = 0; i < 46; i++) {
    const t = rand();
    const x = 38 + t * 330;
    const y = 425 + Math.abs(t - 0.5) * 30 - rand() * 9;
    const len = 10 + rand() * 46;
    const bend = rand() * 16 - 8;
    const col = rand() > 0.5 ? `hsl(${num(118 + rand() * 26)} 46% ${num(24 + rand() * 15)}%)` : '#1b4d40';
    vines += `<path d="M${num(x)} ${num(y)}q${num(bend * 0.4)} ${num(len * 0.48)} ${num(bend)} ${num(len)}" fill="none" stroke="${col}" stroke-width="${num(1 + rand() * 2)}" stroke-linecap="round" opacity="0.86"/>`;
    if (rand() > 0.58) {
      vines += `<ellipse cx="${num(x + bend)}" cy="${num(y + len)}" rx="${num(2 + rand() * 2)}" ry="${num(1.1 + rand() * 1.2)}" fill="#75b760" opacity="0.86" transform="rotate(${num(rand() * 60 - 30)} ${num(x + bend)} ${num(y + len)})"/>`;
    }
  }
  return `<g class="cape-cliff">
    <path d="M29 405 C22 421 25 443 37 462 C48 481 66 499 84 519 C101 537 120 548 138 568 C153 584 164 607 178 625 C190 641 202 649 211 634 C222 613 231 592 247 575 C263 558 282 543 297 522 C315 500 337 482 355 456 C371 433 383 412 373 396 C347 376 299 370 230 371 C157 370 83 378 29 405 Z" fill="url(#${p}-cliff)"/>
    <g clip-path="url(#${p}-cliffClip)">
      <rect x="0" y="370" width="402" height="290" fill="url(#${p}-rockPat)"/>
      ${facets}
      ${cracks}
      <path d="M29 405 C90 436 196 462 373 396 L379 415 C300 470 150 500 28 442 Z" fill="rgba(9,19,41,0.32)"/>
      <path d="M128 462 C160 500 176 552 192 612" fill="none" stroke="rgba(207,231,230,0.16)" stroke-width="16" stroke-linecap="round"/>
      <path d="M276 452 C255 500 236 548 214 606" fill="none" stroke="rgba(206,232,232,0.12)" stroke-width="12" stroke-linecap="round"/>
      <rect x="0" y="410" width="402" height="250" fill="url(#${p}-cliffShade)"/>
      <rect x="0" y="370" width="402" height="290" fill="url(#${p}-cliffRim)"/>
      <g class="cape-sway cape-sway-b">${vines}</g>
    </g>
    <path d="M29 405 C22 421 25 443 37 462 C48 481 66 499 84 519" fill="none" stroke="rgba(197,224,228,0.28)" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
}

function turfLayer(p: string, rand: Rand): string {
  let patches = '';
  for (let i = 0; i < 26; i++) {
    const x = 42 + rand() * 322;
    const y = 358 + rand() * 86;
    const rx = 8 + rand() * 22;
    const ry = 2.5 + rand() * 6;
    const light = rand() > 0.5;
    patches += `<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(rx)}" ry="${num(ry)}" fill="${light ? '#e5ffa0' : '#0b5a4a'}" opacity="${num(light ? 0.12 + rand() * 0.1 : 0.1 + rand() * 0.1)}" transform="rotate(${num(rand() * 14 - 7)} ${num(x)} ${num(y)})"/>`;
  }
  let pebbles = '';
  for (let i = 0; i < 26; i++) {
    const x = 38 + rand() * 258;
    const y = 392 + rand() * 20;
    pebbles += `<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(1.1 + rand() * 2.3)}" ry="${num(0.6 + rand() * 1.1)}" fill="#e0c997" opacity="0.34"/>`;
  }
  return `<g class="cape-turf">
    <path d="M29 405 C43 388 64 380 88 376 C108 367 133 362 156 356 C181 348 206 344 233 347 C258 346 285 351 310 360 C336 365 359 375 373 392 C382 402 379 415 365 423 C343 435 313 438 287 441 C253 451 218 455 184 448 C152 455 112 452 83 442 C59 436 38 425 29 405 Z" fill="url(#${p}-turf)"/>
    <g clip-path="url(#${p}-turfClip)">
      <rect x="20" y="340" width="370" height="120" fill="url(#${p}-grassPat)" opacity="0.72"/>
      ${patches}
      <path d="M29 405 C43 388 64 380 88 376 C108 367 133 362 156 356 C181 348 206 344 233 347 C258 346 285 351 310 360 C336 365 359 375 373 392 L372 400 C354 381 330 371 309 367 C283 357 258 353 233 353 C206 350 183 354 158 362 C135 366 110 371 91 382 C68 387 47 395 34 410 Z" fill="#e9ffb0" opacity="0.34"/>
      <path d="M31 416 C62 408 96 402 127 393 C160 386 200 384 232 388 C254 387 274 385 296 383" fill="none" stroke="url(#${p}-trail)" stroke-width="10" stroke-linecap="round" opacity="0.92"/>
      <path d="M31 416 C62 408 96 402 127 393 C160 386 200 384 232 388 C254 387 274 385 296 383" fill="none" stroke="#e3cf9e" stroke-width="6.4" stroke-linecap="round" opacity="0.66"/>
      ${pebbles}
      <rect x="20" y="384" width="370" height="80" fill="url(#${p}-turfShade)"/>
    </g>
    <path d="M30 406 C44 389 65 381 89 377 C109 368 134 363 157 357 C182 349 207 345 234 348 C259 347 286 352 311 361 C337 366 359 376 373 393" fill="none" stroke="rgba(236,255,180,0.72)" stroke-width="2.4" stroke-linecap="round"/>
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
    blobs += `<ellipse cx="${num(bx)}" cy="${num(by)}" rx="${num(br * 1.25)}" ry="${num(br)}" fill="url(#${p}-${grad})"/>`;
  }
  let lights = '';
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 0.72;
    const bx = cx + Math.cos(a) * rx * d - rx * 0.1;
    const by = cy + Math.sin(a) * ry * d - ry * 0.12;
    lights += `<ellipse cx="${num(bx)}" cy="${num(by)}" rx="${num(1.6 + rand() * 2.6)}" ry="${num(0.9 + rand() * 1.4)}" fill="${rand() > 0.5 ? '#d8ffa0' : '#f5ffd0'}" opacity="${num(0.24 + rand() * 0.3)}"/>`;
  }
  for (let i = 0; i < 4; i++) {
    const bx = cx + (rand() * 2 - 1) * rx * 0.6;
    const by = cy + (rand() * 2 - 1) * ry * 0.5;
    lights += `<circle cx="${num(bx)}" cy="${num(by)}" r="${num(1.4 + rand())}" fill="${i % 2 ? '#fff3b5' : '#ffe4f0'}" opacity="0.85"/>`;
  }
  return `<g class="cape-foliage" style="animation-delay:${num(delay)}s">
    <ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}" fill="url(#${p}-${grad})" opacity="0.9"/>
    ${blobs}
    ${lights}
  </g>`;
}

function treeLayer(p: string, rand: Rand): string {
  return `<g class="cape-tree">
    <ellipse cx="72" cy="390" rx="35" ry="8" fill="rgba(7,38,40,0.42)"/>
    <path d="M54 390 Q62 379 65 360 Q67 387 58 396 Z" fill="#3f2d39"/>
    <path d="M80 390 Q78 378 76 361 Q88 379 87 393 Z" fill="#3f2d39"/>
    <path d="M62 390 C64 370 64 349 69 330 C72 318 68 307 60 296 C68 300 75 306 78 315 C77 337 78 360 81 387 Z" fill="url(#${p}-trunk)"/>
    <path d="M68 385 C69 359 70 340 73 321" fill="none" stroke="rgba(242,196,128,0.55)" stroke-width="1.6" stroke-linecap="round"/>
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
    [368, 397, 49, 1],
    [301, 390, 55, 0],
    [44, 390, 36, 1],
  ];
  for (let i = 0; i < 8; i++) pinesDef.push([306 + i * 8.6 + rand() * 4, 384 + rand() * 8, 34 + rand() * 32, i % 2]);
  for (const [x, y, h, v] of pinesDef) pines += pine(p, x, y, h, v);

  let bushes = '';
  const bushDef: [number, number, number][] = [
    [108, 396, 10],
    [236, 402, 8],
    [308, 398, 10],
    [87, 425, 9],
    [328, 414, 12],
    [203, 386, 7],
    [58, 407, 8],
    [279, 398, 7],
  ];
  for (const [bx, by, br] of bushDef) {
    let blobs = '';
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * br;
      const ex = bx + Math.cos(a) * d;
      const ey = by + Math.sin(a) * d * 0.58;
      const col = `hsl(${num(128 + rand() * 24)} 46% ${num(22 + rand() * 19)}%)`;
      blobs += `<ellipse cx="${num(ex)}" cy="${num(ey)}" rx="${num(2 + rand() * 2.6)}" ry="${num(1.3 + rand() * 1.8)}" fill="${col}" opacity="0.92"/>`;
    }
    let dots = '';
    for (let i = 0; i < 4; i++) {
      dots += `<circle cx="${num(bx + (rand() * 2 - 1) * br * 0.65)}" cy="${num(by - rand() * br * 0.4)}" r="1.2" fill="${i % 2 ? '#ffd1df' : '#fff2a4'}" opacity="0.9"/>`;
    }
    bushes += `<g class="cape-foliage cape-foliage-small" style="animation-delay:${num(-rand() * 4)}s">${blobs}${dots}</g>`;
  }
  return `<g class="cape-pines">${pines}</g>${bushes}`;
}

// ------------------------------------------------------------------ water

function waterLayer(p: string, rand: Rand): string {
  const lake =
    'M94 419 C94 411 105 405 118 403 C132 401 148 402 160 401 C171 400 180 391 192 391 C203 391 210 397 221 400 C232 402 243 403 248 410 C251 415 247 421 238 426 C230 432 218 439 203 443 C185 448 162 449 144 445 C125 441 108 435 100 428 C96 425 94 423 94 419 Z';
  const stream =
    'M222 408 C236 410 249 416 261 422 C271 427 282 431 292 436 L282 451 C268 445 254 440 241 436 C230 433 218 430 208 426 Z';
  const fall =
    'M238 444 C250 438 270 438 282 446 C282 482 276 522 266 560 C259 588 248 612 236 630 C227 614 221 590 219 564 C218 520 224 478 238 444 Z';
  const pool =
    'M236 440 C244 436 262 435 274 438 C282 440 288 443 290 447 C288 452 280 455 268 456 C254 457 242 453 236 448 C233 445 233 442 236 440 Z';

  let wavesA = '';
  let wavesB = '';
  let glints = '';
  for (let i = 0; i < 30; i++) {
    const x = 102 + rand() * 140;
    const y = 397 + rand() * 48;
    if (!insideLake(x, y)) continue;
    const w = 5 + rand() * 7;
    const amp = 1.4 + rand() * 1.2;
    const light = rand() > 0.35;
    const d = `M${num(x)} ${num(y)}q${num(w * 0.5)} ${num(-amp)} ${num(w)} 0q${num(w * 0.5)} ${num(amp)} ${num(w)} 0`;
    const col = light ? 'rgba(244,255,255,0.66)' : 'rgba(10,72,90,0.46)';
    const op = num(light ? 0.5 + rand() * 0.3 : 0.36 + rand() * 0.22);
    const sw = num(1 + rand() * 0.8);
    const el = `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}"/>`;
    if (i % 2 === 0) wavesA += el;
    else wavesB += el;
  }
  for (let i = 0; i < 22; i++) {
    const x = 106 + rand() * 126;
    const y = 399 + rand() * 40;
    if (!insideLake(x, y)) continue;
    const len = 4 + rand() * 9;
    glints += `<path d="M${num(x)} ${num(y)}h${num(len)}" stroke="#ffffff" stroke-width="${num(1 + rand() * 0.7)}" stroke-linecap="round" opacity="${num(0.45 + rand() * 0.4)}"/>`;
  }

  const pads: [number, number, number][] = [
    [128, 420, 7],
    [152, 409, 5.5],
    [195, 404, 5],
    [205, 433, 6.5],
    [170, 438, 5.5],
  ];
  let lilies = '';
  for (const [lx, ly, lr] of pads) {
    lilies += `<ellipse cx="${num(lx + 1)}" cy="${num(ly + 1.6)}" rx="${num(lr * 1.15)}" ry="${num(lr * 0.6)}" fill="rgba(8,66,74,0.3)"/>`;
    lilies += `<ellipse cx="${num(lx)}" cy="${num(ly)}" rx="${num(lr)}" ry="${num(lr * 0.52)}" fill="#3d8a4f" transform="rotate(-7 ${num(lx)} ${num(ly)})"/>`;
    lilies += `<path d="M${num(lx)} ${num(ly)}l${num(lr * 0.9)} ${num(-lr * 0.22)}l${num(-lr * 0.34)} ${num(lr * 0.26)}Z" fill="#a6e37e" opacity="0.72"/>`;
  }
  for (const [lx, ly] of [
    [152, 408],
    [205, 432],
  ]) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      lilies += `<ellipse cx="${num(lx + Math.cos(a) * 2.4)}" cy="${num(ly - 1 + Math.sin(a) * 1.5)}" rx="2" ry="1.2" fill="${i % 2 ? '#ffe4f0' : '#fff7fc'}" opacity="0.95" transform="rotate(${num(a * 57.3)} ${num(lx + Math.cos(a) * 2.4)} ${num(ly - 1 + Math.sin(a) * 1.5)})"/>`;
    }
    lilies += `<ellipse cx="${lx}" cy="${ly - 1}" rx="1.5" ry="1.2" fill="#ffd15c"/>`;
  }

  let reeds = '';
  for (let i = 0; i < 12; i++) {
    const x = 96 + rand() * 12;
    const y = 423 + rand() * 10;
    const h = 9 + rand() * 10;
    reeds += `<path d="M${num(x)} ${num(y)}q${num(rand() * 5 - 2.5)} ${num(-h * 0.5)} ${num(rand() * 4 - 2)} ${num(-h)}" fill="none" stroke="#2c7660" stroke-width="1.15" stroke-linecap="round" opacity="0.86"/>`;
    if (rand() > 0.55) reeds += `<ellipse cx="${num(x)}" cy="${num(y - h)}" rx="1.6" ry="3.5" fill="#6b4b3a" opacity="0.92"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const x = 150 + rand() * 36;
    const y = 447 + rand() * 4;
    const h = 8 + rand() * 9;
    reeds += `<path d="M${num(x)} ${num(y)}q${num(rand() * 4 - 2)} ${num(-h * 0.5)} ${num(rand() * 3 - 1.5)} ${num(-h)}" fill="none" stroke="#2c7660" stroke-width="1.05" stroke-linecap="round" opacity="0.84"/>`;
  }

  let streamLines = '';
  for (let i = 0; i < 5; i++) {
    const off = i * 4.4;
    const d = `M${num(218 + off * 0.5)} ${num(411 + off * 0.9)}C${num(240 + off * 0.4)} ${num(416 + off * 0.8)} ${num(262 + off * 0.25)} ${num(423 + off * 0.6)} ${num(288 - off * 0.3)} ${num(438 + off * 0.5)}`;
    streamLines += `<path class="cape-flow" d="${d}" fill="none" stroke="${i % 2 ? 'rgba(244,255,255,0.8)' : 'rgba(15,84,100,0.42)'}" stroke-width="${num(1.2 + (i % 2 ? 0.6 : 0.2))}" stroke-linecap="round" stroke-dasharray="${i % 2 ? '8 12' : '5 15'}" opacity="${i % 2 ? 0.8 : 0.55}" style="animation-duration:${num(1.6 + i * 0.28)}s;animation-delay:${num(-i * 0.4)}s"/>`;
  }

  let fallA = '';
  let fallB = '';
  for (let i = 0; i < 26; i++) {
    const x = 224 + rand() * 54;
    const y0 = 446 + rand() * 22;
    const y1 = 540 + rand() * 88;
    const bend = rand() * 10 - 5;
    const d = `M${num(x)} ${num(y0)}C${num(x + bend * 0.5)} ${num(y0 + 44)} ${num(x + bend)} ${num(y1 - 44)} ${num(x + bend * 0.4)} ${num(y1)}`;
    const el = `<path d="${d}" fill="none" stroke="rgba(247,255,255,0.62)" stroke-width="${num(0.8 + rand() * 1.6)}" stroke-linecap="round" stroke-dasharray="8 16" opacity="${num(0.3 + rand() * 0.45)}"/>`;
    if (i % 2 === 0) fallA += el;
    else fallB += el;
  }

  return `<g class="cape-water">
    <g class="cape-lake">
      <path d="${lake}" fill="none" stroke="#214f45" stroke-width="8" stroke-linejoin="round" opacity="0.9"/>
      <path d="${stream}" fill="none" stroke="#214f45" stroke-width="7.5" stroke-linejoin="round" opacity="0.9"/>
      <path d="${stream}" fill="url(#${p}-stream)"/>
      <path d="${lake}" fill="url(#${p}-lake)"/>
      <g clip-path="url(#${p}-lakeClip)">
        <ellipse cx="148" cy="402" rx="40" ry="9" fill="rgba(7,58,76,0.32)"/>
        <ellipse cx="202" cy="404" rx="34" ry="8" fill="rgba(8,66,80,0.24)"/>
        <ellipse cx="158" cy="432" rx="50" ry="10" fill="rgba(196,250,240,0.2)"/>
        <path d="M118 414 Q146 396 186 395 Q162 404 142 419 Q126 426 118 414 Z" fill="rgba(12,70,84,0.24)"/>
        <path d="M176 428 Q200 420 236 424 Q216 435 190 439 Q172 437 176 428 Z" fill="rgba(224,255,250,0.2)"/>
        <path d="${lake}" fill="none" stroke="rgba(234,255,255,0.42)" stroke-width="3"/>
        <g class="cape-waves cape-waves-a">${wavesA}</g>
        <g class="cape-waves cape-waves-b">${wavesB}</g>
        <g class="cape-glints">${glints}</g>
      </g>
      ${lilies}
      <g class="cape-sway cape-sway-a">${reeds}</g>
    </g>
    <g class="cape-stream">
      <g clip-path="url(#${p}-streamClip)">${streamLines}</g>
      <path d="M225 411 Q238 414 250 421" fill="none" stroke="rgba(244,255,255,0.72)" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
    </g>
    <g class="cape-waterfall">
      <path d="M236 448 C242 453 254 456 268 456 C280 456 290 452 292 447" fill="none" stroke="#214f45" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
      <path d="${pool}" fill="url(#${p}-pool)"/>
      <g clip-path="url(#${p}-poolClip)">
        <path d="M239 443 q14 7 32 4 q10 -2 15 -6" fill="none" stroke="#f2ffff" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>
        <ellipse cx="264" cy="444" rx="18" ry="4" fill="rgba(246,255,255,0.4)"/>
      </g>
      <path d="${fall}" fill="url(#${p}-fall)"/>
      <g clip-path="url(#${p}-fallClip)">
        <path d="M238 444 C246 440 252 440 254 441 C248 500 240 566 230 610 L219 564 C218 520 224 478 238 444 Z" fill="rgba(32,120,160,0.28)"/>
        <path d="M258 442 C266 440 274 442 280 447 C278 490 272 528 263 562 C256 590 246 612 236 628 C239 584 243 520 250 470 Z" fill="rgba(12,84,124,0.24)"/>
        <g class="cape-fall-a">${fallA}</g>
        <g class="cape-fall-b">${fallB}</g>
      </g>
      <path d="M238 445 C250 439 270 439 281 446" fill="none" stroke="#f4ffff" stroke-width="2.6" stroke-linecap="round" opacity="0.86"/>
      <g class="cape-mist">
        <ellipse cx="244" cy="634" rx="58" ry="18" fill="url(#${p}-mist)"/>
        <ellipse cx="222" cy="640" rx="34" ry="11" fill="url(#${p}-mist)" opacity="0.8"/>
        <ellipse cx="266" cy="646" rx="38" ry="12" fill="url(#${p}-mist)" opacity="0.7"/>
      </g>
    </g>
  </g>`;
}

// ------------------------------------------------------------------ buildings

interface BuildingArt {
  ruined: string;
  restored: string;
}

function bridgeArt(p: string): BuildingArt {
  const x0 = 27;
  const y0 = 421;
  const x1 = 75;
  const y1 = 409;
  const arch = `M${x0} ${y0} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - 17} ${x1} ${y1}`;
  const archRail = `M${x0} ${y0 - 10} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - 27} ${x1} ${y1 - 10}`;
  let planks = '';
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const mx = (1 - t) * x0 + t * x1;
    const my = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.min(y0, y1) - 17) + t * t * y1;
    planks += `<path d="M${num(mx - 1)} ${num(my - 4)}l2 8" fill="none" stroke="#4a362c" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>`;
  }
  return {
    ruined: `<g>
      <path d="M${x0 + 3} ${y0 + 2}l7 -2l2 11l-8 2Z" fill="#5a4b4d"/>
      <path d="M${x1 - 9} ${y1}l8 -2l1 10l-8 1Z" fill="#5a4b4d"/>
      <path d="M${x0 + 8} ${y0 + 3}q14 18 22 9q7 -7 12 6" fill="none" stroke="#7c6144" stroke-width="1.8" stroke-linecap="round" opacity="0.9"/>
      <path d="M${x0 + 12} ${y0 + 12}l14 5l6 -8" fill="none" stroke="#8f6945" stroke-width="3.4" stroke-linecap="round" opacity="0.85"/>
      <ellipse cx="42" cy="432" rx="9" ry="2.6" fill="#6a7380" opacity="0.6"/>
      <ellipse cx="60" cy="430" rx="5" ry="1.8" fill="#6a7380" opacity="0.55"/>
    </g>`,
    restored: `<g>
      <ellipse cx="51" cy="424" rx="32" ry="4" fill="rgba(6,34,36,0.34)"/>
      <path d="${arch}" fill="none" stroke="#382a32" stroke-width="9" stroke-linecap="round" opacity="0.96"/>
      <path d="${arch}" fill="none" stroke="url(#${p}-wood)" stroke-width="6" stroke-linecap="round"/>
      ${planks}
      <path d="${archRail}" fill="none" stroke="#bf9b62" stroke-width="2" stroke-linecap="round" opacity="0.94"/>
      <g stroke="#49343a" stroke-width="2.2" stroke-linecap="round">
        <path d="M${x0} ${y0 - 10}v11"/>
        <path d="M${x0 + 15} ${y0 - 22}v11"/>
        <path d="M${x0 + 33} ${y0 - 26}v11"/>
        <path d="M${x1} ${y1 - 10}v11"/>
      </g>
      <path d="M${x0 + 30} ${y0 - 24}h6v9h-6Z" fill="#d6b05e"/>
      <path d="M${x0 + 31} ${y0 - 22}h4v7h-4Z" fill="#ffe5a0"/>
      <circle cx="${x0 + 33}" cy="${y0 - 18}" r="15" fill="url(#${p}-warmGlow)" class="cape-lantern"/>
    </g>`,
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

function lighthouseArt(p: string): BuildingArt {
  const bx = 339;
  const by = 386;
  return {
    ruined: `<g>
      <path d="M${bx - 15} ${by}l4 -35l8 -5l7 5l5 35l-9 -2l-2 5l-8 -5l-5 3Z" fill="url(#${p}-stoneDark)"/>
      <path d="M${bx - 4} ${by - 31}l5 14l-2 10M${bx + 4} ${by - 26}l-3 13" fill="none" stroke="#1b2238" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
      <path d="M${bx + 2} ${by - 42}l6 -2l3 9l-8 2Z" fill="#4c566b"/>
      <ellipse cx="${bx + 12}" cy="${by + 2}" rx="8" ry="3" fill="#6f6d78" opacity="0.7" transform="rotate(15 ${bx + 12} ${by + 2})"/>
      <ellipse cx="${bx - 12}" cy="${by + 2}" rx="6" ry="2.5" fill="#575d70" opacity="0.7" transform="rotate(-15 ${bx - 12} ${by + 2})"/>
      <path d="M${bx - 9} ${by - 30}q4 2 8 -1" fill="none" stroke="#5c8f66" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
    </g>`,
    restored: `<g>
      <ellipse cx="${bx}" cy="${by + 2}" rx="20" ry="5" fill="rgba(8,40,44,0.4)"/>
      <path d="M${bx - 15} ${by}L${bx - 10} ${by - 55}L${bx + 10} ${by - 55}L${bx + 15} ${by}Z" fill="url(#${p}-tower)"/>
      <path d="M${bx - 14} ${by - 20}h29l1 9h-31Z" fill="#b24f4c" opacity="0.88"/>
      <path d="M${bx - 12} ${by - 43}h24l2 8h-28Z" fill="#2f8c8b" opacity="0.88"/>
      <g fill="none" stroke="rgba(120,92,72,0.4)" stroke-width="0.9">
        <path d="M${bx - 12.6} ${by - 34}h25.2M${bx - 13.2} ${by - 28}h26.4M${bx - 14} ${by - 10}h28M${bx - 14.5} ${by - 4}h29"/>
      </g>
      <path d="M${bx - 4} ${by - 1}v-13q4 -4 8 0v13Z" fill="#5c4037"/>
      <path d="M${bx - 1} ${by - 13}q1 -1 2 0v12h-2Z" fill="#f7d17a"/>
      <path d="M${bx - 3} ${by - 34}h6v8h-6Z" fill="#ffe6a0"/>
      <path d="M${bx} ${by - 34}v8" fill="none" stroke="#8f764e" stroke-width="0.8"/>
      <path d="M${bx - 12} ${by - 60}l8 -2l1 5l-8 2Z" fill="#345f67"/>
      <path d="M${bx + 4} ${by - 62}l8 2l-1 5l-8 -2Z" fill="#345f67"/>
      <path d="M${bx - 10} ${by - 74}h20v14h-20Z" fill="#ffe6a0"/>
      <path d="M${bx - 4} ${by - 74}v14M${bx + 4} ${by - 74}v14M${bx - 10} ${by - 67}h20" fill="none" stroke="#7b613b" stroke-width="1.1"/>
      <path d="M${bx - 12} ${by - 74}Q${bx} ${by - 96} ${bx + 12} ${by - 74}Z" fill="#1f5b6a"/>
      <path d="M${bx - 12} ${by - 74}Q${bx} ${by - 96} ${bx + 12} ${by - 74}" fill="none" stroke="#63b5b2" stroke-width="1.3" opacity="0.85"/>
      <path d="M${bx} ${by - 91}v-6" fill="none" stroke="#714b3c" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="${bx}" cy="${by - 98}" r="2.4" fill="#ffd56e"/>
      <g class="cape-beam-wrap">
        <path class="cape-beam-l" d="M${bx - 10} ${by - 70}L${bx - 128} ${by - 110}L${bx - 120} ${by - 86}L${bx - 10} ${by - 64}Z" fill="url(#${p}-beam)"/>
        <path class="cape-beam-r" d="M${bx + 10} ${by - 70}L${bx + 112} ${by - 106}L${bx + 106} ${by - 84}L${bx + 10} ${by - 64}Z" fill="url(#${p}-beam)" opacity="0.45"/>
      </g>
      <circle cx="${bx}" cy="${by - 67}" r="34" fill="url(#${p}-warmGlow)" class="cape-lantern"/>
      <g fill="none" stroke="#365d62" stroke-width="1" stroke-linecap="round">
        <path d="M${bx - 11} ${by - 59}v5M${bx - 5.5} ${by - 59}v5M${bx} ${by - 59}v5M${bx + 5.5} ${by - 59}v5M${bx + 11} ${by - 59}v5"/>
      </g>
    </g>`,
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
      <circle cx="${cx}" cy="${by - 25}" r="42" fill="url(#${p}-heartGlow)" class="cape-heart-glow"/>
      <g transform="translate(${cx} ${by - 25})">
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

function buildingsLayer(p: string, restored: number, fresh: number): string {
  let html = '';
  BUILDINGS.forEach((make, i) => {
    const art = make(p);
    const built = i < restored;
    const isFresh = built && i === fresh;
    const cls = isFresh ? 'cape-building is-built is-fresh' : built ? 'cape-building is-built' : 'cape-building is-locked';
    html += `<g class="${cls}" data-building="${i}">
      <g class="b-ruined">${art.ruined}</g>
      <g class="b-restored">${art.restored}</g>
    </g>`;
  });
  if (fresh >= 0 && fresh < ANCHORS.length) {
    const [ax, ay] = ANCHORS[fresh]!;
    let sparks = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const r = 20 + (i % 4) * 9;
      sparks += spark(p, ax + Math.cos(a) * r, ay + Math.sin(a) * r * 0.72, 1.2 + (i % 3) * 0.6, i % 2 ? '#fff5b5' : '#e1fff1', 'cape-burst-spark');
    }
    html += `<g class="cape-fresh-burst">
      <circle cx="${ax}" cy="${ay}" r="46" fill="url(#${p}-freshGlow)"/>
      <circle cx="${ax}" cy="${ay}" r="26" fill="none" stroke="rgba(255,240,170,0.8)" stroke-width="2.5" class="cape-burst-ring"/>
      ${sparks}
    </g>`;
  }
  return html;
}

// ------------------------------------------------------------------ ground details & fireflies

function groundDetails(p: string, rand: Rand): string {
  let grass = '';
  for (let i = 0; i < 78; i++) {
    const x = 34 + rand() * 332;
    const y = 360 + rand() * 86;
    if (x > 96 && x < 296 && y > 390) continue;
    if (x > 40 && x < 130 && y < 356) continue;
    const s = 0.7 + rand() * 0.7;
    const col = rand() > 0.5 ? '#d8f78b' : '#1c6d51';
    grass += tuft(p, x, y, s, col, rand() * 16 - 8);
  }
  let flowers = '';
  const flowerDefs = ['flA', 'flB', 'flC'];
  for (let i = 0; i < 54; i++) {
    const x = 44 + rand() * 310;
    const y = 368 + rand() * 66;
    if (x > 94 && x < 298 && y > 388) continue;
    if (x > 38 && x < 126 && y < 352) continue;
    if (x > 300 && y > 386) continue;
    const id = flowerDefs[i % 3]!;
    const s = 0.85 + rand() * 0.45;
    flowers += `<use href="#${p}-${id}" transform="translate(${num(x)} ${num(y)}) scale(${num(s)})"/>`;
  }
  const rocks: [number, number, number, number][] = [
    [49, 423, 7, 5],
    [96, 441, 8, 5],
    [316, 438, 8, 5],
    [344, 414, 10, 6],
    [76, 434, 6, 4],
  ];
  let rockHtml = '';
  for (const [rx, ry, rw, rh] of rocks) {
    rockHtml += `<path d="M${rx - rw} ${ry}l${num(rw * 0.4)} ${-rh}l${rw} ${num(-rh * 0.25)}l${num(rw * 0.7)} ${num(rh * 0.8)}l${num(-rw * 0.55)} ${num(rh * 0.6)}Z" fill="#7f888d"/>
      <path d="M${rx - rw} ${ry}l${num(rw * 0.4)} ${-rh}l${num(rw * 0.2)} ${num(rh * 0.7)}Z" fill="rgba(239,255,227,0.52)"/>`;
  }
  return `<g class="cape-ground">${grass}${flowers}${rockHtml}</g>`;
}

function fireflies(p: string): string {
  const pts: [number, number, number, number, number][] = [
    [74, 452, -13, -18, 5.2],
    [142, 385, 16, -9, 6.1],
    [278, 439, -10, -24, 4.6],
    [335, 404, 12, -15, 5.8],
    [181, 473, -15, -13, 6.5],
    [302, 351, 9, -21, 5.1],
    [112, 444, 14, -16, 5.6],
    [247, 466, -12, -20, 4.9],
  ];
  let html = '';
  for (let i = 0; i < pts.length; i++) {
    const [x, y, fx, fy, ft] = pts[i]!;
    html += `<g class="cape-firefly" style="--fx:${fx}px;--fy:${fy}px;animation-duration:${ft}s;animation-delay:${num(-i * 0.9)}s">
      <circle cx="${x}" cy="${y}" r="6.5" fill="#fff6a4" opacity="0.16"/>
      <circle cx="${x}" cy="${y}" r="2" fill="#fffbe0"/>
    </g>`;
  }
  return `<g class="cape-layer cape-fireflies">${html}</g>`;
}

function foreground(p: string, rand: Rand): string {
  let motes = '';
  for (let i = 0; i < 10; i++) {
    motes += spark(p, 30 + rand() * 342, 560 + rand() * 190, 0.8 + rand() * 1.2, i % 2 ? '#fff6c8' : '#d9fff0', i % 3 === 0 ? 'cape-twinkle cape-twinkle-late' : 'cape-twinkle');
  }
  return `<g class="cape-layer cape-foreground">${motes}</g>`;
}

// ------------------------------------------------------------------ scene assembly

function sceneMarkup(p: string, restored: number, fresh: number, fox = false, guardian = false): string {
  const rand = seeded(48271);
  return `${defs(p)}
    <g class="cape-root">
      ${sky(p, rand)}
      ${cloudsBack(p)}
      ${farLayer(p)}
      ${satellite(p)}
      <g class="cape-layer cape-isle">
        ${cliffLayer(p, rand)}
        ${turfLayer(p, rand)}
        ${pinesAndBushes(p, rand)}
        ${treeLayer(p, rand)}
        ${groundDetails(p, rand)}
        ${waterLayer(p, rand)}
        ${buildingsLayer(p, restored, fresh)}
        ${guardian ? guardianCapeMarkup(p) : ''}
        ${fox ? foxCapeMarkup(p) : ''}
      </g>
      ${cloudsFront(p)}
      ${fireflies(p)}
      ${foreground(p, rand)}
    </g>`;
}

export function paintCape(restored = 0, fresh = -1, fox = false, guardian = false): void {
  const art = document.querySelector<SVGSVGElement>('.menu-art');
  if (!art) return;
  const key = `${restored}:${fresh}:${fox ? 1 : 0}:${guardian ? 1 : 0}`;
  if (key === menuKey && art.childNodes.length > 0) return;
  menuKey = key;
  const p = `ck${++instanceSeq}`;
  art.innerHTML = sceneMarkup(p, restored, fresh, fox, guardian);
}

export function paintIslandPreview(host: HTMLElement, restored: number, fresh = -1): void {
  const p = `cp${++instanceSeq}`;
  host.innerHTML = `<svg class="cape-preview" viewBox="0 255 402 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sceneMarkup(p, restored, fresh, false, false)}</svg>`;
}
