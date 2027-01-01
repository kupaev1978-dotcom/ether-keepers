import type { BuildingDef } from '../core/islands';

interface IslandBuildingStyle {
  ground: string;
  stone: string;
  roof: string;
  glow: string;
  accent: string;
  detail: string;
}

const STYLES: Record<number, IslandBuildingStyle> = {
  2: { ground: '#123d5b', stone: '#9bc8d4', roof: '#356f88', glow: '#6fe9ff', accent: '#31b6dc', detail: '#d9fbff' },
  3: { ground: '#5b3515', stone: '#d9b46c', roof: '#9c5a21', glow: '#ffd86a', accent: '#f4a62a', detail: '#fff1b0' },
  4: { ground: '#202553', stone: '#a8afd8', roof: '#555aa0', glow: '#d4d8ff', accent: '#aeb7ff', detail: '#f2f3ff' },
  5: { ground: '#35134f', stone: '#b59ad2', roof: '#61318a', glow: '#e3a9ff', accent: '#b967e8', detail: '#f7dcff' },
  6: { ground: '#164a3c', stone: '#a8cfaa', roof: '#397e60', glow: '#9ff5ce', accent: '#55c99a', detail: '#e2fff1' },
  7: { ground: '#48201d', stone: '#c49a87', roof: '#8e3327', glow: '#ffac68', accent: '#ed644c', detail: '#ffe0ae' },
  8: { ground: '#123b50', stone: '#a9d7dc', roof: '#2e7188', glow: '#aaf7ff', accent: '#55d7e6', detail: '#e5ffff' },
  9: { ground: '#25243e', stone: '#9ca6bb', roof: '#454968', glow: '#a4b6ff', accent: '#7c8be8', detail: '#e4e8ff' },
  10: { ground: '#2f1e4c', stone: '#d1b9e7', roof: '#64418d', glow: '#ffe99b', accent: '#bd82ee', detail: '#fff7cf' },
  11: { ground: '#243e51', stone: '#b7d7d6', roof: '#477b91', glow: '#b5ffff', accent: '#71dce0', detail: '#efffff' },
  12: { ground: '#35416c', stone: '#d1d8ed', roof: '#6680bf', glow: '#fff1a2', accent: '#f5d56b', detail: '#fffde6' },
  13: { ground: '#43546c', stone: '#dbe9ef', roof: '#85a8be', glow: '#b8f5ff', accent: '#7bd7e8', detail: '#ffffff' },
  14: { ground: '#3c2456', stone: '#d1b1de', roof: '#724a99', glow: '#f2b8ff', accent: '#bf77e6', detail: '#fff0ff' },
  15: { ground: '#4b241c', stone: '#caa28d', roof: '#9a382a', glow: '#ffbf67', accent: '#ef7547', detail: '#ffe5b4' },
  16: { ground: '#282b59', stone: '#bec7e0', roof: '#525da0', glow: '#a8c8ff', accent: '#8497ed', detail: '#f0f3ff' },
  17: { ground: '#475f70', stone: '#d9e6e5', roof: '#7195a7', glow: '#b9f6ff', accent: '#8ad7e8', detail: '#ffffff' },
  18: { ground: '#4c3e3b', stone: '#d4c0a7', roof: '#806654', glow: '#ffda8a', accent: '#d89856', detail: '#fff0ca' },
  19: { ground: '#36534d', stone: '#c8d5b4', roof: '#617f54', glow: '#d8f79a', accent: '#9ccf68', detail: '#f4ffd8' },
  20: { ground: '#271d3e', stone: '#b2a7c8', roof: '#574377', glow: '#d6a5ff', accent: '#9b6bc9', detail: '#f8e9ff' },
  21: { ground: '#1d3651', stone: '#a9d7e3', roof: '#3d7897', glow: '#a8f3ff', accent: '#59c8e0', detail: '#e7ffff' },
  22: { ground: '#17182f', stone: '#9ea9c8', roof: '#3a3e68', glow: '#b9b5ff', accent: '#786fe0', detail: '#eeeaff' },
};

function safeStyle(islandId: number): IslandBuildingStyle {
  return STYLES[islandId] ?? STYLES[1] ?? STYLES[2]!;
}

function buildingShape(index: number, x: number, y: number, scale: number, s: IslandBuildingStyle, built: boolean): string {
  const opacity = built ? 1 : 0.72;
  const stroke = built ? s.detail : '#596070';
  const roof = built ? s.roof : '#4c505b';
  const stone = built ? s.stone : '#707582';
  const glow = built ? `<circle cx="${x}" cy="${y - 28 * scale}" r="20" fill="${s.glow}" opacity=".18"/>` : '';
  const crack = built ? '' : `<path d="M${x - 18 * scale} ${y - 18 * scale}l9 8-5 12 12 7" fill="none" stroke="#2e3340" stroke-width="2" opacity=".9"/>`;
  const common = `opacity="${opacity}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"`;
  switch (index) {
    case 0:
      return `${glow}<path d="M${x - 48 * scale} ${y}h${96 * scale}l-12 ${10 * scale}h-${72 * scale}z" fill="${stone}" ${common}/><path d="M${x - 43 * scale} ${y - 5 * scale}h${86 * scale}" stroke="${s.accent}" stroke-width="${built ? 3 : 1.5}"/>${crack}`;
    case 1:
      return `${glow}<path d="M${x - 20 * scale} ${y}v-${55 * scale}h${40 * scale}v${55 * scale}z" fill="${stone}" ${common}/><path d="M${x - 25 * scale} ${y - 55 * scale}l25 -${20 * scale} 25 ${20 * scale}z" fill="${roof}" ${common}/><rect x="${x - 6 * scale}" y="${y - 31 * scale}" width="${12 * scale}" height="${18 * scale}" fill="${built ? s.glow : '#3d424d'}" opacity=".8"/>${crack}`;
    case 2:
      return `${glow}<path d="M${x - 38 * scale} ${y}v-${35 * scale}h${76 * scale}v${35 * scale}z" fill="${stone}" ${common}/><path d="M${x - 44 * scale} ${y - 35 * scale}l44 -${30 * scale} 44 ${30 * scale}z" fill="${roof}" ${common}/><path d="M${x - 28 * scale} ${y - 20 * scale}h${56 * scale}" stroke="${s.accent}" stroke-width="3"/>${crack}`;
    case 3:
      return `${glow}<path d="M${x - 30 * scale} ${y}v-${65 * scale}h${60 * scale}v${65 * scale}z" fill="${stone}" ${common}/><path d="M${x - 38 * scale} ${y - 65 * scale}l38 -${25 * scale} 38 ${25 * scale}z" fill="${roof}" ${common}/><path d="M${x - 8 * scale} ${y - 50 * scale}v${18 * scale}" stroke="${s.accent}" stroke-width="4"/>${crack}`;
    case 4:
      return `${glow}<ellipse cx="${x}" cy="${y - 15 * scale}" rx="${34 * scale}" ry="${20 * scale}" fill="${stone}" ${common}/><path d="M${x - 34 * scale} ${y - 15 * scale}v${15 * scale}h${68 * scale}v-${15 * scale}" fill="${roof}" ${common}/><circle cx="${x}" cy="${y - 17 * scale}" r="${10 * scale}" fill="${built ? s.glow : '#545966'}"/>${crack}`;
    default:
      return `${glow}<path d="M${x - 30 * scale} ${y}v-${38 * scale}h${60 * scale}v${38 * scale}z" fill="${stone}" ${common}/><path d="M${x - 37 * scale} ${y - 38 * scale}l37 -${28 * scale} 37 ${28 * scale}z" fill="${roof}" ${common}/><circle cx="${x}" cy="${y - 18 * scale}" r="${7 * scale}" fill="${built ? s.glow : '#545966'}"/>${crack}`;
  }
}

export function islandBuildingsSvg(islandId: number, buildings: BuildingDef[], restored: number, fresh = -1, assets: Record<string, string> = {}): string {
  const s = safeStyle(islandId);
  const positions = [[74, 304, .72], [170, 274, .92], [278, 296, .8], [104, 188, .7], [224, 174, .82], [326, 202, .68]] as const;
  const items = buildings.slice(0, 6).map((building, index) => {
    const [x, y, scale] = positions[index]!;
    const built = index < restored;
    const freshClass = index === fresh ? ' building-fresh' : '';
    const asset = built ? assets[building.id] : assets[`${building.id}-ruined`];
    const visual = asset
      ? `<image href="${asset}" x="${x - 62 * scale}" y="${y - 112 * scale}" width="${124 * scale}" height="${124 * scale}" preserveAspectRatio="xMidYMax meet"/>`
      : buildingShape(index, x, y, scale, s, built);
    return `<g class="island-building${built ? ' building-restored' : ' building-ruined'}${freshClass}" data-building="${index}" role="img" aria-label="${building.name}: ${built ? 'восстановлено' : 'разрушено'}">${visual}<text x="${x}" y="${y + 20}" text-anchor="middle" fill="${s.detail}" opacity=".86" font-size="9" font-family="system-ui">${building.name}</text></g>`;
  }).join('');
  return `<svg class="island-buildings-preview" viewBox="0 0 402 360" role="img" aria-label="Уникальные здания острова ${islandId}"><defs><linearGradient id="ibg-${islandId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.ground}"/><stop offset="1" stop-color="#0b1020"/></linearGradient><radialGradient id="iglow-${islandId}"><stop offset="0" stop-color="${s.glow}" stop-opacity=".35"/><stop offset="1" stop-color="${s.glow}" stop-opacity="0"/></radialGradient></defs><rect width="402" height="360" rx="18" fill="url(#ibg-${islandId})"/><ellipse cx="201" cy="328" rx="174" ry="22" fill="#050812" opacity=".5"/><circle cx="78" cy="68" r="74" fill="url(#iglow-${islandId})"/><path d="M18 325Q92 278 164 304T388 302v58H18z" fill="${s.stone}" opacity=".28"/>${items}</svg>`;
}
