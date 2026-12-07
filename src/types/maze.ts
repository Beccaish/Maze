export type RealmId =
  | 'doodle-dreamscape'
  | 'starlight-orbit'
  | 'kaleidoscope-wing'
  | 'frosted-capsule'
  | 'patisserie-vault';

export type GridSizeKey = 'compact' | 'standard' | 'large' | 'grand';

export type DifficultyMode = 'standard' | 'hardcore';

export type GameState = 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type AppTab = 'play' | 'realms' | 'workshop' | 'lab';

export type TokenSkinId = 'realm-auto' | 'plush-bunny' | 'pearl-bear' | 'monarch-crest' | 'macaron-crown';
export type TrailStyleId = 'none' | 'teal-glow' | 'starlight-dots' | 'bubble-pearls';

export interface Coord {
  x: number;
  y: number;
}

export interface LabModifiers {
  sonarFog: boolean;
  braidedLoops: boolean;
  chronoRhythm: boolean;
}

export interface Sentinel {
  id: string;
  path: Coord[];
  index: number;
  dir: 1 | -1;
}

export type TileFeature =
  | { kind: 'none' }
  | { kind: 'heart-switch'; id: string }
  | { kind: 'cloud-gate'; phase: 0 | 1 }
  | { kind: 'star-shard'; id: string; collected: boolean }
  | { kind: 'planet-warp'; pairId: number; label: string }
  | { kind: 'prism-pad'; id: string; activated: boolean }
  | { kind: 'void-thorn' }
  | { kind: 'pearl-bead'; color: 'sky' | 'periwinkle' | 'cobalt'; id: string; collected: boolean }
  | { kind: 'bead-gate'; shattered: boolean }
  | { kind: 'pastry'; item: 'macaron' | 'donut' | 'cake' | 'tart'; order: number; collected: boolean }
  | { kind: 'awning-shutter'; phaseOffset: number }
  | { kind: 'padlock-gate' }
  | { kind: 'bonus-gem'; id: string; collected: boolean };

export interface MazeCell {
  x: number;
  y: number;
  isWall: boolean;
  feature: TileFeature;
  visited: boolean;
  echoLitUntil: number;
}

export interface MazeLevel {
  realmId: RealmId;
  seed: string;
  sizeKey: GridSizeKey;
  cols: number;
  rows: number;
  grid: MazeCell[][];
  start: Coord;
  twinStart: Coord | null;
  exit: Coord;
  optimalSteps: number;
  moveLimit: number;
  requiredCount: number;
  totalBonusGems: number;
  sentinels: Sentinel[];
}

export interface MoveSnapshot {
  player: Coord;
  twin: Coord | null;
  phase: 0 | 1;
  moves: number;
  collectedIds: string[];
  bonusGemIds: string[];
  shatteredGates: string[];
  pastryIndex: number;
  activatedPads: string[];
  sentinelStates: { index: number; dir: 1 | -1 }[];
}

export interface RealmPalette {
  canvasBg: string;
  floorBg: string;
  floorAlt: string;
  wallFill: string;
  wallStroke: string;
  pipingAccent: string;
  primaryAccent: string;
  secondaryAccent: string;
  playerColor: string;
  exitColor: string;
}

export interface RealmConfig {
  id: RealmId;
  name: string;
  tagline: string;
  mechanicTitle: string;
  mechanicSummary: string;
  controlsHint: string;
  objectiveLabel: string;
  palette: RealmPalette;
  scaleNotes: number[];
}

export interface InnovationBlueprint {
  id: string;
  index: string;
  title: string;
  patternOrigin: string;
  summary: string;
  jsTechnique: string;
  modifierKey?: keyof LabModifiers;
  demoRealm: RealmId;
}

export interface RealmProgress {
  clears: number;
  bestMoves: number | null;
  bestTimeMs: number | null;
  bestStars: number;
}

export interface WorkshopItem {
  id: string;
  kind: 'skin' | 'trail';
  name: string;
  description: string;
  cost: number;
  previewColor: string;
}

export interface PlayerProfile {
  gems: number;
  score: number;
  streak: number;
  campaignStage: number;
  unlockedSkins: TokenSkinId[];
  unlockedTrails: TrailStyleId[];
  equippedSkin: TokenSkinId;
  equippedTrail: TrailStyleId;
  realms: Record<RealmId, RealmProgress>;
}
