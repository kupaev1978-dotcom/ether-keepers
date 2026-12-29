/** Монохромные SVG-эмблемы шести способностей Искры (Резонанс Эфира). */
const ICONS: Record<string, string> = {
  fire: '<path d="M12 2c1.5 3 3.6 4.6 3.6 7.6A3.6 3.6 0 0 1 12 13.2 3.6 3.6 0 0 1 8.4 9.6c0-1.2.5-2.2 1.2-3 .3 1 .9 1.6 1.6 2C11.2 6.4 11 4 12 2Z"/><path d="M12 13.2c2.8 0 5 2.2 5 4.8S14.8 22 12 22s-5-1.4-5-4 2.2-4.8 5-4.8Z"/><path d="M12 17v3"/>',
  bolt: '<path d="M13 2 5 13h5l-1 9 8-11h-5l1-9Z"/>',
  whirl: '<path d="M12 4a8 8 0 1 0 8 8"/><path d="M12 8a4 4 0 1 0 4 4"/><path d="M20 4v4h-4"/>',
  star: '<path d="m12 2 2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.2 1.3-6.6L2.5 9l6.6-.8L12 2Z"/><path d="M12 7v6"/>',
  crystal: '<path d="m12 2 7 6-7 14L5 8l7-6Z"/><path d="M5 8h14M12 2v20M9 8l3-6 3 6"/>',
  heart: '<path d="M12 21S3 14.8 3 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.8C21 14.8 12 21 12 21Z"/><path d="M12 8v6l2.5 1.5"/>',
  steam: '<path d="M8 3c-2 3 2 4.5 0 8s2 5 0 9"/><path d="M13 2c-2 3 2 4.5 0 8s2 5 0 9"/><path d="M18 4c-1.6 2.4 1.6 3.6 0 6.4s1.6 4 0 6.4"/>',
  plasma: '<circle cx="12" cy="12" r="8"/><path d="M13 6 9 13h3.5L11 19l5-7.5h-3.5L13 6Z"/>',
  thunder: '<path d="m12 2 7 5-7 15L5 7l7-5Z"/><path d="M13 7 9.5 13H12l-1 4.5 4-6h-2.5L13 7Z"/>',
};

export function abilityIcon(id: string, size = 22): string {
  const body = ICONS[id] ?? ICONS.star!;
  return (
    `<svg class="ability-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
    `stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
  );
}
