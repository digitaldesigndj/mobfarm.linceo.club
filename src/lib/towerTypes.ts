export type McVersionId = '1.21.4' | '1.21.1' | '1.20.6' | '1.20.4';

export type FarmType = 'mob_farm' | 'iron_farm';

export type ArchitectureStyleId = 'brass_deepslate' | 'gothic_stone' | 'sandstone_copper';

export type KillMode = 'auto_campfire' | 'manual_xp' | 'dual_magma';

export type ClockMode = 'live_daytime' | 'flush_countdown' | 'static';

export type OverflowMode = 'double_chest' | 'lava_trash';

export type ViewTab = 'blueprint' | 'configure' | 'sorter' | 'files';

export type CameraPresetId = 'overview' | 'sorter' | 'clock' | 'spawn' | 'top';

export interface McVersionMeta {
  id: McVersionId;
  label: string;
  packFormat: number;
  singularFolders: boolean; // 1.20.5+ uses function/ instead of functions/
  useComponents: boolean;   // 1.20.5+ uses item components instead of tag:{...}
}

export const MC_VERSIONS: McVersionMeta[] = [
  { id: '1.21.4', label: 'Java 1.21.4', packFormat: 61, singularFolders: true, useComponents: true },
  { id: '1.21.1', label: 'Java 1.21 – 1.21.1', packFormat: 48, singularFolders: true, useComponents: true },
  { id: '1.20.6', label: 'Java 1.20.5 – 1.20.6', packFormat: 41, singularFolders: true, useComponents: true },
  { id: '1.20.4', label: 'Java 1.20 – 1.20.4', packFormat: 26, singularFolders: false, useComponents: false },
];

export interface MobDropItem {
  id: string;
  mcId: string;
  name: string;
  mobSource: string;
  stackSize: 64 | 16;
  color: string;
  defaultSelected: boolean;
}

export const MOB_DROP_CATALOG: MobDropItem[] = [
  { id: 'gunpowder', mcId: 'minecraft:gunpowder', name: 'Gunpowder', mobSource: 'Creeper / Witch', stackSize: 64, color: '#5b5e63', defaultSelected: true },
  { id: 'bone', mcId: 'minecraft:bone', name: 'Bones', mobSource: 'Skeleton', stackSize: 64, color: '#e3decb', defaultSelected: true },
  { id: 'rotten_flesh', mcId: 'minecraft:rotten_flesh', name: 'Rotten Flesh', mobSource: 'Zombie', stackSize: 64, color: '#7a4534', defaultSelected: true },
  { id: 'string', mcId: 'minecraft:string', name: 'String', mobSource: 'Spider', stackSize: 64, color: '#d8dde2', defaultSelected: true },
  { id: 'arrow', mcId: 'minecraft:arrow', name: 'Arrows', mobSource: 'Skeleton', stackSize: 64, color: '#b28f61', defaultSelected: true },
  { id: 'spider_eye', mcId: 'minecraft:spider_eye', name: 'Spider Eyes', mobSource: 'Spider / Witch', stackSize: 64, color: '#8f2c3c', defaultSelected: true },
  { id: 'ender_pearl', mcId: 'minecraft:ender_pearl', name: 'Ender Pearls', mobSource: 'Enderman', stackSize: 16, color: '#1b6d63', defaultSelected: true },
  { id: 'redstone', mcId: 'minecraft:redstone', name: 'Redstone Dust', mobSource: 'Witch', stackSize: 64, color: '#c42424', defaultSelected: true },
  { id: 'glass_bottle', mcId: 'minecraft:glass_bottle', name: 'Glass Bottles', mobSource: 'Witch', stackSize: 64, color: '#9cd2e3', defaultSelected: false },
  { id: 'sugar', mcId: 'minecraft:sugar', name: 'Sugar', mobSource: 'Witch', stackSize: 64, color: '#f0efe9', defaultSelected: false },
  { id: 'stick', mcId: 'minecraft:stick', name: 'Sticks', mobSource: 'Witch', stackSize: 64, color: '#6b4e31', defaultSelected: false },
  { id: 'iron_ingot', mcId: 'minecraft:iron_ingot', name: 'Iron Ingots', mobSource: 'Iron Golem / Zombie', stackSize: 64, color: '#d1d5db', defaultSelected: false },
  { id: 'poppy', mcId: 'minecraft:poppy', name: 'Poppies', mobSource: 'Iron Golem', stackSize: 64, color: '#dc2626', defaultSelected: false },
  { id: 'iron_nugget', mcId: 'minecraft:iron_nugget', name: 'Iron Nuggets', mobSource: 'Overflow / Smelt', stackSize: 64, color: '#9ca3af', defaultSelected: false },
  { id: 'bone_meal', mcId: 'minecraft:bone_meal', name: 'Bone Meal', mobSource: 'Poppy Composter', stackSize: 64, color: '#f3f1e7', defaultSelected: false },
];

export const MOB_FARM_DEFAULT_DROPS = [
  'gunpowder',
  'bone',
  'rotten_flesh',
  'string',
  'arrow',
  'spider_eye',
  'ender_pearl',
  'redstone',
];

export const IRON_FARM_DEFAULT_DROPS = [
  'iron_ingot',
  'poppy',
  'string',
  'iron_nugget',
  'bone_meal',
  'redstone',
];

export interface MaterialPalette {
  id: ArchitectureStyleId;
  name: string;
  summary: string;
  wallPrimary: string;
  wallAccent: string;
  pillar: string;
  trim: string;
  floor: string;
  roofPrimary: string;
  roofTrim: string;
  clockFace: string;
  clockFrame: string;
  clockNumeral: string;
  clockHand: string;
  gearBlock: string;
  windowGlass: string;
  fence: string;
  trapdoor: string;
  lightBlock: string;
  swatchHex: [string, string, string];
}

export const MATERIAL_PALETTES: Record<ArchitectureStyleId, MaterialPalette> = {
  brass_deepslate: {
    id: 'brass_deepslate',
    name: 'Brass & Deepslate',
    summary: 'Deepslate brick, waxed copper spire, gilded trim',
    wallPrimary: 'minecraft:deepslate_bricks',
    wallAccent: 'minecraft:cracked_deepslate_bricks',
    pillar: 'minecraft:polished_deepslate',
    trim: 'minecraft:waxed_exposed_copper',
    floor: 'minecraft:polished_deepslate',
    roofPrimary: 'minecraft:waxed_exposed_copper',
    roofTrim: 'minecraft:gilded_blackstone',
    clockFace: 'minecraft:ochre_froglight',
    clockFrame: 'minecraft:gilded_blackstone',
    clockNumeral: 'minecraft:polished_blackstone',
    clockHand: 'minecraft:deepslate_tiles',
    gearBlock: 'minecraft:waxed_copper_block',
    windowGlass: 'minecraft:tinted_glass',
    fence: 'minecraft:spruce_fence',
    trapdoor: 'minecraft:spruce_trapdoor',
    lightBlock: 'minecraft:lantern',
    swatchHex: ['#3b414c', '#9e6b4f', '#d4a13f'],
  },
  gothic_stone: {
    id: 'gothic_stone',
    name: 'Gothic Stone',
    summary: 'Stone bricks, dark oak framing, oxidized spire',
    wallPrimary: 'minecraft:stone_bricks',
    wallAccent: 'minecraft:mossy_stone_bricks',
    pillar: 'minecraft:chiseled_stone_bricks',
    trim: 'minecraft:dark_oak_planks',
    floor: 'minecraft:polished_andesite',
    roofPrimary: 'minecraft:waxed_oxidized_copper',
    roofTrim: 'minecraft:cobblestone',
    clockFace: 'minecraft:sea_lantern',
    clockFrame: 'minecraft:dark_oak_planks',
    clockNumeral: 'minecraft:deepslate_tiles',
    clockHand: 'minecraft:coal_block',
    gearBlock: 'minecraft:iron_block',
    windowGlass: 'minecraft:tinted_glass',
    fence: 'minecraft:dark_oak_fence',
    trapdoor: 'minecraft:dark_oak_trapdoor',
    lightBlock: 'minecraft:soul_lantern',
    swatchHex: ['#7d8187', '#4a3525', '#52a38e'],
  },
  sandstone_copper: {
    id: 'sandstone_copper',
    name: 'Sandstone Observatory',
    summary: 'Cut sandstone masonry, weathered copper dome',
    wallPrimary: 'minecraft:cut_sandstone',
    wallAccent: 'minecraft:smooth_sandstone',
    pillar: 'minecraft:chiseled_sandstone',
    trim: 'minecraft:waxed_weathered_copper',
    floor: 'minecraft:smooth_sandstone',
    roofPrimary: 'minecraft:waxed_weathered_copper',
    roofTrim: 'minecraft:cut_red_sandstone',
    clockFace: 'minecraft:ochre_froglight',
    clockFrame: 'minecraft:cut_red_sandstone',
    clockNumeral: 'minecraft:polished_granite',
    clockHand: 'minecraft:dark_prismarine',
    gearBlock: 'minecraft:waxed_cut_copper',
    windowGlass: 'minecraft:tinted_glass',
    fence: 'minecraft:acacia_fence',
    trapdoor: 'minecraft:acacia_trapdoor',
    lightBlock: 'minecraft:lantern',
    swatchHex: ['#d8c492', '#b35c3d', '#67a087'],
  },
};

export interface TowerConfig {
  farmType: FarmType;
  namespace: string;
  mcVersion: McVersionId;
  style: ArchitectureStyleId;
  spawnFloors: number;        // 1 to 4 (mob spawn tiers OR iron golem villager pods)
  flushIntervalSec: number;   // 10 to 60
  killMode: KillMode;
  clockMode: ClockMode;
  overflowMode: OverflowMode;
  chimeEnabled: boolean;
  antiSpiderSlabs: boolean;
  tintedGlassBand: boolean;
  summonIronEntities: boolean; // Auto-summon villagers + named scare zombie in pods
  nightSleepReset: boolean;    // Briefly close zombie sightline shutter at night so villagers sleep
  selectedDrops: string[];    // 4 to 10 drop IDs from MOB_DROP_CATALOG
  fillerName: string;         // Name for filter filler sticks
}

export const DEFAULT_TOWER_CONFIG: TowerConfig = {
  farmType: 'mob_farm',
  namespace: 'clocktower_farm',
  mcVersion: '1.21.4',
  style: 'brass_deepslate',
  spawnFloors: 2,
  flushIntervalSec: 20,
  killMode: 'auto_campfire',
  clockMode: 'live_daytime',
  overflowMode: 'double_chest',
  chimeEnabled: true,
  antiSpiderSlabs: true,
  tintedGlassBand: true,
  summonIronEntities: true,
  nightSleepReset: true,
  selectedDrops: MOB_FARM_DEFAULT_DROPS,
  fillerName: 'CF_Filter',
};

export type BlockZone =
  | 'foundation'
  | 'walls'
  | 'sorter'
  | 'redstone'
  | 'kill_chamber'
  | 'clockwork'
  | 'clock_hands'
  | 'spawn_floors'
  | 'water'
  | 'roof'
  | 'lighting';

export interface BlueprintBlock {
  x: number;
  y: number;
  z: number;
  id: string;        // e.g. minecraft:hopper
  state?: string;    // e.g. facing=north
  nbt?: string;      // optional block entity NBT (version-formatted in generator)
  zone: BlockZone;
  filterMeta?: {
    itemId: string;
    itemCount: number;
    fillerName: string;
  };
}

export interface BlueprintEntity {
  x: number;
  y: number;
  z: number;
  type: 'glow_item_frame' | 'hopper_minecart' | 'marker' | 'villager' | 'zombie';
  facing?: number; // 2=N, 3=S, 4=W, 5=E
  itemMcId?: string;
  tag?: string;
  customName?: string;
}

export interface SorterLaneInfo {
  sliceIndex: number;
  x: number;
  dropId: string;
  mcId: string;
  name: string;
  filterCount: number;
  stackSize: 64 | 16;
  color: string;
  isOverflow?: boolean;
}

export interface ClockHandCoord {
  x: number;
  y: number;
  z: number;
  face: 'north' | 'south' | 'east' | 'west';
}

export interface TowerBlueprint {
  farmType: FarmType;
  blocks: BlueprintBlock[];
  entities: BlueprintEntity[];
  sorterLanes: SorterLaneInfo[];
  flushWaterCoords: Array<{ x: number; y: number; z: number }>;
  ironShutterCoords: Array<{ x: number; y: number; z: number }>;
  dispenserCoords: Array<{ x: number; y: number; z: number; facing: string }>;
  clockCenters: Array<{ face: 'north' | 'south' | 'east' | 'west'; x: number; y: number; z: number }>;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    width: number;
    depth: number;
    height: number;
  };
  stats: {
    totalBlocks: number;
    hopperCount: number;
    chestCount: number;
    redstoneBlocks: number;
    spawnTiles: number;
    sorterLanes: number;
    estimatedRatesPerHour: number;
  };
  heights: {
    sorterTopY: number;
    killFloorY: number;
    clockCenterY: number;
    spawnStartY: number;
    spawnEndY: number;
    belfryY: number;
    spireTopY: number;
  };
}
