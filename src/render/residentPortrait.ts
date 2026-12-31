/** Единый портретный стиль жителей журнала: выразительное лицо, свет, волосы и одежда без emoji-заглушек. */
export function residentPortraitSvg(name: string, accent: string, mood = 'idle'): string {
  const seed = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const hair = ['#2b1838', '#49311f', '#163c4b', '#5a2948'][seed % 4];
  const skin = ['#f1c7a8', '#d89b78', '#f4d2b4', '#b9785d'][seed % 4];
  const garment = ['#263b68', '#3f5b45', '#5a3e73', '#714331'][seed % 4];
  const mouth = mood === 'talk' ? 'M51 78Q60 86 69 78' : 'M51 79Q60 83 69 79';
  return `<svg class="resident-portrait-svg" viewBox="0 0 96 112" role="img" aria-label="Портрет жителя ${name}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="resident-${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${accent}" stop-opacity=".8"/><stop offset="1" stop-color="#11182e" stop-opacity=".2"/></linearGradient></defs>
    <rect x="3" y="3" width="90" height="106" rx="22" fill="url(#resident-${seed})"/>
    <path d="M19 108Q20 82 35 78H61Q76 82 77 108Z" fill="${garment}" stroke="#18233f" stroke-width="3"/>
    <path d="M35 78Q48 90 61 78V95Q48 103 35 95Z" fill="${accent}" opacity=".75"/>
    <path d="M22 52Q16 20 48 14Q80 20 74 52L65 37Q54 24 40 36Z" fill="${hair}" stroke="#18233f" stroke-width="3"/>
    <ellipse cx="48" cy="56" rx="25" ry="29" fill="${skin}" stroke="#18233f" stroke-width="3"/>
    <path d="M32 53Q38 49 43 53M53 53Q58 49 64 53" fill="none" stroke="#18233f" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="38" cy="56" r="2.4" fill="#18233f"/><circle cx="58" cy="56" r="2.4" fill="#18233f"/>
    <path d="M48 57L46 68L51 68" fill="none" stroke="#9c634f" stroke-width="2" stroke-linecap="round"/>
    <path d="${mouth}" fill="none" stroke="#7b3f47" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
}
