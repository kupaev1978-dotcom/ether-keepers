/**
 * Облачный лисёнок: процедурная SVG-графика для альбома обитателей,
 * фотографий и маленькой фигурки на Изумрудном мысе. Без внешних ассетов.
 */

import foxSpriteUrl from '../assets/characters/fox.webp';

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
      tail: 'M-20 -18 C-38 -21 -59 -10 -66 -28 C-73 -46 -58 -66 -40 -63 C-25 -61 -18 -49 -24 -39 C-30 -29 -43 -32 -46 -41 C-51 -29 -40 -21 -25 -26 L-13 -25 Z',
      tip: 'M-64 -36 C-66 -51 -54 -64 -42 -63 C-48 -54 -51 -44 -49 -34 C-54 -31 -60 -32 -64 -36 Z',
    };
  }
  if (variant === 2) {
    return {
      tail: 'M-20 -18 C-39 -25 -55 -45 -45 -62 C-34 -80 -10 -74 -8 -56 C-7 -43 -20 -36 -31 -43 C-40 -49 -35 -61 -27 -64 C-41 -65 -46 -50 -38 -37 C-32 -27 -23 -24 -14 -25 Z',
      tip: 'M-42 -61 C-34 -75 -19 -75 -12 -65 C-22 -62 -30 -57 -35 -48 C-41 -50 -44 -55 -42 -61 Z',
    };
  }
  return {
    tail: 'M-20 -18 C-41 -23 -60 -15 -66 -33 C-72 -51 -58 -68 -40 -64 C-25 -61 -18 -48 -25 -38 C-32 -28 -45 -31 -47 -41 C-53 -28 -39 -20 -24 -26 L-13 -25 Z',
    tip: 'M-64 -40 C-66 -54 -55 -66 -42 -64 C-49 -54 -51 -44 -48 -34 C-54 -31 -60 -34 -64 -40 Z',
  };
}

function foxEyesMarkup(variant: number): string {
  if (variant === 2) {
    return (
      `<g class="fox-eyes">` +
      `<path d="M-11 -55q3 3 6 0" fill="none" stroke="#38251c" stroke-width="2.2" stroke-linecap="round"/>` +
      `<ellipse cx="8" cy="-55" rx="2.5" ry="3.1" fill="#38251c"/><circle cx="9" cy="-56" r=".9" fill="#fff"/>` +
      `</g>`
    );
  }
  return (
    `<g class="fox-eyes">` +
    `<ellipse cx="-8" cy="-55" rx="2.5" ry="3.1" fill="#38251c"/><ellipse cx="8" cy="-55" rx="2.5" ry="3.1" fill="#38251c"/>` +
    `<circle cx="-7" cy="-56" r=".9" fill="#fff"/><circle cx="9" cy="-56" r=".9" fill="#fff"/>` +
    `</g>`
  );
}

function foxHeadMarkup(variant: number): string {
  const tilt = variant === 1 ? ' transform="rotate(-9 0 -38)"' : variant === 2 ? ' transform="rotate(5 0 -38)"' : '';
  const earL = variant === 2 ? 'M-14 -61 Q-23 -73 -21 -88 Q-9 -78 -4 -63Z' : 'M-14 -61 Q-21 -76 -18 -88 Q-7 -78 -4 -63Z';
  const earR = variant === 2 ? 'M14 -61 Q23 -73 21 -88 Q9 -78 4 -63Z' : 'M14 -61 Q21 -76 18 -88 Q7 -78 4 -63Z';
  return (
    `<g class="fox-head"${tilt}>` +
    `<path d="${earL}" fill="url(#FOX_FUR)" stroke="#603a28" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="${earR}" fill="url(#FOX_FUR)" stroke="#603a28" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="M-16 -65Q-15 -77 -11 -79L-8 -63Z" fill="#e99578" opacity=".86"/>` +
    `<path d="M16 -65Q15 -77 11 -79L8 -63Z" fill="#e99578" opacity=".86"/>` +
    `<path d="M0 -75Q-17 -75 -22 -60Q-25 -49 -19 -41Q-13 -33 0 -34Q13 -33 19 -41Q25 -49 22 -60Q17 -75 0 -75Z" fill="url(#FOX_FUR)" stroke="#603a28" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="M-18 -61Q-12 -57 -8 -51Q-5 -45 0 -43Q5 -45 8 -51Q12 -57 18 -61L15 -45Q8 -38 0 -39Q-8 -38 -15 -45Z" fill="#fff0d8"/>` +
    `<ellipse cx="-8" cy="-54" rx="3.7" ry="5.1" fill="#fff4df"/>` +
    `<ellipse cx="8" cy="-54" rx="3.7" ry="5.1" fill="#fff4df"/>` +
    `<path d="M-4 -43Q0 -46 4 -43L1 -40Q0 -39 -1 -40Z" fill="#57362a"/>` +
    `<path class="fox-mouth" d="M0 -40Q-1 -36 -5 -36M0 -40Q1 -36 5 -36" fill="none" stroke="#603a28" stroke-width="1.5" stroke-linecap="round"/>` +
    foxEyesMarkup(variant) +
    `<g class="fox-lids"><path d="M-12 -54Q-8 -50 -4 -54M4 -54Q8 -50 12 -54" fill="none" stroke="#38251c" stroke-width="2.2" stroke-linecap="round"/></g>` +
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
    `<ellipse cx="-2" cy="2" rx="39" ry="6.5" fill="rgba(8,18,30,0.34)"/>` +
    `<path class="fox-tail" d="${tail.tail}" fill="url(#${p}-fur)" stroke="#603a28" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<path d="${tail.tip}" fill="#fff0d8" stroke="#e7c9a4" stroke-width=".8" stroke-linejoin="round"/>` +
    `<g class="fox-body" stroke="#603a28" stroke-width="2" stroke-linejoin="round">` +
    `<path d="M-24 -23Q-23 -36 -9 -40Q8 -43 23 -33Q31 -27 28 -17L20 -12Q7 -8 -10 -11Q-24 -13 -27 -19Z" fill="url(#${p}-fur)"/>` +
    `<path d="M2 -37Q15 -39 24 -31Q30 -26 27 -19L20 -13Q14 -14 9 -19Q9 -29 2 -37Z" fill="#ffc17d" opacity=".75" stroke="none"/>` +
    `<path d="M-2 -34Q-8 -26 -5 -14Q1 -9 11 -12Q14 -21 7 -33Z" fill="#fff0d8" stroke="none"/>` +
    `<path d="M-19 -19Q-20 -9 -17 -2Q-15 1 -11 0Q-8 -2 -10 -7L-9 -18M7 -17Q8 -8 10 -2Q12 2 16 0Q19 -2 16 -8L16 -18" fill="url(#${p}-fur)"/>` +
    `<path d="M-18 -4Q-14 -2 -10 -4M10 -4Q14 -2 18 -4" fill="none" stroke="#fff0d8" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M-18 -29Q-10 -36 -2 -35M4 -36Q14 -36 21 -29" fill="none" stroke="#ffe0ad" stroke-width="1.1" stroke-linecap="round" opacity=".72"/>` +
    `</g>` +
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

function albumFoxSprite(x: number, y: number, width: number, height: number, variant = 0): string {
  const rotation = variant === 1 ? -2.5 : variant === 2 ? 2.5 : 0;
  return `<image class="album-fox-real" href="${foxSpriteUrl}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" transform="rotate(${rotation} ${x + width / 2} ${y + height})"/>`;
}

/** Сцена жизни лисёнка в альбоме: используется для поглаживания. */
export function foxHabitatSvg(): string {
  const p = nextPrefix('fxh');
  return (
    `<svg class="album-fox-svg" viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    foxDefs(p) +
    foxHabitatBackdrop(p) +
    `<ellipse class="album-fox-aura" cx="166" cy="158" rx="67" ry="16"/>` +
    albumFoxSprite(112, 25, 112, 143) +
    `</svg>`
  );
}

/** Фотография лисёнка: пять детерминированных сюжетов по кругу. */
export function foxPhotoSvg(variant: number): string {
  const p = nextPrefix('fxp');
  const v = ((Math.floor(variant) % 5) + 5) % 5;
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
    fox = `<ellipse class="album-fox-aura" cx="146" cy="201" rx="64" ry="13"/>${albumFoxSprite(92, 54, 112, 151, 0)}`;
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
    fox = `<ellipse class="album-fox-aura" cx="148" cy="178" rx="58" ry="12"/>${albumFoxSprite(100, 26, 98, 151, 1)}`;
  } else if (v === 2) {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-dawn)"/>` +
      `<circle cx="70" cy="50" r="52" fill="url(#${p}-glow)"/>` +
      `<circle cx="70" cy="50" r="24" fill="#fff8c8"/>` +
      `<path d="M232 206 l18-56 12 40 14-72 16 62 14-40 14 66Z" fill="#0f4b4a" opacity=".72"/>` +
      `<path d="M0 158 Q82 128 168 146 T320 140 V220 H0Z" fill="#17636a"/>` +
      `<path d="M0 184 Q96 162 196 178 T320 172 V220 H0Z" fill="#0d3d45"/>` +
      `<g fill="#e6ff9e" opacity=".8"><circle cx="62" cy="182" r="2"/><circle cx="244" cy="192" r="2"/><circle cx="286" cy="176" r="1.8"/></g>` +
      `<g fill="#bff2ff"><circle cx="184" cy="96" r="2.4"/><circle cx="224" cy="118" r="1.8"/><circle cx="134" cy="112" r="2"/></g>`;
    fox = `<ellipse class="album-fox-aura" cx="164" cy="201" rx="67" ry="13"/>${albumFoxSprite(98, 50, 118, 154, 2)}`;
  } else if (v === 3) {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-dawn)"/>` +
      `<circle cx="256" cy="52" r="46" fill="url(#${p}-glow)"/>` +
      `<path d="M0 150Q54 126 112 144T224 138T320 146V220H0Z" fill="#1d6c68"/>` +
      `<path d="M0 178Q72 158 142 174T320 166V220H0Z" fill="#104b4d"/>` +
      `<g fill="#c8f28d"><circle cx="42" cy="174" r="2.2"/><circle cx="76" cy="154" r="1.7"/><circle cx="242" cy="170" r="2"/><circle cx="282" cy="184" r="1.8"/></g>` +
      `<path d="M184 174q8-32 16 0M202 174q8-42 16 0M220 174q8-28 16 0" fill="none" stroke="#9be08c" stroke-width="3" stroke-linecap="round"/>`;
    fox = `<ellipse class="album-fox-aura" cx="150" cy="201" rx="65" ry="13"/>${albumFoxSprite(96, 48, 116, 154, 2)}`;
  } else {
    scene =
      `<rect width="320" height="220" fill="url(#${p}-night)"/>` +
      `<g fill="url(#${p}-cloud)" opacity=".9"><ellipse cx="82" cy="78" rx="55" ry="18"/><ellipse cx="136" cy="92" rx="72" ry="22"/><ellipse cx="262" cy="64" rx="64" ry="19"/></g>` +
      `<path d="M0 156Q78 132 150 150T320 142V220H0Z" fill="#203a68"/>` +
      `<path d="M0 184Q82 164 170 180T320 174V220H0Z" fill="#14254b"/>` +
      `<g stroke="#bdefff" stroke-width="2" stroke-linecap="round" opacity=".72"><path d="M52 118l-7 16M84 110l-7 16M272 112l-7 16M300 126l-7 16"/></g>` +
      `<g fill="#fff0a8"><circle cx="42" cy="92" r="2"/><circle cx="218" cy="112" r="1.8"/><circle cx="292" cy="92" r="2.1"/></g>`;
    fox = `<ellipse class="album-fox-aura" cx="154" cy="201" rx="65" ry="13"/>${albumFoxSprite(98, 50, 116, 154, 1)}`;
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

/** Лисёнок на траве Изумрудного мыса: гуляет и радуется поглаживанию. */
export function foxCapeMarkup(prefix: string, x = 96, y = 540, scale = 1.12): string {
  void prefix;
  return (
    `<g class="cape-fox cape-hero cape-place" data-hero="fox" role="button" tabindex="0" aria-label="Погладить лисёнка" transform="translate(${x} ${y}) scale(${scale})">` +
    `<rect class="cape-hit" x="-34" y="-86" width="68" height="92" fill="transparent" pointer-events="all"/>` +
    `<ellipse class="cape-sprite-shadow" cx="0" cy="1" rx="36" ry="5"/>` +
    `<g class="cape-fox-walk"><g class="cape-fox-frame">` +
    `<image class="cape-character-image" href="${foxSpriteUrl}" x="-40" y="-88" width="80" height="88" preserveAspectRatio="xMidYMax meet"/>` +
    `</g>` +
    `<g class="cape-fox-hearts"><path d="M24 -66C14 -80 0 -66 24 -50C48 -66 34 -80 24 -66Z" fill="#ff8ab0" stroke="#fff" stroke-width="1.4"/><path d="M-24 -70C-30 -80 -40 -70 -24 -58C-8 -70 -18 -80 -24 -70Z" fill="#ff6b9d" stroke="#fff" stroke-width="1.2"/></g>` +
    `</g></g>`
  );
}
