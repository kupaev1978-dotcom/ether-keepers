import type { KeeperId } from '../core/keepers';

export type KeeperMood = 'idle' | 'happy' | 'surprised' | 'sad' | 'talk' | 'reward';

const KEEPER_COLORS: Record<KeeperId, { main: string; dark: string; light: string }> = {
  lyra: { main: '#ffd166', dark: '#9a5c35', light: '#fff0b3' },
  kael: { main: '#67d9ff', dark: '#245d82', light: '#c7f4ff' },
  mira: { main: '#ff8aa0', dark: '#8f3857', light: '#ffd1dc' },
  oren: { main: '#c4b5fd', dark: '#5e4d96', light: '#ede9fe' },
};

const MOOD_MOUTHS: Record<KeeperMood, string> = {
  idle: 'M48 75Q60 82 72 75',
  happy: 'M45 73Q60 89 75 73',
  surprised: 'M54 76Q60 68 66 76Q60 87 54 76Z',
  sad: 'M47 83Q60 72 73 83',
  talk: 'M51 76Q60 86 69 76Q60 81 51 76Z',
  reward: 'M43 71Q60 91 77 71',
};

function hairFor(id: KeeperId, color: string, dark: string): string {
  switch (id) {
    case 'lyra':
      return `<path d="M24 48Q18 18 43 13Q60 2 77 13Q102 18 96 48L82 38Q76 21 60 22Q44 21 38 38Z" fill="${color}" stroke="${dark}" stroke-width="3"/>`;
    case 'kael':
      return `<path d="M23 48Q16 25 31 13Q48 2 60 13Q72 2 89 13Q104 25 97 48L82 35Q73 22 60 31Q47 22 38 35Z" fill="${color}" stroke="${dark}" stroke-width="3"/>`;
    case 'mira':
      return `<path d="M22 52Q15 24 37 12Q57 1 79 12Q101 24 98 52L84 37Q76 24 60 25Q44 24 36 37Z" fill="${color}" stroke="${dark}" stroke-width="3"/><path d="M27 25L16 10L38 17M93 25L104 10L82 17" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`;
    case 'oren':
      return `<path d="M23 48Q17 23 38 12Q60 1 82 12Q103 23 97 48L82 35Q74 20 60 22Q46 20 38 35Z" fill="${color}" stroke="${dark}" stroke-width="3"/><path d="M33 26Q60 8 87 26" fill="none" stroke="${dark}" stroke-width="4"/>`;
  }
}

/** Рисованный портрет хранителя в общем стиле интерфейса. */
export function keeperPortraitSvg(id: KeeperId, mood: KeeperMood = 'idle'): string {
  const palette = KEEPER_COLORS[id];
  const mouth = MOOD_MOUTHS[mood];
  const talkClass = mood === 'talk' ? ' keeper-portrait-talk' : '';
  return `<svg class="keeper-portrait-svg${talkClass}" viewBox="0 0 120 132" role="img" aria-label="Портрет хранителя" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="kp-${id}-${mood}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${palette.light}"/><stop offset=".58" stop-color="${palette.main}"/><stop offset="1" stop-color="${palette.dark}"/></linearGradient>
    </defs>
    <ellipse cx="60" cy="122" rx="39" ry="7" fill="rgba(5,18,30,.28)"/>
    <path d="M25 121Q27 93 42 87H78Q93 93 95 121Z" fill="${palette.dark}" stroke="#1b2148" stroke-width="3"/>
    <path d="M42 88Q60 101 78 88V111Q60 122 42 111Z" fill="${palette.light}" opacity=".82"/>
    ${hairFor(id, palette.main, palette.dark)}
    <ellipse cx="60" cy="54" rx="35" ry="39" fill="url(#kp-${id}-${mood})" stroke="#1b2148" stroke-width="3"/>
    <path d="M40 56Q48 51 55 56M65 56Q72 51 80 56" fill="none" stroke="#1b2148" stroke-width="3" stroke-linecap="round"/>
    <circle cx="48" cy="59" r="3.2" fill="#1b2148"/><circle cx="72" cy="59" r="3.2" fill="#1b2148"/>
    <circle cx="49" cy="58" r="1" fill="#fff"/><circle cx="73" cy="58" r="1" fill="#fff"/>
    <path d="M57 65Q60 68 63 65" fill="none" stroke="${palette.dark}" stroke-width="2" stroke-linecap="round"/>
    <path d="${mouth}" fill="${mood === 'surprised' || mood === 'talk' ? palette.dark : 'none'}" stroke="${palette.dark}" stroke-width="2.5" stroke-linecap="round"/>
    ${mood === 'happy' || mood === 'reward' ? `<path d="M14 30L18 39L27 43L18 47L14 56L10 47L1 43L10 39Z" fill="${palette.light}"/><path d="M106 69L109 76L116 79L109 82L106 89L103 82L96 79L103 76Z" fill="${palette.light}"/>` : ''}
    ${mood === 'sad' ? `<path d="M30 75Q23 81 29 88M90 75Q97 81 91 88" fill="none" stroke="#8fd5e8" stroke-width="3" stroke-linecap="round"/>` : ''}
  </svg>`;
}
