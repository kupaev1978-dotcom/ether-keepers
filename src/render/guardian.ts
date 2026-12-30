/**
 * Освобождённый Корнестраж: процедурная SVG-фигурка мирного древесного
 * стража для сцены Изумрудного мыса. Без внешних ассетов.
 */

/** Освобождённый Корнестраж на траве Изумрудного мыса после победы над ним. */
export function guardianCapeMarkup(prefix: string, x = 158, y = 600, scale = 1.32): string {
  const p = prefix;
  return (
    `<g class="cape-guardian cape-place" transform="translate(${x} ${y}) scale(${scale})">` +
    `<defs>` +
    `<linearGradient id="${p}-gtrunk" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e8bd87"/><stop offset=".55" stop-color="#ab7850"/><stop offset="1" stop-color="#654430"/></linearGradient>` +
    `<radialGradient id="${p}-gcanopy" cx=".42" cy=".28" r=".82"><stop stop-color="#f2ffd0"/><stop offset=".42" stop-color="#9be487"/><stop offset="1" stop-color="#2c9a6d"/></radialGradient>` +
    `<radialGradient id="${p}-gheart" cx=".5" cy=".5" r=".5"><stop stop-color="#fff8bd"/><stop offset=".45" stop-color="#7dffc4" stop-opacity=".9"/><stop offset="1" stop-color="#48e0a4" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<ellipse cx="0" cy="2" rx="28" ry="6" fill="rgba(8,18,30,0.34)"/>` +
    `<g stroke="#3a2418" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="M-14 1 C-24 0 -30 -4 -35 -2 C-28 4 -19 5 -12 6 Z" fill="#6f4a32"/>` +
    `<path d="M14 1 C24 0 30 -4 35 -2 C28 4 19 5 12 6 Z" fill="#6f4a32"/>` +
    `<path d="M-6 1 C-10 4 -17 6 -22 8 C-14 8 -8 6 -3 4 Z" fill="#5d3e2b"/>` +
    `<path d="M6 1 C10 4 17 6 22 8 C14 8 8 6 3 4 Z" fill="#5d3e2b"/>` +
    `</g>` +
    `<g stroke="#3a2418" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="M-10 -32 C-22 -36 -30 -46 -31 -58 C-25 -50 -18 -45 -10 -43" fill="url(#${p}-gtrunk)"/>` +
    `<path d="M10 -32 C22 -36 30 -46 31 -58 C25 -50 18 -45 10 -43" fill="url(#${p}-gtrunk)"/>` +
    `<path d="M-14 -4 C-15 -18 -14 -34 -12 -48 C-10 -56 10 -56 12 -48 C14 -34 15 -18 14 -4 C10 1 -10 1 -14 -4 Z" fill="url(#${p}-gtrunk)"/>` +
    `</g>` +
    `<path d="M-8 -7 C-9 -20 -8 -34 -6 -46" fill="none" stroke="rgba(255,225,180,0.35)" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M6 -12 C7 -22 7 -32 5 -42" fill="none" stroke="rgba(52,30,18,0.35)" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-2" r="24" fill="none"/>` +
    `<g class="guardian-heart">` +
    `<circle cx="0" cy="-24" r="17" fill="url(#${p}-gheart)"/>` +
    `<path d="M0 -18 C-9 -24 -11 -31 -6 -35 C-3 -37 0 -34 0 -31 C0 -34 3 -37 6 -35 C11 -31 9 -24 0 -18 Z" fill="#b9ffd9" stroke="#3a2418" stroke-width="1.6"/>` +
    `</g>` +
    `<g fill="url(#${p}-gcanopy)" stroke="#2b5d43" stroke-width="2.4" stroke-linejoin="round">` +
    `<ellipse cx="-20" cy="-56" rx="21" ry="15"/>` +
    `<ellipse cx="20" cy="-56" rx="21" ry="15"/>` +
    `<ellipse cx="0" cy="-68" rx="28" ry="21"/>` +
    `<ellipse cx="-27" cy="-44" rx="13" ry="10"/>` +
    `<ellipse cx="27" cy="-44" rx="13" ry="10"/>` +
    `</g>` +
    `<g fill="#e8ffc4" opacity="0.85">` +
    `<circle cx="-16" cy="-66" r="2.6"/>` +
    `<circle cx="14" cy="-72" r="2.2"/>` +
    `<circle cx="-2" cy="-80" r="2"/>` +
    `<circle cx="27" cy="-55" r="2"/>` +
    `</g>` +
    `<g class="guardian-face">` +
    `<circle cx="-6" cy="-42" r="2.6" fill="#2a1a12"/>` +
    `<circle cx="6" cy="-42" r="2.6" fill="#2a1a12"/>` +
    `<circle cx="-5" cy="-43" r="0.9" fill="#fff"/>` +
    `<circle cx="7" cy="-43" r="0.9" fill="#fff"/>` +
    `<path d="M-5 -36 Q0 -32 5 -36" fill="none" stroke="#2a1a12" stroke-width="2" stroke-linecap="round"/>` +
    `</g>` +
    `<path d="M-14 -50 Q-8 -54 -3 -50" fill="none" stroke="#4c3627" stroke-width="2" stroke-linecap="round" opacity="0.7"/>` +
    `<path d="M3 -50 Q8 -54 14 -50" fill="none" stroke="#4c3627" stroke-width="2" stroke-linecap="round" opacity="0.7"/>` +
    `</g>`
  );
}
