/**
 * Облачный лисёнок: процедурная SVG-графика для альбома обитателей,
 * фотографий и маленькой фигурки на Изумрудном мысе. Без внешних ассетов.
 */

let seq = 0;

function nextPrefix(base: string): string {
  seq += 1;
  return `${base}${seq}`;
}

function foxDefs(p: string): string {
  return (
    `<defs>` +
    `<radialGradient id="${p}-fur" cx=".38" cy=".28" r=".85"><stop stop-color="#ffe4ba"/><stop offset=".5" stop-color="#f59a52"/><stop offset="1" stop-color="#c4652c"/></radialGradient>` +
    `<linearGradient id="${p}-cloud" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#c9dcff"/></linearGradient>` +
    `<linearGradient id="${p}-dusk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#34235c"/><stop offset=".55" stop-color="#b0557f"/><stop offset="1" stop-color="#ffc57a"/></linearGradient>` +
    `<linearGradient id="${p}-night" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d1640"/><stop offset=".6" stop-color="#26306e"/><stop offset="1" stop-color="#51448f"/></linearGradient>` +
    `<linearGradient id="${p}-dawn" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0e4c5c"/><stop offset=".55" stop-color="#2c9b8f"/><stop offset="1" stop-color="#c8eb9c"/></linearGradient>` +
    `<radialGradient id="${p}-glow" cx=".5" cy=".5" r=".5"><stop stop-color="#fff3b0" stop-opacity=".85"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>` +
    `</defs>`
  );
}

function foxTailPath(variant: number): { tail: string; tip: string } {
  if (variant === 1) {
    return {
      tail: 'M-16 -14 C-46 -8 -48 -32 -28 -38 C-16 -42 -6 -33 -10 -22 C-18 -25 -26 -20 -22 -14 C-18 -8 -10 -8 -4 -12 Z',
      tip: 'M-34 -34 C-28 -42 -18 -41 -14 -35 C-20 -33 -28 -31 -34 -34 Z',
    };
  }
  if (variant === 2) {
    return {
      tail: 'M-12 -18 C-40 -24 -48 -54 -26 -68 C-15 -75 -5 -65 -10 -53 C-18 -59 -28 -52 -24 -38 C-21 -28 -16 -22 -10 -20 Z',
      tip: 'M-32 -64 C-24 -72 -13 -69 -11 -61 C-18 -61 -26 -60 -32 -64 Z',
    };
  }
  return {
    tail: 'M-12 -16 C-44 -18 -54 -44 -34 -57 C-23 -64 -11 -56 -14 -44 C-22 -49 -32 -42 -28 -30 C-25 -22 -18 -16 -10 -16 Z',
    tip: 'M-40 -52 C-34 -62 -22 -63 -16 -55 C-24 -54 -33 -51 -40 -52 Z',
  };
}

function foxEyesMarkup(variant: number): string {
  if (variant === 2) {
    return (
      `<g class="fox-eyes">` +
      `<path d="M-12 -49 q4 4 8 0" fill="none" stroke="#241830" stroke-width="2.6" stroke-linecap="round"/>` +
      `<circle cx="8" cy="-49" r="3.2" fill="#241830"/><circle cx="9" cy="-50" r="1.1" fill="#fff"/>` +
      `</g>`
    );
  }
  return (
    `<g class="fox-eyes">` +
    `<circle cx="-8" cy="-49" r="3.2" fill="#241830"/><circle cx="8" cy="-49" r="3.2" fill="#241830"/>` +
    `<circle cx="-7" cy="-50" r="1.1" fill="#fff"/><circle cx="9" cy="-50" r="1.1" fill="#fff"/>` +
    `</g>`
  );
}

function foxHeadMarkup(variant: number): string {
  const tilt = variant === 1 ? ' transform="rotate(-9 0 -38)"' : variant === 2 ? ' transform="rotate(5 0 -38)"' : '';
  const earL = variant === 2 ? 'M-19 -52 L-28 -74 L-4 -62 Z' : 'M-19 -52 L-24 -76 L-4 -62 Z';
  const earR = variant === 2 ? 'M19 -52 L28 -76 L4 -62 Z' : 'M19 -52 L24 -76 L4 -62 Z';
  return (
    `<g class="fox-head"${tilt}>` +
    `<path d="${earL}" fill="url(#FOX_FUR)" stroke="#5a2a14" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="${earR}" fill="url(#FOX_FUR)" stroke="#5a2a14" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="M-17 -56 L-20 -69 L-9 -62 Z" fill="#ffd9b0"/>` +
    `<path d="M17 -56 L20 -69 L9 -62 Z" fill="#ffd9b0"/>` +
    `<circle cx="0" cy="-46" r="19" fill="url(#FOX_FUR)" stroke="#5a2a14" stroke-width="2.5"/>` +
    `<ellipse cx="-8" cy="-39" rx="9" ry="7" fill="#fff1d0"/>` +
    `<ellipse cx="8" cy="-39" rx="9" ry="7" fill="#fff1d0"/>` +
    `<path d="M0 -45 l-2.6 -2.2 h5.2 Z" fill="#5a2a14"/>` +
    `<path class="fox-mouth" d="M-4 -41 q4 4 8 0" fill="none" stroke="#5a2a14" stroke-width="2.1" stroke-linecap="round"/>` +
    foxEyesMarkup(variant) +
    `<g class="fox-lids"><path d="M-12 -49 q4 4 8 0M4 -49 q4 4 8 0" fill="none" stroke="#241830" stroke-width="2.4" stroke-linecap="round"/></g>` +
    `</g>`
  );
}

/** Фигурка лисёнка в локальных координатах: лапы на (0,0), рост около 78. */
function foxCubMarkup(p: string, variant = 0, includeDefs = true): string {
  const v = ((Math.floor(variant) % 3) + 3) % 3;
  const tail = foxTailPath(v);
  const cls = `fox-cub${v === 1 ? ' is-sleeping' : v === 2 ? ' is-playful' : ''}`;
  const head = foxHeadMarkup(v).replaceAll('url(#FOX_FUR)', `url(#${p}-fur)`);
  const hearts =
    `<g class="fox-heart">` +
    `<path d="M25 -64 C16 -76 4 -64 25 -50 C46 -64 34 -76 25 -64 Z" fill="#ff6b9d" stroke="#fff" stroke-width="1.6"/>` +
    `<path d="M-30 -66 C-36 -74 -44 -67 -30 -58 C-16 -67 -24 -74 -30 -66 Z" fill="#ff8ab0" stroke="#fff" stroke-width="1.2"/>` +
    `</g>`;
  return (
    (includeDefs ? foxDefs(p) : '') +
    `<g class="${cls}">` +
    `<ellipse cx="0" cy="2" rx="27" ry="6" fill="rgba(8,18,30,0.34)"/>` +
    `<path class="fox-tail" d="${tail.tail}" fill="url(#${p}-fur)" stroke="#5a2a14" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="${tail.tip}" fill="#fff1d0"/>` +
    `<ellipse class="fox-body" cx="0" cy="-22" rx="22" ry="21" fill="url(#${p}-fur)" stroke="#5a2a14" stroke-width="2.5"/>` +
    `<ellipse cx="0" cy="-16" rx="12" ry="14" fill="#fff1d0"/>` +
    `<ellipse cx="-10" cy="-4" rx="7" ry="5" fill="#fff1d0" stroke="#5a2a14" stroke-width="2"/>` +
    `<ellipse cx="10" cy="-4" rx="7" ry="5" fill="#fff1d0" stroke="#5a2a14" stroke-width="2"/>` +
    head +
    hearts +
    `</g>`
  );
}

function starsMarkup(seed: number, count: number, width = 320, height = 150): string {
  let html = '';
  let s = seed >>> 0;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const x = 12 + (s / 4294967296) * (width - 24);
    s = (s * 1664525 + 1013904223) >>> 0;
    const y = 10 + (s / 4294967296) * height;
    s = (s * 1664525 + 1013904223) >>> 0;
    const r = 0.7 + (s / 4294967296) * 1.3;
    html += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" opacity="${(0.55 + r * 0.25).toFixed(2)}"/>`;
  }
  return `<g class="fox-stars">${html}</g>`;
}

function foxHabitatBackdrop(p: string): string {
  return (
    `<rect width="320" height="190" fill="url(#${p}-dusk)"/>` +
    starsMarkup(20261, 16, 320, 100) +
    `<circle cx="262" cy="54" r="46" fill="url(#${p}-glow)"/>` +
    `<circle cx="262" cy="54" r="22" fill="#fff4c4"/>` +
    `<path d="M0 118 Q62 88 128 108 T248 98 T320 112 V190 H0Z" fill="#123d47"/>` +
    `<path d="M0 138 Q86 116 170 132 T320 126 V190 H0Z" fill="#0b2c38"/>` +
    `<ellipse cx="118" cy="136" rx="72" ry="15" fill="#1f6f82" opacity=".72"/>` +
    `<path d="M60 132 q14-11 28 0M92 138 q12-9 24 0M176 128 q10-8 20 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.6" stroke-linecap="round"/>` +
    `<g fill="#d9ff9e"><circle cx="48" cy="166" r="2.2" opacity=".8"/><circle cx="86" cy="174" r="1.8" opacity=".7"/><circle cx="236" cy="170" r="2" opacity=".8"/></g>` +
    `<g fill="#fff6a4"><circle cx="66" cy="104" r="2.6" opacity=".85"/><circle cx="222" cy="120" r="2" opacity=".7"/><circle cx="290" cy="96" r="2.2" opacity=".75"/></g>`
  );
}

/** Сцена жизни лисёнка в альбоме: используется для поглаживания. */
export function foxHabitatSvg(): string {
  const p = nextPrefix('fxh');
  return (
    `<svg class="album-fox-svg" viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    foxDefs(p) +
    foxHabitatBackdrop(p) +
    `<g transform="translate(168 166) scale(1.35)">${foxCubMarkup(p, 0, false)}</g>` +
    `</svg>`
  );
}

/** Фотография лисёнка: три детерминированных сюжета по кругу. */
export function foxPhotoSvg(variant: number): string {
  const p = nextPrefix('fxp');
  const v = ((Math.floor(variant) % 3) + 3) % 3;
  let scene = '';
  let fox = '';
  if (v === 0) {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-dusk)"/>` +
      starsMarkup(771, 10, 320, 70) +
      `<circle cx="232" cy="96" r="60" fill="url(#${p}-glow)"/>` +
      `<circle cx="232" cy="96" r="30" fill="#ffe6a0"/>` +
      `<path d="M0 148 Q80 124 160 142 T320 136 V220 H0Z" fill="#173e4b"/>` +
      `<path d="M0 168 Q90 150 184 164 T320 158 V220 H0Z" fill="#0c2a37"/>` +
      `<ellipse cx="150" cy="182" rx="96" ry="16" fill="#1c6177" opacity=".8"/>` +
      `<path d="M92 178 q16-10 32 0M188 186 q14-9 28 0" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.8" stroke-linecap="round"/>` +
      `<g fill="#fff2a4"><circle cx="76" cy="126" r="2.4"/><circle cx="204" cy="140" r="2"/><circle cx="268" cy="152" r="2.2"/><circle cx="120" cy="112" r="1.6"/></g>`;
    fox = `<g transform="translate(146 196) scale(1.55)">${foxCubMarkup(p, 0, false)}</g>`;
  } else if (v === 1) {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-night)"/>` +
      starsMarkup(9133, 28, 320, 150) +
      `<circle cx="252" cy="56" r="56" fill="url(#${p}-glow)" opacity=".55"/>` +
      `<path d="M262 34 A27 27 0 1 0 262 88 A21 21 0 1 1 262 34Z" fill="#fff3c2"/>` +
      `<g fill="url(#${p}-cloud)" opacity=".95">` +
      `<ellipse cx="154" cy="164" rx="86" ry="30"/><ellipse cx="96" cy="176" rx="48" ry="19"/>` +
      `<ellipse cx="212" cy="176" rx="52" ry="20"/><ellipse cx="286" cy="190" rx="40" ry="16"/>` +
      `</g>` +
      `<g fill="rgba(255,255,255,.55)"><circle cx="62" cy="118" r="2"/><circle cx="286" cy="132" r="2.2"/><circle cx="118" cy="102" r="1.6"/></g>` +
      `<g fill="none" stroke="#dfe9ff" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M214 116 q8-8 16 0M236 104 q8-8 16 0"/></g>`;
    fox = `<g transform="translate(148 156) scale(1.42)">${foxCubMarkup(p, 1, false)}</g>`;
  } else {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-dawn)"/>` +
      `<circle cx="70" cy="50" r="52" fill="url(#${p}-glow)"/>` +
      `<circle cx="70" cy="50" r="24" fill="#fff8c8"/>` +
      `<path d="M232 206 l18-56 12 40 14-72 16 62 14-40 14 66Z" fill="#0f4b4a" opacity=".72"/>` +
      `<path d="M0 158 Q82 128 168 146 T320 140 V220 H0Z" fill="#17636a"/>` +
      `<path d="M0 184 Q96 162 196 178 T320 172 V220 H0Z" fill="#0d3d45"/>` +
      `<g fill="#e6ff9e" opacity=".8"><circle cx="62" cy="182" r="2"/><circle cx="244" cy="192" r="2"/><circle cx="286" cy="176" r="1.8"/></g>` +
      `<g fill="#bff2ff"><circle cx="184" cy="96" r="2.4"/><circle cx="224" cy="118" r="1.8"/><circle cx="134" cy="112" r="2"/></g>`;
    fox = `<g transform="translate(164 194) scale(1.5)">${foxCubMarkup(p, 2, false)}</g>`;
  }
  return (
    `<svg class="album-photo-svg" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    foxDefs(p) +
    scene +
    fox +
    `</svg>`
  );
}

/** Пустая рамка для фото до первого снимка. */
export function foxPhotoPlaceholderSvg(): string {
  const p = nextPrefix('fxq');
  return (
    `<svg class="album-photo-svg" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    foxDefs(p) +
    `<rect width="320" height="220" fill="#101b3d"/>` +
    `<g fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2.4" stroke-dasharray="7 8" stroke-linecap="round">` +
    `<path d="M96 156 q-22-24 6-44 q10-28 44-26 q22-24 54-6 q30-2 36 26 q28 12 10 40 q-10 24-50 22 h-72 q-22 2-28-12Z"/>` +
    `</g>` +
    `<g fill="rgba(255,255,255,.2)">` +
    `<path d="M128 134 l10-30 16 22Z"/><path d="M176 134 l-4-30 16 20Z"/>` +
    `<circle cx="156" cy="122" r="20"/>` +
    `</g>` +
    `</svg>`
  );
}

/** Лисёнок на траве Изумрудного мыса в главном меню (крупный, читаемый на телефоне). */
export function foxCapeMarkup(prefix: string, x = 78, y = 596, scale = 1.18): string {
  return `<g class="cape-fox cape-place" transform="translate(${x} ${y}) scale(${scale})">${foxCubMarkup(prefix, 0)}</g>`;
}
