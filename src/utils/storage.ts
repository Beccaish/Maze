import { LabModifiers, PlayerProfile, RealmId, TokenSkinId, TrailStyleId } from '../types/maze';

const PROFILE_KEY = 'prismweave_profile_v2';
const MODIFIERS_KEY = 'prismweave_modifiers_v1';

const DEFAULT_PROFILE: PlayerProfile = {
  gems: 30,
  score: 0,
  streak: 0,
  campaignStage: 1,
  unlockedSkins: ['realm-auto'],
  unlockedTrails: ['none'],
  equippedSkin: 'realm-auto',
  equippedTrail: 'none',
  realms: {
    'doodle-dreamscape': { clears: 0, bestMoves: null, bestTimeMs: null, bestStars: 0 },
    'starlight-orbit': { clears: 0, bestMoves: null, bestTimeMs: null, bestStars: 0 },
    'kaleidoscope-wing': { clears: 0, bestMoves: null, bestTimeMs: null, bestStars: 0 },
    'frosted-capsule': { clears: 0, bestMoves: null, bestTimeMs: null, bestStars: 0 },
    'patisserie-vault': { clears: 0, bestMoves: null, bestTimeMs: null, bestStars: 0 },
  },
};

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROFILE);
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...structuredClone(DEFAULT_PROFILE),
      ...parsed,
      realms: { ...structuredClone(DEFAULT_PROFILE.realms), ...(parsed.realms ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_PROFILE);
  }
}

export function savePlayerProfile(profile: PlayerProfile): PlayerProfile {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
  return profile;
}

export function recordStageClear(
  profile: PlayerProfile,
  realmId: RealmId,
  moves: number,
  timeMs: number,
  stars: number,
  earnedGems: number,
  earnedScore: number,
  advanceCampaign: boolean
): PlayerProfile {
  const prev = profile.realms[realmId];
  const next: PlayerProfile = {
    ...profile,
    gems: profile.gems + earnedGems,
    score: profile.score + earnedScore,
    streak: profile.streak + 1,
    campaignStage: advanceCampaign ? Math.min(10, profile.campaignStage + 1) : profile.campaignStage,
    realms: {
      ...profile.realms,
      [realmId]: {
        clears: prev.clears + 1,
        bestMoves: prev.bestMoves === null ? moves : Math.min(prev.bestMoves, moves),
        bestTimeMs: prev.bestTimeMs === null ? timeMs : Math.min(prev.bestTimeMs, timeMs),
        bestStars: Math.max(prev.bestStars, stars),
      },
    },
  };
  return savePlayerProfile(next);
}

export function unlockWorkshopItem(
  profile: PlayerProfile,
  kind: 'skin' | 'trail',
  id: string,
  cost: number
): PlayerProfile {
  if (kind === 'skin') {
    const skinId = id as TokenSkinId;
    if (profile.unlockedSkins.includes(skinId)) {
      return savePlayerProfile({ ...profile, equippedSkin: skinId });
    }
    if (profile.gems < cost) return profile;
    return savePlayerProfile({
      ...profile,
      gems: profile.gems - cost,
      unlockedSkins: [...profile.unlockedSkins, skinId],
      equippedSkin: skinId,
    });
  } else {
    const trailId = id as TrailStyleId;
    if (profile.unlockedTrails.includes(trailId)) {
      return savePlayerProfile({ ...profile, equippedTrail: trailId });
    }
    if (profile.gems < cost) return profile;
    return savePlayerProfile({
      ...profile,
      gems: profile.gems - cost,
      unlockedTrails: [...profile.unlockedTrails, trailId],
      equippedTrail: trailId,
    });
  }
}

export function resetPlayerProfile(): PlayerProfile {
  return savePlayerProfile(structuredClone(DEFAULT_PROFILE));
}

export function loadLabModifiers(): LabModifiers {
  try {
    const raw = localStorage.getItem(MODIFIERS_KEY);
    if (!raw) return { sonarFog: false, braidedLoops: false, chronoRhythm: false };
    return {
      sonarFog: false,
      braidedLoops: false,
      chronoRhythm: false,
      ...JSON.parse(raw),
    };
  } catch {
    return { sonarFog: false, braidedLoops: false, chronoRhythm: false };
  }
}

export function saveLabModifiers(modifiers: LabModifiers) {
  try {
    localStorage.setItem(MODIFIERS_KEY, JSON.stringify(modifiers));
  } catch {
    // Ignore
  }
}
