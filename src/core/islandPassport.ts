export interface IslandPassportBuilding {
  id: string;
  name: string;
  restoredAsset: string | null;
  ruinedAsset: string | null;
  site: string;
}

export interface IslandPassport {
  id: number;
  name: string;
  assets: {
    verticalBackground: string | null;
    storyPanorama: string | null;
    residentPortrait: string | null;
    mobileBackground: string | null;
  };
  buildings: IslandPassportBuilding[];
  resident: { portraitStatus: string };
  boss: { id: string | null; status: string; portrait: string | null };
  audio: { musicTheme: string | null; ambientSound: string | null; status: string };
  completeness: {
    hasVerticalBackground: boolean;
    hasStoryPanorama: boolean;
    hasResidentPortrait: boolean;
    hasSixBuildingPairs: boolean;
    hasMechanic: boolean;
    hasBoss: boolean;
    hasBossPortrait: boolean;
    hasAudio: boolean;
    readyForRelease: boolean;
  };
}

const REQUIRED_BUILDINGS = 6;

export function validateIslandPassport(passport: IslandPassport): string[] {
  const issues: string[] = [];
  if (!Number.isInteger(passport.id) || passport.id < 1) issues.push('invalid island id');
  if (!passport.name.trim()) issues.push('missing island name');
  if (!passport.assets.verticalBackground) issues.push('missing vertical background');
  if (!passport.assets.storyPanorama) issues.push('missing story panorama');
  if (!passport.assets.mobileBackground) issues.push('missing mobile background');
  if (!passport.assets.residentPortrait || passport.resident.portraitStatus !== 'ready') issues.push('missing resident portrait');

  const buildings = passport.buildings ?? [];
  if (buildings.length !== REQUIRED_BUILDINGS) issues.push(`expected ${REQUIRED_BUILDINGS} buildings`);
  if (new Set(buildings.map((building) => building.id)).size !== buildings.length) issues.push('duplicate building id');
  if (new Set(buildings.map((building) => building.site)).size !== buildings.length) issues.push('duplicate restoration site');
  for (const building of buildings) {
    if (!building.restoredAsset || !building.ruinedAsset) issues.push(`incomplete building pair: ${building.id}`);
  }

  if (!passport.boss.id || passport.boss.status !== 'ready') issues.push('missing boss');
  if (!passport.boss.portrait) issues.push('missing boss portrait');
  if (!passport.audio.musicTheme || !passport.audio.ambientSound || passport.audio.status !== 'ready') issues.push('missing audio');

  const completeness = passport.completeness;
  if (!completeness.hasVerticalBackground || !completeness.hasStoryPanorama || !completeness.hasResidentPortrait) issues.push('incomplete scene assets');
  if (!completeness.hasSixBuildingPairs || !completeness.hasMechanic || !completeness.hasBoss || !completeness.hasBossPortrait || !completeness.hasAudio) issues.push('incomplete island feature set');
  if (!completeness.readyForRelease) issues.push('passport is not marked ready');
  return [...new Set(issues)];
}

export function isIslandPassportReady(passport: IslandPassport): boolean {
  return validateIslandPassport(passport).length === 0;
}
