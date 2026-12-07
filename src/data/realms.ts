import {
  GridSizeKey,
  InnovationBlueprint,
  RealmConfig,
  RealmId,
  WorkshopItem,
} from '../types/maze';

export const REALM_CONFIGS: Record<RealmId, RealmConfig> = {
  'doodle-dreamscape': {
    id: 'doodle-dreamscape',
    name: 'Cloud & Heart Sketch',
    tagline: 'Midnight textile corridors trimmed with teal piping, lilac clouds, and phase-shifting hearts.',
    mechanicTitle: 'Phase-Shift Cloud Gates',
    mechanicSummary:
      'Weave past patrol sentinels and flip Heart Pads to swap lilac & teal cloud barriers before your moves run out.',
    controlsHint: 'Time your polarity flips around patrolling sentinels.',
    objectiveLabel: 'Flip Heart Pads to clear Cloud Gates',
    palette: {
      canvasBg: '#090E24',
      floorBg: '#10183B',
      floorAlt: '#15204B',
      wallFill: '#1B2554',
      wallStroke: '#2DD4BF',
      pipingAccent: '#2DD4BF',
      primaryAccent: '#C084FC',
      secondaryAccent: '#60A5FA',
      playerColor: '#5EEAD4',
      exitColor: '#F472B6',
    },
    scaleNotes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  },
  'starlight-orbit': {
    id: 'starlight-orbit',
    name: 'Starlight Orbit',
    tagline: 'Deep cosmos starfield with ringed planets, firework constellations, and a plush bunny explorer.',
    mechanicTitle: 'Orbital Planet Warps',
    mechanicSummary:
      'Collect 4 Star Shards across deep space while dodging patrol comets and riding Ringed Planet warps.',
    controlsHint: 'Use Planet Warps to bypass sentinel-guarded lanes.',
    objectiveLabel: 'Star Shards Collected',
    palette: {
      canvasBg: '#070C1F',
      floorBg: '#0E1638',
      floorAlt: '#131E49',
      wallFill: '#182459',
      wallStroke: '#7DD3FC',
      pipingAccent: '#93C5FD',
      primaryAccent: '#F9A8D4',
      secondaryAccent: '#38BDF8',
      playerColor: '#FFF1F2',
      exitColor: '#38BDF8',
    },
    scaleNotes: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
  },
  'kaleidoscope-wing': {
    id: 'kaleidoscope-wing',
    name: 'Kaleidoscope Wings',
    tagline: 'Symmetrical butterfly and dragonfly stained-glass geometry in orchid, cyan, and coral.',
    mechanicTitle: 'Bilateral Mirror & Thorns',
    mechanicSummary:
      'Steer both wings simultaneously around asymmetric Void Thorns to activate 3 paired Prism Diamonds.',
    controlsHint: 'Watch your Mirror Twin—neither token may touch a Void Thorn.',
    objectiveLabel: 'Prism Pairs Aligned',
    palette: {
      canvasBg: '#110C2A',
      floorBg: '#19143D',
      floorAlt: '#211A4E',
      wallFill: '#292060',
      wallStroke: '#2DD4BF',
      pipingAccent: '#2DD4BF',
      primaryAccent: '#E879F9',
      secondaryAccent: '#FB7185',
      playerColor: '#2DD4BF',
      exitColor: '#F472B6',
    },
    scaleNotes: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25],
  },
  'frosted-capsule': {
    id: 'frosted-capsule',
    name: 'Frosted Pearl Capsule',
    tagline: 'Translucent bear-ear dome housing ice-blue tactile pearl spheres and sliding frosted barriers.',
    mechanicTitle: 'Kinetic Pearl Surge',
    mechanicSummary:
      'Sweep up 4 blue Pearls while evading capsule sentinels to charge a surge strong enough to shatter twin Bead Gates.',
    controlsHint: 'Collect all 4 Pearls before approaching the Bead Gates.',
    objectiveLabel: 'Pearls Charged',
    palette: {
      canvasBg: '#0B172B',
      floorBg: '#122442',
      floorAlt: '#183056',
      wallFill: '#214070',
      wallStroke: '#93C5FD',
      pipingAccent: '#60A5FA',
      primaryAccent: '#38BDF8',
      secondaryAccent: '#BFDBFE',
      playerColor: '#E0F2FE',
      exitColor: '#38BDF8',
    },
    scaleNotes: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25],
  },
  'patisserie-vault': {
    id: 'patisserie-vault',
    name: 'Sweet Vault Bakery',
    tagline: 'Striped lilac awnings, frosted macarons and cakes, rhythmic shutters, and a brass lock-and-key gate.',
    mechanicTitle: '4-Step Chrono-Recipe',
    mechanicSummary:
      'Collect 1. Macaron, 2. Donut, 3. Cake, and 4. Berry Tart in exact sequence while timing rhythmic awning shutters.',
    controlsHint: 'Follow the numbered rings (1 -> 2 -> 3 -> 4) and watch shutter beats.',
    objectiveLabel: 'Recipe Steps Forged',
    palette: {
      canvasBg: '#1B0D26',
      floorBg: '#271538',
      floorAlt: '#311B45',
      wallFill: '#42205A',
      wallStroke: '#F472B6',
      pipingAccent: '#2DD4BF',
      primaryAccent: '#F472B6',
      secondaryAccent: '#FBBF24',
      playerColor: '#FDE68A',
      exitColor: '#FBBF24',
    },
    scaleNotes: [261.63, 293.66, 349.23, 392.0, 440.0, 523.25],
  },
};

export const REALM_LIST: RealmConfig[] = [
  REALM_CONFIGS['doodle-dreamscape'],
  REALM_CONFIGS['starlight-orbit'],
  REALM_CONFIGS['kaleidoscope-wing'],
  REALM_CONFIGS['frosted-capsule'],
  REALM_CONFIGS['patisserie-vault'],
];

export const GRID_DIMENSIONS: Record<GridSizeKey, { cols: number; rows: number; label: string }> = {
  compact: { cols: 13, rows: 13, label: 'Tactical 13x13' },
  standard: { cols: 15, rows: 15, label: 'Standard 15x15' },
  large: { cols: 17, rows: 17, label: 'Deep 17x17' },
  grand: { cols: 21, rows: 21, label: 'Grand 21x21' },
};

export interface CampaignStage {
  stage: number;
  realmId: RealmId;
  sizeKey: GridSizeKey;
  title: string;
  rewardGems: number;
  sentinelCount: number;
}

export const CAMPAIGN_STAGES: CampaignStage[] = [
  { stage: 1, realmId: 'doodle-dreamscape', sizeKey: 'compact', title: 'Cloud Gate Gauntlet', rewardGems: 50, sentinelCount: 1 },
  { stage: 2, realmId: 'starlight-orbit', sizeKey: 'compact', title: 'Comet Patrol Orbit', rewardGems: 65, sentinelCount: 2 },
  { stage: 3, realmId: 'kaleidoscope-wing', sizeKey: 'compact', title: 'Thorn Wing Mirror', rewardGems: 80, sentinelCount: 1 },
  { stage: 4, realmId: 'frosted-capsule', sizeKey: 'standard', title: 'Twin Bead Breach', rewardGems: 95, sentinelCount: 2 },
  { stage: 5, realmId: 'patisserie-vault', sizeKey: 'standard', title: 'Rhythmic Locksmith', rewardGems: 110, sentinelCount: 2 },
  { stage: 6, realmId: 'doodle-dreamscape', sizeKey: 'large', title: 'Polarity Labyrinth', rewardGems: 130, sentinelCount: 3 },
  { stage: 7, realmId: 'starlight-orbit', sizeKey: 'large', title: 'Deep Nebula Slingshot', rewardGems: 150, sentinelCount: 3 },
  { stage: 8, realmId: 'kaleidoscope-wing', sizeKey: 'large', title: 'Shattered Symmetry', rewardGems: 175, sentinelCount: 2 },
  { stage: 9, realmId: 'frosted-capsule', sizeKey: 'grand', title: 'Subzero Pearl Vault', rewardGems: 200, sentinelCount: 4 },
  { stage: 10, realmId: 'patisserie-vault', sizeKey: 'grand', title: 'Grand Confection Cipher', rewardGems: 250, sentinelCount: 4 },
];

export const WORKSHOP_ITEMS: WorkshopItem[] = [
  {
    id: 'realm-auto',
    kind: 'skin',
    name: 'Realm Signature Token',
    description: 'Adapts automatically to each realm motif.',
    cost: 0,
    previewColor: '#2DD4BF',
  },
  {
    id: 'plush-bunny',
    kind: 'skin',
    name: 'Starlight Bunny',
    description: 'Fluffy cream bunny with pastel pink ears in any realm.',
    cost: 60,
    previewColor: '#F9A8D4',
  },
  {
    id: 'pearl-bear',
    kind: 'skin',
    name: 'Frosted Bear Crest',
    description: 'Translucent sky-blue bear emblem from the capsule dome.',
    cost: 90,
    previewColor: '#60A5FA',
  },
  {
    id: 'monarch-crest',
    kind: 'skin',
    name: 'Prism Butterfly',
    description: 'Radiant orchid & cyan wings that shimmer as you glide.',
    cost: 120,
    previewColor: '#E879F9',
  },
  {
    id: 'macaron-crown',
    kind: 'skin',
    name: 'Glazed Macaron',
    description: 'Mint-and-berry patisserie charm with golden sparkle.',
    cost: 150,
    previewColor: '#FBBF24',
  },
  {
    id: 'none',
    kind: 'trail',
    name: 'Clean Floor',
    description: 'Minimalist path markers without extra glow.',
    cost: 0,
    previewColor: '#64748B',
  },
  {
    id: 'teal-glow',
    kind: 'trail',
    name: 'Teal Piping Thread',
    description: 'Stitches a crisp turquoise ribbon behind your steps.',
    cost: 50,
    previewColor: '#2DD4BF',
  },
  {
    id: 'starlight-dots',
    kind: 'trail',
    name: 'Constellation Dust',
    description: 'Leaves tiny twinkling starlight specks in visited tiles.',
    cost: 100,
    previewColor: '#BAE6FD',
  },
  {
    id: 'bubble-pearls',
    kind: 'trail',
    name: 'Pearl Bead Wake',
    description: 'Drops shimmering periwinkle micro-pearls along your route.',
    cost: 140,
    previewColor: '#818CF8',
  },
];

export const INNOVATION_BLUEPRINTS: InnovationBlueprint[] = [
  {
    id: 'spatial-sonar',
    index: '01.',
    title: 'Predictive Echo Sonar',
    patternOrigin: 'Starlight Orbit & Cloud Sketch',
    summary:
      'Replaces static arrow hints with a limited-charge radial wave computed via client-side BFS. Lighting ripples reveal hidden corridors and project the next 6 optimal steps.',
    jsTechnique: 'HTML5 Canvas radial light mask + timestamped cell luminance decay + BFS path queue.',
    modifierKey: 'sonarFog',
    demoRealm: 'starlight-orbit',
  },
  {
    id: 'bilateral-twin',
    index: '02.',
    title: 'Bilateral Mirror & Asymmetric Thorns',
    patternOrigin: 'Kaleidoscope Wings',
    summary:
      'Procedural symmetric maze carving paired with joint-state BFS lets asymmetric Void Thorns sit on one wing while guaranteeing a valid path for both tokens simultaneously.',
    jsTechnique: 'Mirrored recursive backtracker + joint (player, twin) collision verification.',
    demoRealm: 'kaleidoscope-wing',
  },
  {
    id: 'phase-folding',
    index: '03.',
    title: 'Phase-Shift Polarity Folding',
    patternOrigin: 'Cloud & Heart Sketch',
    summary:
      'Heart Resonance Pads invert corridor polarity between Lilac and Teal states—verified at generation time using multi-state BFS (x, y, phase).',
    jsTechnique: 'State-space graph solver (Coord x Polarity) guaranteeing 100% solvability before render.',
    demoRealm: 'doodle-dreamscape',
  },
  {
    id: 'kinetic-beads',
    index: '04.',
    title: 'Tactile Capsule Pearl Surge',
    patternOrigin: 'Frosted Pearl Capsule',
    summary:
      'Transforms collectible counters into physical momentum: gathering 4 micro-pearls unlocks a shatter wave that clears jammed capsule barriers on contact.',
    jsTechnique: 'Zero-dependency Canvas particle burst + spring-interpolated player token smoothing.',
    demoRealm: 'frosted-capsule',
  },
  {
    id: 'chrono-recipe',
    index: '05.',
    title: '4-Step Chrono-Recipe & Shutters',
    patternOrigin: 'Sweet Vault Bakery',
    summary:
      'Combines ordered 4-step sequence collection (1. Macaron -> 2. Donut -> 3. Cake -> 4. Tart) with rhythmic awning shutters and sentinel patrols.',
    jsTechnique: 'Deterministic modulo move-tick gates paired with ordered state progression.',
    modifierKey: 'chronoRhythm',
    demoRealm: 'patisserie-vault',
  },
  {
    id: 'temporal-rewind',
    index: '06.',
    title: 'Turn-Based Sentinels & Rewind',
    patternOrigin: 'All Five Realms (PWA Core)',
    summary:
      'Deterministic patrolling sentinels preview their next step on the floor so players outmaneuver patrols tactically—with full snapshot undo and offline PWA caching.',
    jsTechnique: 'Patrol vector loop + MoveSnapshot ring buffer + Service Worker precaching.',
    modifierKey: 'braidedLoops',
    demoRealm: 'doodle-dreamscape',
  },
];
