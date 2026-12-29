// Полная процедурная иллюстрация Изумрудного мыса и шести его построек.
type C2D = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;

let menuKey = '';

const ANCHORS: [number, number][] = [
  [55, 414],
  [198, 397],
  [340, 342],
  [151, 368],
  [222, 382],
  [279, 352],
];

function randOf(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fillP(c: C2D, d: string, paint: Paint, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = paint;
  c.fill(new Path2D(d));
  c.restore();
}

function strokeP(c: C2D, d: string, paint: Paint, width: number, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.strokeStyle = paint;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke(new Path2D(d));
  c.restore();
}

function oval(c: C2D, x: number, y: number, rx: number, ry: number, paint: Paint, rot = 0, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = paint;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function grad(c: C2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [t, color] of stops) g.addColorStop(t, color);
  return g;
}

function radial(c: C2D, x: number, y: number, r: number, stops: [number, string][]): CanvasGradient {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, color] of stops) g.addColorStop(t, color);
  return g;
}

function glow(c: C2D, x: number, y: number, r: number, color: string, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = radial(c, x, y, r, [
    [0, color],
    [0.35, color.length === 9 ? `${color.slice(0, 7)}88` : color],
    [1, color.length === 9 ? `${color.slice(0, 7)}00` : 'rgba(0,0,0,0)'],
  ]);
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function sparkle(c: C2D, x: number, y: number, r: number, color: string, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
  c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
  c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
  c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
  c.fill();
  c.restore();
}

function paintBackground(c: C2D, rand: () => number): void {
  c.fillStyle = grad(c, 0, 0, 0, 874, [
    [0, '#082d55'],
    [0.18, '#0e567c'],
    [0.37, '#1b8e9e'],
    [0.55, '#78c9b6'],
    [0.76, '#e3d8ac'],
    [1, '#f5d8a4'],
  ]);
  c.fillRect(0, 0, 402, 874);
  glow(c, 334, 132, 150, 'rgba(255,240,176,0.72)');
  glow(c, 334, 132, 76, 'rgba(255,250,215,0.52)');
  for (let i = 0; i < 46; i++) {
    const x = rand() * 402;
    const y = rand() * 250;
    oval(c, x, y, 0.6 + rand() * 0.9, 0.6 + rand() * 0.9, '#f5ffff', 0, 0.25 + rand() * 0.35);
  }
  fillP(
    c,
    'M-20 354 L30 292 L64 322 L104 270 L144 318 L180 286 L212 315 L250 262 L294 316 L330 284 L372 334 L422 286 L422 420 L-20 420 Z',
    grad(c, 0, 270, 0, 420, [
      [0, 'rgba(91,174,191,0.14)'],
      [0.6, 'rgba(119,199,196,0.36)'],
      [1, 'rgba(214,239,220,0.07)'],
    ]),
  );
  fillP(
    c,
    'M-20 392 L36 338 L76 362 L118 316 L166 350 L204 328 L246 358 L286 318 L330 352 L374 326 L422 360 L422 470 L-20 470 Z',
    grad(c, 0, 310, 0, 470, [
      [0, 'rgba(79,158,185,0.13)'],
      [0.55, 'rgba(128,210,201,0.34)'],
      [1, 'rgba(231,247,227,0.04)'],
    ]),
  );
  const farIsle = (x: number, y: number, s: number, alpha: number): void => {
    fillP(
      c,
      `M${x - 40 * s} ${y} Q${x - 10 * s} ${y - 18 * s} ${x + 34 * s} ${y - 9 * s} Q${x + 18 * s} ${y + 14 * s} ${x - 4 * s} ${y + 32 * s} Q${x - 22 * s} ${y + 14 * s} ${x - 40 * s} ${y} Z`,
      '#3c7890',
      alpha,
    );
    fillP(
      c,
      `M${x - 40 * s} ${y} Q${x - 8 * s} ${y - 20 * s} ${x + 34 * s} ${y - 9 * s} Q${x + 4 * s} ${y - 2 * s} ${x - 15 * s} ${y + 4 * s} Z`,
      '#6db692',
      alpha,
    );
    fillP(
      c,
      `M${x - 24 * s} ${y - 4 * s} l${5 * s} ${-15 * s} l${5 * s} ${11 * s} l${7 * s} ${-13 * s} l${4 * s} ${16 * s} Z`,
      '#4c997f',
      alpha,
    );
  };
  farIsle(320, 258, 1.05, 0.6);
  farIsle(68, 284, 0.72, 0.46);
  for (const [bx, by, bs] of [
    [154, 252, 1],
    [238, 221, 0.8],
    [262, 237, 0.7],
  ]) {
    strokeP(
      c,
      `M${bx - 8 * bs} ${by} q${4 * bs} ${-5 * bs} ${8 * bs} 0 q${4 * bs} ${-5 * bs} ${8 * bs} 0`,
      '#f3fff2',
      1.4,
      0.62,
    );
  }
  for (let i = 0; i < 80; i++) {
    const x = rand() * 430 - 14;
    const y = 306 + rand() * 190;
    const r = 16 + rand() * 54;
    oval(c, x, y, r * 1.3, r * 0.42, 'rgba(232,252,250,0.10)', rand() * 0.12);
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * 402;
    const y = 490 + rand() * 210;
    oval(c, x, y, 30 + rand() * 54, 8 + rand() * 17, 'rgba(239,255,251,0.15)', 0, 0.5);
  }
}

function paintSatellite(c: C2D, rand: () => number): void {
  const rock =
    'M-12 426 C-6 417 9 414 25 418 C36 421 43 428 41 437 C38 451 33 462 25 472 C18 482 10 481 3 471 C-3 460 -8 446 -12 426 Z';
  fillP(c, rock, grad(c, 0, 416, 20, 484, [[0, '#6b6d7a'], [0.42, '#3c4560'], [1, '#19203b']]));
  c.save();
  c.clip(new Path2D(rock));
  for (let i = 0; i < 22; i++) {
    const x = -10 + rand() * 50;
    const y = 426 + rand() * 50;
    fillP(
      c,
      `M${x} ${y} l${6 + rand() * 7} -4 l${5 + rand() * 6} ${6 + rand() * 6} l-${7 + rand() * 5} ${5 + rand() * 5} Z`,
      rand() > 0.5 ? 'rgba(166,183,188,0.18)' : 'rgba(6,18,38,0.24)',
    );
  }
  c.restore();
  fillP(
    c,
    'M-12 426 C0 417 26 414 43 428 C40 436 25 434 12 431 C3 430 -5 433 -10 437 Z',
    grad(c, 0, 414, 0, 438, [[0, '#b8e174'], [0.55, '#52a55e'], [1, '#1a6d55']]),
  );
  for (let i = 0; i < 34; i++) {
    const x = -7 + rand() * 44;
    const y = 423 + rand() * 7;
    strokeP(c, `M${x} ${y} q1 -4 -2 -${4 + rand() * 6}`, rand() > 0.5 ? '#d8f78b' : '#1c6d51', 0.8, 0.7);
  }
}

function paintIsland(c: C2D, rand: () => number): void {
  const cliff =
    'M29 405 C22 421 25 443 37 462 C48 481 66 499 84 519 C101 537 120 548 138 568 C153 584 164 607 178 625 C190 641 202 649 211 634 C222 613 231 592 247 575 C263 558 282 543 297 522 C315 500 337 482 355 456 C371 433 383 412 373 396 C347 376 299 370 230 371 C157 370 83 378 29 405 Z';
  fillP(c, cliff, grad(c, 28, 390, 250, 655, [[0, '#647184'], [0.26, '#45516d'], [0.58, '#2c3453'], [1, '#161a35']]));
  c.save();
  c.clip(new Path2D(cliff));
  for (let i = 0; i < 220; i++) {
    const x = 10 + rand() * 385;
    const y = 400 + rand() * 245;
    const w = 10 + rand() * 30;
    const h = 7 + rand() * 23;
    const lit = y < 470 ? 0.18 : 0.1;
    const d = `M${x} ${y} l${w} ${-3 - rand() * 4} l${2 - w * 0.1} ${h} l-${w * 0.72} ${h * 0.34} l-${w * 0.34} -${h * 0.16} Z`;
    fillP(c, d, rand() > 0.45 ? `rgba(173,193,195,${lit})` : `rgba(5,12,30,${0.12 + rand() * 0.15})`);
  }
  for (let i = 0; i < 74; i++) {
    const x = 28 + rand() * 350;
    const y = 410 + rand() * 210;
    strokeP(
      c,
      `M${x} ${y} l${rand() * 6 - 3} ${9 + rand() * 18} l${rand() * 5 - 2} ${8 + rand() * 16}`,
      rand() > 0.5 ? 'rgba(7,17,36,0.38)' : 'rgba(184,219,227,0.2)',
      0.7 + rand() * 1.1,
    );
  }
  for (let i = 0; i < 30; i++) {
    const x = 86 + rand() * 292;
    const y = 420 + rand() * 170;
    strokeP(c, `M${x} ${y} q${9 + rand() * 13} ${2 + rand() * 8} ${22 + rand() * 20} -${2 + rand() * 9}`, 'rgba(226,218,172,0.25)', 1 + rand() * 2.2);
  }
  fillP(c, cliff, grad(c, 0, 410, 0, 650, [[0, 'rgba(7,20,40,0.08)'], [0.55, 'rgba(7,15,37,0.25)'], [1, 'rgba(8,12,30,0.68)']]));
  c.restore();

  for (let i = 0; i < 84; i++) {
    const t = rand();
    const x = 38 + t * 330;
    const y = 423 + Math.abs(t - 0.5) * 32 - rand() * 9;
    const len = 9 + rand() * 46;
    const bend = rand() * 16 - 8;
    strokeP(
      c,
      `M${x} ${y} q${bend * 0.4} ${len * 0.48} ${bend} ${len}`,
      rand() > 0.45 ? `hsl(${126 + rand() * 34},43%,${22 + rand() * 17}%)` : '#1a493d',
      1 + rand() * 2.1,
      0.82,
    );
    if (rand() > 0.6) oval(c, x + bend, y + len, 2 + rand() * 2, 1 + rand() * 1.4, '#69ad5b', rand() * 1.5, 0.85);
  }

  const turf =
    'M29 405 C43 388 64 380 88 376 C108 367 133 362 156 356 C181 348 206 344 233 347 C258 346 285 351 310 360 C336 365 359 375 373 392 C382 402 379 415 365 423 C343 435 313 438 287 441 C253 451 218 455 184 448 C152 455 112 452 83 442 C59 436 38 425 29 405 Z';
  fillP(
    c,
    turf,
    grad(c, 44, 345, 332, 457, [
      [0, '#c9e574'],
      [0.22, '#79c96b'],
      [0.55, '#3f9d5d'],
      [1, '#1a6f58'],
    ]),
  );
  c.save();
  c.clip(new Path2D(turf));
  for (let i = 0; i < 240; i++) {
    const x = 34 + rand() * 338;
    const y = 352 + rand() * 98;
    oval(
      c,
      x,
      y,
      4 + rand() * 18,
      2 + rand() * 7,
      rand() > 0.5 ? 'rgba(202,243,117,0.11)' : 'rgba(11,84,64,0.15)',
      rand() * 1.2,
    );
  }
  strokeP(c, 'M31 416 C67 407 99 400 133 397 C161 397 187 395 215 390 C243 387 266 388 296 383', '#7d6d54', 11, 0.9);
  strokeP(c, 'M31 416 C67 407 99 400 133 397 C161 397 187 395 215 390 C243 387 266 388 296 383', '#b59c72', 7, 0.72);
  for (let i = 0; i < 50; i++) {
    const x = 36 + rand() * 250;
    const y = 391 + rand() * 23;
    oval(c, x, y, 1.2 + rand() * 2.4, 0.7 + rand() * 1.2, '#d5c193', 0, 0.35);
  }
  c.restore();
  strokeP(
    c,
    'M30 406 C44 389 65 381 89 377 C109 368 134 363 157 357 C182 349 207 345 234 348 C259 347 286 352 311 361 C337 366 359 376 373 393',
    'rgba(226,250,159,0.8)',
    2.6,
    0.85,
  );

}

function insideLake(x: number, y: number): boolean {
  const main = ((x - 170) / 76) ** 2 + ((y - 420) / 22) ** 2 < 0.86;
  const bay = ((x - 192) / 26) ** 2 + ((y - 400) / 8.5) ** 2 < 0.85;
  const right = ((x - 222) / 21) ** 2 + ((y - 414) / 12) ** 2 < 0.82;
  return main || bay || right;
}

function paintWater(c: C2D, rand: () => number): void {
  const lake =
    'M94 419 C94 411 105 405 118 403 C132 401 148 402 160 401 C171 400 180 391 192 391 C203 391 210 397 221 400 C232 402 243 403 248 410 C251 415 247 421 238 426 C230 432 218 439 203 443 C185 448 162 449 144 445 C125 441 108 435 100 428 C96 425 94 423 94 419 Z';
  const stream =
    'M222 408 C236 410 249 416 261 422 C271 427 282 431 292 436 L282 451 C268 445 254 440 241 436 C230 433 218 430 208 426 Z';
  // Banks first, then the fills hide every bank line inside the joined water.
  strokeP(c, lake, '#214f45', 8, 0.85);
  strokeP(c, stream, '#214f45', 7.5, 0.85);
  fillP(
    c,
    stream,
    grad(c, 212, 409, 294, 450, [
      [0, '#4acdd1'],
      [0.5, '#5fd6d8'],
      [0.82, '#7fe3dc'],
      [1, '#9aeee3'],
    ]),
  );
  fillP(
    c,
    lake,
    grad(c, 104, 391, 244, 449, [
      [0, '#0d6784'],
      [0.3, '#148da5'],
      [0.58, '#2fb9c7'],
      [0.82, '#5cd6d5'],
      [1, '#93ecdf'],
    ]),
  );
  c.save();
  c.clip(new Path2D(lake));
  // Depth: cooler northern shallows, sunlit middle, bright shallow rim.
  oval(c, 148, 402, 40, 9, 'rgba(7,58,76,0.32)', -0.08);
  oval(c, 202, 404, 34, 8, 'rgba(8,66,80,0.24)', 0.1);
  oval(c, 158, 432, 50, 10, 'rgba(196,250,240,0.2)', 0.04);
  fillP(c, 'M118 414 Q146 396 186 395 Q162 404 142 419 Q126 426 118 414 Z', 'rgba(12,70,84,0.24)');
  fillP(c, 'M176 428 Q200 420 236 424 Q216 435 190 439 Q172 437 176 428 Z', 'rgba(224,255,250,0.2)');
  strokeP(c, lake, 'rgba(234,255,255,0.42)', 3, 0.6);
  // Small waves and glints on the surface.
  for (let i = 0; i < 60; i++) {
    const x = 100 + rand() * 142;
    const y = 396 + rand() * 50;
    if (!insideLake(x, y)) continue;
    const w = 5 + rand() * 7;
    const amp = 1.4 + rand() * 1.2;
    const light = rand() > 0.35;
    strokeP(
      c,
      `M${x} ${y} q${w * 0.5} -${amp} ${w} 0 q${w * 0.5} ${amp} ${w} 0`,
      light ? 'rgba(242,255,255,0.62)' : 'rgba(10,72,90,0.46)',
      1 + rand() * 0.9,
      light ? 0.5 + rand() * 0.3 : 0.4 + rand() * 0.22,
    );
  }
  for (let i = 0; i < 20; i++) {
    const x = 108 + rand() * 124;
    const y = 400 + rand() * 40;
    if (!insideLake(x, y)) continue;
    strokeP(c, `M${x} ${y} h${5 + rand() * 9}`, 'rgba(255,255,255,0.82)', 1.2, 0.62);
  }
  c.restore();
  // Stream flow lines and the bright riffle where it leaves the lake.
  c.save();
  c.clip(new Path2D(stream));
  for (let i = 0; i < 6; i++) {
    const off = i * 4.6;
    strokeP(
      c,
      `M${218 + off * 0.5} ${411 + off * 0.9} C${240 + off * 0.4} ${416 + off * 0.8} ${262 + off * 0.25} ${423 + off * 0.6} ${290 - off * 0.3} ${438 + off * 0.5}`,
      i % 2 ? 'rgba(244,255,255,0.68)' : 'rgba(16,84,100,0.4)',
      1.1 + (i % 2 ? 0.5 : 0.2),
      i % 2 ? 0.6 : 0.38,
    );
  }
  c.restore();
  strokeP(c, 'M225 411 Q238 414 250 421', 'rgba(244,255,255,0.72)', 1.8, 0.7);
  // Lily pads with two blossoms.
  const pads: [number, number, number][] = [
    [128, 420, 7],
    [152, 409, 5.5],
    [195, 404, 5],
    [205, 433, 6.5],
    [170, 438, 5.5],
  ];
  for (const [lx, ly, lr] of pads) {
    oval(c, lx + 1, ly + 1.6, lr * 1.15, lr * 0.6, 'rgba(8,66,74,0.3)');
    oval(c, lx, ly, lr, lr * 0.52, '#3d8a4f', -0.12, 0.95);
    fillP(c, `M${lx} ${ly} l${lr * 0.9} -${lr * 0.22} l-${lr * 0.34} ${lr * 0.26} Z`, '#a6e37e', 0.72);
    strokeP(c, `M${lx - lr * 0.5} ${ly} q${lr * 0.5} -${lr * 0.3} ${lr} 0`, 'rgba(17,74,58,0.5)', 0.8, 0.7);
  }
  for (const [lx, ly] of [
    [152, 408],
    [205, 432],
  ]) {
    for (let p = 0; p < 6; p++) {
      const a = (p * Math.PI) / 3 + 0.3;
      oval(c, lx + Math.cos(a) * 2.4, ly - 1 + Math.sin(a) * 1.5, 2, 1.2, p % 2 ? '#ffe4f0' : '#fff7fc', a, 0.95);
    }
    oval(c, lx, ly - 1, 1.5, 1.2, '#ffd15c', 0, 0.96);
  }
  // Reeds on the western and southern banks.
  for (let i = 0; i < 12; i++) {
    const x = 96 + rand() * 12;
    const y = 423 + rand() * 10;
    const h = 9 + rand() * 10;
    strokeP(c, `M${x} ${y} q${rand() * 5 - 2.5} -${h * 0.5} ${rand() * 4 - 2} -${h}`, '#2c7660', 1.1, 0.84);
    if (rand() > 0.55) oval(c, x + rand() * 2 - 1, y - h, 1.7, 3.6, '#6b4b3a', rand() * 0.3 - 0.15, 0.92);
  }
  for (let i = 0; i < 10; i++) {
    const x = 150 + rand() * 36;
    const y = 447 + rand() * 4;
    const h = 8 + rand() * 9;
    strokeP(c, `M${x} ${y} q${rand() * 4 - 2} -${h * 0.5} ${rand() * 3 - 1.5} -${h}`, '#2c7660', 1, 0.82);
  }
  paintWaterfall(c, rand);
}

function paintWaterfall(c: C2D, rand: () => number): void {
  // Foamy pool where the stream spills over the edge.
  strokeP(c, 'M236 448 C242 453 254 456 268 456 C280 456 290 452 292 447', '#214f45', 6, 0.8);
  fillP(
    c,
    'M236 440 C244 436 262 435 274 438 C282 440 288 443 290 447 C288 452 280 455 268 456 C254 457 242 453 236 448 C233 445 233 442 236 440 Z',
    grad(c, 236, 438, 288, 456, [[0, '#c8f7f6'], [0.45, '#5bd2e8'], [1, '#2b8fb8']]),
  );
  strokeP(c, 'M239 443 q14 7 32 4 q10 -2 15 -6', '#f2ffff', 2.4, 0.85);
  for (let i = 0; i < 16; i++) {
    const x = 240 + rand() * 46;
    const y = 441 + rand() * 7;
    oval(c, x, y, 1.8 + rand() * 3.6, 1.1 + rand() * 2.2, 'rgba(246,255,255,0.78)', 0, 0.6);
  }
  const fall =
    'M238 444 C250 438 270 438 282 446 C282 482 276 522 266 560 C259 588 248 612 236 630 C227 614 221 590 219 564 C218 520 224 478 238 444 Z';
  fillP(
    c,
    fall,
    grad(c, 238, 444, 250, 630, [
      [0, 'rgba(242,255,255,0.94)'],
      [0.22, 'rgba(136,231,248,0.82)'],
      [0.62, 'rgba(56,172,212,0.66)'],
      [1, 'rgba(190,240,255,0.1)'],
    ]),
  );
  c.save();
  c.clip(new Path2D(fall));
  fillP(
    c,
    'M238 444 C246 440 252 440 254 441 C248 500 240 566 230 610 L219 564 C218 520 224 478 238 444 Z',
    'rgba(32,120,160,0.28)',
  );
  for (let i = 0; i < 68; i++) {
    const x = 222 + rand() * 62;
    const y0 = 446 + rand() * 34;
    const y1 = 530 + rand() * 104;
    strokeP(
      c,
      `M${x} ${y0} C${x + rand() * 9 - 4.5} ${y0 + 48} ${x + rand() * 12 - 6} ${y1 - 48} ${x + rand() * 7 - 3.5} ${y1}`,
      'rgba(246,255,255,0.55)',
      0.8 + rand() * 2.1,
      0.15 + rand() * 0.5,
    );
  }
  c.restore();
  strokeP(c, 'M238 445 C250 439 270 439 281 446', '#f4ffff', 2.8, 0.86);
  for (let i = 0; i < 22; i++) {
    const x = 214 + rand() * 58;
    const y = 630 + rand() * 22;
    oval(c, x, y, 13 + rand() * 18, 4 + rand() * 5.5, 'rgba(242,255,255,0.35)', 0, 0.7);
  }
  glow(c, 244, 636, 46, 'rgba(224,255,255,0.4)');
}

function paintPine(c: C2D, x: number, y: number, h: number, rand: () => number, alpha = 1): void {
  oval(c, x + 3, y, h * 0.16, h * 0.035, 'rgba(7,36,42,0.45)', 0, alpha);
  strokeP(c, `M${x} ${y} v-${h * 0.8}`, '#443646', Math.max(2, h * 0.045), alpha);
  for (let layer = 0; layer < 7; layer++) {
    const t = layer / 6;
    const cy = y - h * 0.2 - t * h * 0.72;
    const spread = h * (0.06 + (1 - t) * 0.27);
    const droop = h * 0.05;
    const col = `hsl(${150 + rand() * 20},${42 + rand() * 14}%,${19 + t * 19 + rand() * 5}%)`;
    fillP(
      c,
      `M${x} ${cy - h * 0.13} Q${x - spread * 0.5} ${cy - h * 0.04} ${x - spread} ${cy + droop} Q${x - spread * 0.4} ${cy + droop * 0.45} ${x} ${cy + droop * 0.7} Q${x + spread * 0.4} ${cy + droop * 0.45} ${x + spread} ${cy + droop} Q${x + spread * 0.5} ${cy - h * 0.04} ${x} ${cy - h * 0.13} Z`,
      col,
      0.92 * alpha,
    );
    strokeP(c, `M${x} ${cy} q-${spread * 0.5} ${-h * 0.025} -${spread * 0.86} ${droop * 0.8}`, 'rgba(159,224,131,0.25)', 0.8, alpha);
  }
}

function paintBigTree(c: C2D, rand: () => number): void {
  oval(c, 71, 391, 36, 8, 'rgba(9,42,42,0.4)');
  const trunk = 'M62 390 C64 370 64 349 69 330 C72 318 68 307 60 296 C68 300 75 306 78 315 C77 337 78 360 81 387 Z';
  fillP(c, 'M54 390 Q62 379 65 360 Q67 387 58 396 Z', '#3f2d39');
  fillP(c, 'M80 390 Q78 378 76 361 Q88 379 87 393 Z', '#3f2d39');
  fillP(c, trunk, grad(c, 60, 300, 82, 390, [[0, '#8c6047'], [0.45, '#684538'], [1, '#382b36']]));
  strokeP(c, 'M68 385 C69 359 70 340 73 321', 'rgba(232,188,116,0.55)', 1.6, 0.8);
  strokeP(c, 'M72 334 Q55 316 39 309 M73 327 Q83 304 101 292 M74 340 Q92 329 112 327 M55 316 Q45 298 46 281', '#4a3238', 5, 0.96);
  strokeP(c, 'M72 334 Q55 316 39 309 M73 327 Q83 304 101 292 M74 340 Q92 329 112 327 M55 316 Q45 298 46 281', 'rgba(192,136,86,0.55)', 1.6, 0.7);
  const foliage = (cx: number, cy: number, r: number): void => {
    for (let i = 0; i < 520; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r;
      const dx = Math.cos(a) * d;
      const dy = Math.sin(a) * d * 0.7;
      const light = Math.max(0, 0.5 - (dx - dy) / (r * 2.2));
      const h = 142 - light * 38 + rand() * 8;
      const l = 18 + light * 35 + rand() * 8;
      oval(c, cx + dx, cy + dy, 2 + rand() * 4.6, 1.2 + rand() * 2.6, `hsl(${h},${45 + rand() * 20}%,${l}%)`, rand() * 3, 0.92);
    }
    for (let i = 0; i < 16; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r * 0.8;
      oval(c, cx + Math.cos(a) * d - 2, cy + Math.sin(a) * d * 0.6 - 2, 2.4, 1.3, '#c9ed87', rand() * 2, 0.75);
    }
  };
  foliage(46, 289, 38);
  foliage(103, 294, 34);
  foliage(72, 270, 39);
  foliage(119, 322, 28);
  foliage(36, 322, 28);
  foliage(77, 312, 31);
  for (let i = 0; i < 22; i++) {
    const x = 28 + rand() * 102;
    const y = 264 + rand() * 63;
    sparkle(c, x, y, 1.1 + rand() * 1.1, i % 3 === 0 ? '#fff4b0' : '#e8ffd4', 0.78);
  }
}

function paintPinesAndBushes(c: C2D, rand: () => number): void {
  for (let i = 0; i < 9; i++) {
    const x = 303 + i * 9 + rand() * 5;
    const y = 384 + rand() * 8;
    paintPine(c, x, y, 38 + rand() * 35, rand, 0.88);
  }
  paintPine(c, 301, 390, 55, rand, 0.95);
  paintPine(c, 368, 397, 49, rand, 0.95);
  paintPine(c, 44, 390, 36, rand, 0.9);
  // Pines above grow behind the right-hand crag; add a few dark lower boughs.
  for (let i = 0; i < 38; i++) {
    const x = 298 + rand() * 82;
    const y = 372 + rand() * 24;
    oval(c, x, y, 2 + rand() * 3, 1.2 + rand() * 2, `hsl(${128 + rand() * 30},${38 + rand() * 20}%,${18 + rand() * 17}%)`, rand() * 3, 0.8);
  }
  for (const [bx, by, br] of [
    [108, 396, 10],
    [236, 402, 8],
    [308, 398, 10],
    [87, 425, 9],
    [328, 414, 12],
    [203, 386, 7],
  ]) {
    for (let i = 0; i < 42; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * br;
      oval(
        c,
        bx + Math.cos(a) * d,
        by + Math.sin(a) * d * 0.58,
        2 + rand() * 2.5,
        1.3 + rand() * 1.7,
        `hsl(${132 + rand() * 22},${42 + rand() * 18}%,${22 + rand() * 18}%)`,
        rand() * 2,
        0.9,
      );
    }
    for (let i = 0; i < 5; i++) {
      const x = bx + (rand() * 2 - 1) * br * 0.7;
      const y = by - rand() * br * 0.45;
      oval(c, x, y, 1.2, 1.2, i % 2 ? '#ffd1df' : '#fff2a4', 0, 0.9);
    }
  }
}

function drawBridge(c: C2D, restored: boolean, rand: () => number): void {
  const x0 = 27;
  const y0 = 421;
  const x1 = 75;
  const y1 = 409;
  if (!restored) {
    fillP(c, `M${x0 + 3} ${y0 + 2} l7 -2 l2 11 l-8 2 Z`, '#5a4b4d');
    fillP(c, `M${x1 - 9} ${y1} l8 -2 l1 10 l-8 1 Z`, '#5a4b4d');
    strokeP(c, `M${x0 + 8} ${y0 + 3} q14 18 22 9 q7 -7 12 6`, '#7c6144', 1.8, 0.9);
    strokeP(c, `M${x0 + 12} ${y0 + 12} l14 5 l6 -8`, '#8f6945', 3.4, 0.85);
    for (let i = 0; i < 18; i++) {
      const x = x0 + 10 + rand() * 40;
      const y = y0 + 22 + rand() * 12;
      oval(c, x, y, 2.4 + rand() * 4, 0.8 + rand() * 1.2, '#6a7380', rand(), 0.65);
    }
    return;
  }
  const arch = `M${x0} ${y0} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - 17} ${x1} ${y1}`;
  strokeP(c, arch, '#382a32', 9, 0.96);
  strokeP(
    c,
    arch,
    grad(c, x0, y0, x1, y1, [
      [0, '#946a44'],
      [0.5, '#c59155'],
      [1, '#8a603d'],
    ]),
    6,
    0.98,
  );
  const archY = (t: number): number => (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.min(y0, y1) - 17) + t * t * y1;
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const mx = (1 - t) * x0 + t * x1;
    const my = archY(t);
    strokeP(c, `M${mx - 1} ${my - 4} l2 ${8}`, '#4a362c', 1.2, 0.65);
  }
  strokeP(c, `M${x0} ${y0 - 10} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - 27} ${x1} ${y1 - 10}`, '#bf9b62', 2, 0.9);
  for (const [px, py] of [
    [x0, y0],
    [x0 + 15, y0 - 12],
    [x0 + 33, y0 - 16],
    [x1, y1],
  ]) {
    strokeP(c, `M${px} ${py - 10} v11`, '#49343a', 2.2, 0.95);
  }
  fillP(c, `M${x0 + 30} ${y0 - 24} h6 v9 h-6 Z`, '#d6b05e');
  fillP(c, `M${x0 + 31} ${y0 - 22} h4 v7 h-4 Z`, '#ffe5a0');
  glow(c, x0 + 33, y0 - 18, 18, 'rgba(255,222,130,0.5)');
}

function drawPier(c: C2D, restored: boolean): void {
  const bx = 197;
  const by = 414;
  if (!restored) {
    strokeP(c, `M${bx - 5} ${by + 1} l7 -12 l4 1 l-5 12 Z`, '#5d4a43', 5, 0.9);
    strokeP(c, `M${bx + 1} ${by - 12} l7 12`, '#57443d', 2.6, 0.8);
    oval(c, bx + 6, by + 2, 4.5, 2, '#6b8d8d', 0.4, 0.75);
    oval(c, bx + 6, by + 4, 2, 0.8, 'rgba(209,244,233,0.4)');
    return;
  }
  fillP(c, `M${bx - 19} ${by + 2} l33 -4 l4 6 l-34 4 Z`, '#725238');
  for (let i = 0; i < 5; i++) {
    strokeP(c, `M${bx - 15 + i * 7} ${by - 1 - i * 0.8} l1 6`, '#3e2c2a', 1, 0.65);
  }
  strokeP(c, `M${bx + 6} ${by + 3} v-18`, '#563d36', 2.6, 0.98);
  strokeP(c, `M${bx + 6} ${by - 15} q-5 -1 -7 5`, '#563d36', 2, 0.95);
  fillP(c, `M${bx - 4} ${by - 15} l7 -4 l3 5 l-6 8 l-7 -4 Z`, '#c9a14e');
  fillP(c, `M${bx - 2} ${by - 13} l4 -2 l2 3 l-4 5 l-4 -3 Z`, '#fff0ae');
  glow(c, bx - 1, by - 9, 27, 'rgba(255,218,112,0.68)');
  glow(c, bx - 1, by + 6, 10, 'rgba(255,227,150,0.35)');
  for (let i = 0; i < 5; i++) {
    oval(c, bx - 2 + i * 1.1, by + 8 + i * 1.4, 1.5, 2.4, 'rgba(255,232,156,0.42)', 0, 0.6);
  }
}

function drawLighthouse(c: C2D, restored: boolean): void {
  const bx = 339;
  const by = 386;
  if (!restored) {
    fillP(
      c,
      `M${bx - 15} ${by} l4 -35 l8 -5 l7 5 l5 35 l-9 -2 l-2 5 l-8 -5 l-5 3 Z`,
      grad(c, bx - 15, by - 40, bx + 13, by, [
        [0, '#616b7d'],
        [0.5, '#3b475f'],
        [1, '#242b45'],
      ]),
    );
    strokeP(c, `M${bx - 4} ${by - 31} l5 14 l-2 10 M${bx + 4} ${by - 26} l-3 13`, '#1b2238', 1.4, 0.65);
    fillP(c, `M${bx + 2} ${by - 42} l6 -2 l3 9 l-8 2 Z`, '#4c566b');
    oval(c, bx + 12, by + 2, 8, 3, '#6f6d78', 0.3, 0.7);
    oval(c, bx - 12, by + 2, 6, 2.5, '#575d70', -0.3, 0.7);
    return;
  }
  oval(c, bx, by + 2, 20, 5, 'rgba(8,40,44,0.4)');
  fillP(
    c,
    `M${bx - 15} ${by} L${bx - 10} ${by - 55} L${bx + 10} ${by - 55} L${bx + 15} ${by} Z`,
    grad(c, bx - 14, 330, bx + 13, by, [
      [0, '#fff5d7'],
      [0.35, '#ecd7b1'],
      [0.72, '#c5a986'],
      [1, '#927c6a'],
    ]),
  );
  fillP(c, `M${bx - 14} ${by - 20} h29 l1 9 h-31 Z`, '#b24f4c', 0.85);
  fillP(c, `M${bx - 12} ${by - 43} h24 l2 8 h-28 Z`, '#2f8c8b', 0.85);
  fillP(c, `M${bx - 4} ${by - 1} v-13 q4 -4 8 0 v13 Z`, '#5c4037');
  fillP(c, `M${bx - 1} ${by - 13} q1 -1 2 0 v12 h-2 Z`, '#f7d17a');
  fillP(c, `M${bx - 3} ${by - 34} h6 v8 h-6 Z`, '#ffe6a0');
  strokeP(c, `M${bx} ${by - 34} v8`, '#8f764e', 0.8);
  fillP(c, `M${bx - 12} ${by - 60} l8 -2 l1 5 l-8 2 Z`, '#345f67');
  fillP(c, `M${bx + 4} ${by - 62} l8 2 l-1 5 l-8 -2 Z`, '#345f67');
  fillP(c, `M${bx - 9} ${by - 72} h18 v13 h-18 Z`, grad(c, bx - 9, by - 72, bx + 9, by - 59, [[0, '#fff7c8'], [0.5, '#ffd56e'], [1, '#e89a43']]));
  strokeP(c, `M${bx} ${by - 72} v13 M${bx - 9} ${by - 66} h18`, '#7b613b', 1.1, 0.75);
  fillP(c, `M${bx - 10} ${by - 72} Q${bx} ${by - 91} ${bx + 10} ${by - 72} Z`, '#2d7f82');
  strokeP(c, `M${bx} ${by - 86} v-7`, '#714b3c', 1.6);
  oval(c, bx, by - 93, 2.2, 2.2, '#ffd56e');
  for (let i = -2; i <= 2; i++) {
    const rx = bx + i * 4.6;
    strokeP(c, `M${rx} ${by - 59} v5`, '#365d62', 1, 0.9);
  }
  glow(c, bx, by - 66, 30, 'rgba(255,231,132,0.72)');
  fillP(
    c,
    `M${bx - 8} ${by - 69} L${bx - 126} ${by - 103} L${bx - 120} ${by - 84} L${bx - 8} ${by - 63} Z`,
    grad(c, bx - 8, by - 68, bx - 126, by - 94, [
      [0, 'rgba(255,244,178,0.48)'],
      [1, 'rgba(255,244,178,0)'],
    ]),
  );
}

function drawHut(c: C2D, restored: boolean, rand: () => number): void {
  const bx = 151;
  const by = 391;
  if (!restored) {
    fillP(c, `M${bx - 25} ${by} l2 -15 l18 -2 l3 -11 l7 4 l5 20 l-12 2 l-4 4 Z`, grad(c, bx - 25, by - 28, bx + 10, by, [[0, '#6e6c70'], [1, '#353749']]));
    strokeP(c, `M${bx - 10} ${by - 22} l14 -15 M${bx - 3} ${by - 13} l15 5`, '#4b3a37', 2.2, 0.9);
    for (let i = 0; i < 9; i++) {
      oval(c, bx - 17 + rand() * 34, by - 1 + rand() * 3, 2 + rand() * 4, 1.2 + rand() * 2, '#7d7d82', rand(), 0.65);
    }
    return;
  }
  oval(c, bx, by + 2, 34, 6, 'rgba(8,38,41,0.42)');
  fillP(c, `M${bx - 25} ${by} l2 -18 l46 -2 l4 19 l-16 1 l-3 3 l-12 -1 l-5 2 Z`, grad(c, bx - 24, by - 18, bx + 25, by, [[0, '#d9c6a2'], [0.5, '#baa281'], [1, '#7d6a61']]));
  fillP(c, `M${bx - 17} ${by - 19} h35 v16 h-35 Z`, grad(c, bx - 17, by - 19, bx + 18, by - 3, [[0, '#9b6f4c'], [1, '#6d473b']]));
  strokeP(c, `M${bx - 17} ${by - 10} h35 M${bx - 8} ${by - 19} v16 M${bx + 4} ${by - 19} v16`, '#4c3330', 1.1, 0.55);
  fillP(
    c,
    `M${bx - 30} ${by - 18} L${bx - 3} ${by - 47} L${bx + 27} ${by - 19} L${bx + 17} ${by - 15} L${bx - 3} ${by - 35} L${bx - 21} ${by - 15} Z`,
    grad(c, bx - 28, by - 42, bx + 21, by - 15, [
      [0, '#c8a763'],
      [0.45, '#9c784b'],
      [1, '#65493c'],
    ]),
  );
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const x = bx - 26 + t * 50;
    strokeP(c, `M${x} ${by - 18 - Math.sin(t * Math.PI) * 13} l-1 -7`, '#584035', 1, 0.45);
  }
  fillP(c, `M${bx + 11} ${by - 44} h7 v12 h-7 Z`, '#74615a');
  fillP(c, `M${bx + 10} ${by - 46} h9 v3 h-9 Z`, '#4d4448');
  for (let i = 0; i < 3; i++) {
    oval(c, bx + 15 + i * 2.5, by - 51 - i * 5, 3 + i, 2 + i * 0.5, `rgba(228,242,236,${0.28 - i * 0.05})`);
  }
  fillP(c, `M${bx - 7} ${by - 18} v-15 q5 -5 10 0 v15 Z`, '#4f3530');
  fillP(c, `M${bx - 2} ${by - 16} q2 -2 4 0 v7 h-4 Z`, '#f9d986');
  fillP(c, `M${bx + 5} ${by - 16} h7 v7 h-7 Z`, '#ffdd86');
  strokeP(c, `M${bx + 8.5} ${by - 16} v7 M${bx + 5} ${by - 12.5} h7`, '#8c5d3e', 0.8);
  glow(c, bx + 8, by - 12, 17, 'rgba(255,218,116,0.45)');
  fillP(c, `M${bx + 5} ${by - 8} h8 v3 h-8 Z`, '#6b4a37');
  for (let i = 0; i < 5; i++) oval(c, bx + 6 + i * 1.5, by - 9, 1.2, 1, i % 2 ? '#ffbfd4' : '#ffeb9c');
}

function drawGarden(c: C2D, restored: boolean, rand: () => number): void {
  const cx = 221;
  const cy = 391;
  if (!restored) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + 0.4;
      const x = cx + Math.cos(a) * (11 + rand() * 8);
      const y = cy + Math.sin(a) * (4 + rand() * 3) - 3;
      fillP(c, `M${x - 5} ${y + 1} l2 -6 l5 -1 l3 5 l-4 3 Z`, i % 2 ? '#6b6e7d' : '#51556a', 0.85);
    }
    fillP(c, `M${cx - 3} ${cy + 1} l1 -9 l5 -1 l2 9 l-5 2 Z`, '#54566b', 0.85);
    for (let i = 0; i < 6; i++) strokeP(c, `M${cx - 13 + rand() * 26} ${cy + 1} q1 -5 3 -8`, '#587344', 1, 0.75);
    return;
  }
  oval(c, cx, cy + 2, 22, 6, 'rgba(12,45,42,0.34)');
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4;
    const x = cx + Math.cos(a) * 16;
    const y = cy + Math.sin(a) * 5.5 - 5;
    const h = 10 + (i % 2) * 4;
    fillP(
      c,
      `M${x - 4} ${y + 5} l1 -${h} l6 -1 l1 ${h} l-3 2 Z`,
      grad(c, x - 3, y + 5 - h, x + 4, y + 6, [
        [0, '#dfd3b4'],
        [0.55, '#a69d8d'],
        [1, '#5e6170'],
      ]),
    );
    strokeP(c, `M${x - 3} ${y + 4 - h} l6 -1`, '#fff2c7', 0.9, 0.65);
  }
  fillP(c, `M${cx - 8} ${cy + 1} l2 -6 l12 -1 l2 7 Z`, '#b8ae97');
  oval(c, cx, cy - 6, 6.5, 2.2, '#7bc8cc', 0, 0.95);
  strokeP(c, `M${cx} ${cy - 6} q-2 -9 3 -13`, 'rgba(210,254,250,0.85)', 1.4);
  sparkle(c, cx + 1, cy - 18, 1.6, '#d9ffff', 0.85);
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const r = 15 + rand() * 11;
    const x = cx + Math.cos(a) * r;
    const y = cy + 3 + Math.sin(a) * r * 0.32;
    oval(c, x, y, 1.4, 1, i % 3 === 0 ? '#ffd8e7' : i % 3 === 1 ? '#fff2ac' : '#d9c6ff', 0, 0.92);
    strokeP(c, `M${x} ${y + 1} v-4`, '#4b7e43', 0.8, 0.8);
  }
}

function drawHeart(c: C2D, restored: boolean, rand: () => number): void {
  const cx = 279;
  const by = 383;
  if (!restored) {
    fillP(c, `M${cx - 13} ${by + 1} l3 -9 l20 -1 l3 9 l-8 2 l-10 -3 Z`, '#4e5369');
    fillP(c, `M${cx - 9} ${by - 8} l4 -15 l6 -2 l4 13 l-7 -3 Z`, grad(c, cx - 7, by - 24, cx + 6, by - 8, [[0, '#777a98'], [1, '#333654']]));
    strokeP(c, `M${cx - 2} ${by - 20} l3 8 l-1 4`, '#1f213b', 1.1, 0.7);
    strokeP(c, `M${cx - 12} ${by - 12} q4 9 3 15 M${cx + 13} ${by - 10} q-3 7 -2 11`, '#45684d', 1.6, 0.85);
    return;
  }
  oval(c, cx, by + 2, 17, 4.5, 'rgba(8,45,41,0.35)');
  fillP(c, `M${cx - 15} ${by + 1} l3 -7 l24 -1 l3 8 l-11 3 l-11 -1 Z`, grad(c, cx - 14, by - 6, cx + 14, by + 3, [[0, '#c9bd9d'], [0.6, '#8a897c'], [1, '#4c5564']]));
  strokeP(c, `M${cx - 12} ${by - 5} Q${cx - 21} ${by - 24} ${cx - 13} ${by - 37}`, '#5f4a3c', 3.2, 0.95);
  strokeP(c, `M${cx + 12} ${by - 5} Q${cx + 21} ${by - 24} ${cx + 13} ${by - 37}`, '#5f4a3c', 3.2, 0.95);
  strokeP(c, `M${cx - 12} ${by - 5} Q${cx - 21} ${by - 24} ${cx - 13} ${by - 37}`, 'rgba(200,151,92,0.55)', 1.1, 0.75);
  strokeP(c, `M${cx + 12} ${by - 5} Q${cx + 21} ${by - 24} ${cx + 13} ${by - 37}`, 'rgba(200,151,92,0.55)', 1.1, 0.75);
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? -1 : 1;
    const t = rand();
    const x = cx + side * (12 + Math.sin(t * Math.PI) * 10) + rand() * 4 - 2;
    const y = by - 5 - t * 29;
    oval(c, x, y, 2.1, 1.2, `hsl(${132 + rand() * 20},48%,${27 + rand() * 18}%)`, rand() * 3, 0.9);
  }
  glow(c, cx, by - 25, 42, 'rgba(104,255,196,0.55)');
  c.save();
  c.translate(cx, by - 25);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.15;
    const r0 = 13;
    const r1 = 27 + (i % 2) * 8;
    strokeP(c, `M${Math.cos(a) * r0} ${Math.sin(a) * r0} L${Math.cos(a) * r1} ${Math.sin(a) * r1}`, 'rgba(159,255,217,0.48)', 1.4, 0.7);
  }
  fillP(
    c,
    'M0 14 C-16 4 -21 -8 -13 -17 C-7 -23 0 -19 0 -13 C0 -19 7 -23 13 -17 C21 -8 16 4 0 14 Z',
    grad(c, 0, -21, 0, 14, [
      [0, '#d7fff0'],
      [0.35, '#5de8b4'],
      [0.7, '#1caa82'],
      [1, '#0c615d'],
    ]),
  );
  fillP(c, 'M0 -13 C-7 -19 -13 -17 -13 -8 C-7 -10 -3 -9 0 -5 Z', 'rgba(255,255,255,0.55)');
  fillP(c, 'M0 12 L-8 -3 L0 -10 L6 -2 Z', 'rgba(12,100,93,0.36)');
  fillP(c, 'M0 12 L4 0 L9 -7 L12 -3 L5 8 Z', 'rgba(218,255,240,0.38)');
  sparkle(c, -6, -10, 4.5, '#ffffff', 0.9);
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const r = 16 + rand() * 21;
    sparkle(c, Math.cos(a) * r, Math.sin(a) * r - 8, 1.1 + rand() * 1.3, i % 2 ? '#d3ffed' : '#fff3b5', 0.8);
  }
  c.restore();
}

function paintGroundDetails(c: C2D, rand: () => number): void {
  for (let i = 0; i < 1500; i++) {
    const x = 30 + rand() * 340;
    const edge = Math.abs(x - 201) / 170;
    const topY = 349 + edge * edge * 37 + rand() * 80;
    const h = 2.5 + rand() * 8.5;
    strokeP(
      c,
      `M${x} ${topY} q${rand() * 3 - 1.5} ${-h * 0.5} ${rand() * 4 - 2} ${-h}`,
      `hsl(${108 + rand() * 38},${42 + rand() * 21}%,${27 + rand() * 23}%)`,
      0.55 + rand() * 0.8,
      0.68,
    );
  }
  const cols = ['#fff7c2', '#ffe3ef', '#dcc4ff', '#ffd18a', '#d4fff3'];
  for (let i = 0; i < 62; i++) {
    const x = 42 + rand() * 314;
    const y = 371 + rand() * 64;
    const col = cols[i % cols.length]!;
    for (let p = 0; p < 5; p++) {
      const a = p * 1.256;
      oval(c, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, 1.15, 0.85, col, a, 0.88);
    }
    oval(c, x, y, 0.9, 0.9, '#ffbf43', 0, 0.95);
  }
  for (const [rx, ry, rw, rh] of [
    [49, 423, 7, 5],
    [96, 441, 8, 5],
    [316, 438, 8, 5],
    [344, 414, 10, 6],
    [76, 434, 6, 4],
  ]) {
    fillP(
      c,
      `M${rx - rw} ${ry} l${rw * 0.4} -${rh} l${rw} -${rh * 0.25} l${rw * 0.7} ${rh * 0.8} l-${rw * 0.55} ${rh * 0.6} Z`,
      '#7f888d',
    );
    fillP(c, `M${rx - rw} ${ry} l${rw * 0.4} -${rh} l${rw * 0.2} ${rh * 0.7} Z`, 'rgba(239,255,227,0.55)');
  }
  for (let i = 0; i < 16; i++) {
    const x = 30 + rand() * 342;
    const y = 315 + rand() * 112;
    oval(c, x, y, 1.5 + rand() * 1.2, 0.65, i % 3 ? '#a6de76' : '#d8ef95', rand() * 3, 0.55);
  }
}

function paintFresh(c: C2D, fresh: number, rand: () => number): void {
  if (fresh < 0 || fresh >= ANCHORS.length) return;
  const [x, y] = ANCHORS[fresh]!;
  glow(c, x, y, 52, 'rgba(255,228,130,0.48)', 0.9);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const r = 16 + rand() * 38;
    sparkle(c, x + Math.cos(a) * r, y - 8 + Math.sin(a) * r * 0.75, 1.3 + rand() * 1.8, i % 2 ? '#fff5b5' : '#e1fff1', 0.85);
  }
}

function drawScene(c: C2D, restored: number, fresh: number): void {
  const rand = randOf(48271);
  paintBackground(c, rand);
  paintSatellite(c, rand);
  paintIsland(c, rand);
  paintPinesAndBushes(c, rand);
  paintBigTree(c, rand);
  drawHeart(c, restored > 5, rand);
  drawLighthouse(c, restored > 2);
  drawGarden(c, restored > 4, rand);
  drawHut(c, restored > 3, rand);
  drawBridge(c, restored > 0, rand);
  paintGroundDetails(c, rand);
  paintWater(c, rand);
  drawPier(c, restored > 1);
  paintFresh(c, fresh, rand);
}

export function paintCape(restored = 0, fresh = -1): void {
  const art = document.querySelector<SVGGElement>('.menu-art .menu-scene-art');
  if (!art) return;
  const key = `${restored}:${fresh}`;
  if (key === menuKey && art.childNodes.length > 0) return;
  menuKey = key;
  const canvas = document.createElement('canvas');
  canvas.width = 1206;
  canvas.height = 2622;
  const c = canvas.getContext('2d');
  if (!c) return;
  c.scale(3, 3);
  drawScene(c, restored, fresh);
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('href', canvas.toDataURL());
  image.setAttribute('width', '402');
  image.setAttribute('height', '874');
  art.replaceChildren(image);
}

export function paintIslandPreview(canvas: HTMLCanvasElement, restored: number, fresh = -1): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = 804;
  canvas.height = 540;
  ctx.setTransform(2, 0, 0, 2, 0, -255 * 2);
  drawScene(ctx, restored, fresh);
}
