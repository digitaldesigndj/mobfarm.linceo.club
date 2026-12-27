import * as THREE from 'three';

type TexturePattern = 'brick' | 'polished' | 'metal' | 'wood' | 'lamp' | 'chest' | 'hopper' | 'water' | 'glass' | 'grass';

export interface BlockVisualDef {
  color: number;
  secondaryColor?: number;
  pattern: TexturePattern;
  roughness: number;
  metalness: number;
  emissive?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  scale?: [number, number, number];
  yOffset?: number;
  shape?: 'box' | 'hopper' | 'rod' | 'carpet' | 'lantern' | 'torch' | 'dust' | 'bell' | 'slab' | 'frame';
}

export const BLOCK_VISUALS: Record<string, BlockVisualDef> = {
  // Deepslate family
  'minecraft:deepslate_bricks': { color: 0x454a54, secondaryColor: 0x333740, pattern: 'brick', roughness: 0.88, metalness: 0.05 },
  'minecraft:cracked_deepslate_bricks': { color: 0x3c4049, secondaryColor: 0x262930, pattern: 'brick', roughness: 0.94, metalness: 0.04 },
  'minecraft:polished_deepslate': { color: 0x525864, secondaryColor: 0x3e434d, pattern: 'polished', roughness: 0.62, metalness: 0.08 },
  'minecraft:polished_deepslate_slab': { color: 0x525864, secondaryColor: 0x3e434d, pattern: 'polished', roughness: 0.62, metalness: 0.08, shape: 'slab' },
  'minecraft:deepslate_tiles': { color: 0x2e323a, secondaryColor: 0x1e2026, pattern: 'brick', roughness: 0.82, metalness: 0.08 },
  'minecraft:polished_blackstone': { color: 0x2a2630, secondaryColor: 0x1b1821, pattern: 'polished', roughness: 0.56, metalness: 0.1 },
  'minecraft:gilded_blackstone': { color: 0x3b3136, secondaryColor: 0xd9a73e, pattern: 'brick', roughness: 0.5, metalness: 0.48 },
  'minecraft:obsidian': { color: 0x1b132b, secondaryColor: 0x2c1f45, pattern: 'polished', roughness: 0.4, metalness: 0.15 },
  'minecraft:coal_block': { color: 0x17181c, secondaryColor: 0x0d0e11, pattern: 'polished', roughness: 0.9, metalness: 0.05 },

  // Stone family
  'minecraft:stone_bricks': { color: 0x86898d, secondaryColor: 0x676a6e, pattern: 'brick', roughness: 0.86, metalness: 0.03 },
  'minecraft:mossy_stone_bricks': { color: 0x6e7d68, secondaryColor: 0x565e53, pattern: 'brick', roughness: 0.92, metalness: 0.02 },
  'minecraft:chiseled_stone_bricks': { color: 0x8e9196, secondaryColor: 0x5d6066, pattern: 'polished', roughness: 0.8, metalness: 0.04 },
  'minecraft:polished_andesite': { color: 0x919596, secondaryColor: 0x7a7e80, pattern: 'polished', roughness: 0.72, metalness: 0.04 },
  'minecraft:cobblestone': { color: 0x7a7c7d, secondaryColor: 0x565859, pattern: 'brick', roughness: 0.94, metalness: 0.02 },

  // Sandstone & Granite family
  'minecraft:cut_sandstone': { color: 0xdccaa0, secondaryColor: 0xc2af81, pattern: 'polished', roughness: 0.86, metalness: 0.02 },
  'minecraft:smooth_sandstone': { color: 0xe3d3ad, secondaryColor: 0xcfb98b, pattern: 'polished', roughness: 0.82, metalness: 0.02 },
  'minecraft:chiseled_sandstone': { color: 0xd6c192, secondaryColor: 0xaa9263, pattern: 'brick', roughness: 0.84, metalness: 0.02 },
  'minecraft:cut_red_sandstone': { color: 0xb9623b, secondaryColor: 0x8e4728, pattern: 'polished', roughness: 0.85, metalness: 0.03 },
  'minecraft:polished_granite': { color: 0x9e6a59, secondaryColor: 0x7d4e40, pattern: 'polished', roughness: 0.65, metalness: 0.06 },
  'minecraft:dark_prismarine': { color: 0x335d52, secondaryColor: 0x224038, pattern: 'brick', roughness: 0.6, metalness: 0.12 },

  // Copper & Metals
  'minecraft:waxed_copper_block': { color: 0xc66d4a, secondaryColor: 0x9c4e31, pattern: 'metal', roughness: 0.34, metalness: 0.82 },
  'minecraft:waxed_cut_copper': { color: 0xc87451, secondaryColor: 0x9b5034, pattern: 'metal', roughness: 0.36, metalness: 0.8 },
  'minecraft:waxed_exposed_copper': { color: 0xa6775c, secondaryColor: 0x785a49, pattern: 'metal', roughness: 0.42, metalness: 0.72 },
  'minecraft:waxed_weathered_copper': { color: 0x67a087, secondaryColor: 0x4b7864, pattern: 'metal', roughness: 0.5, metalness: 0.62 },
  'minecraft:waxed_oxidized_copper': { color: 0x52a38e, secondaryColor: 0x3b7869, pattern: 'metal', roughness: 0.56, metalness: 0.52 },
  'minecraft:iron_block': { color: 0xd4d7db, secondaryColor: 0xb0b5bd, pattern: 'metal', roughness: 0.28, metalness: 0.88 },
  'minecraft:iron_bars': { color: 0x959aa3, secondaryColor: 0x5e6269, pattern: 'metal', roughness: 0.38, metalness: 0.82, shape: 'rod' },
  'minecraft:lightning_rod': { color: 0xd47a52, secondaryColor: 0xa05130, pattern: 'metal', roughness: 0.3, metalness: 0.86, shape: 'rod' },
  'minecraft:bell': { color: 0xe6b64c, secondaryColor: 0xb88424, pattern: 'metal', roughness: 0.28, metalness: 0.9, shape: 'bell' },

  // Wood
  'minecraft:dark_oak_planks': { color: 0x4b331e, secondaryColor: 0x362313, pattern: 'wood', roughness: 0.85, metalness: 0.02 },
  'minecraft:dark_oak_fence': { color: 0x4b331e, secondaryColor: 0x362313, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'rod' },
  'minecraft:dark_oak_trapdoor': { color: 0x533922, secondaryColor: 0x362313, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'slab' },
  'minecraft:spruce_fence': { color: 0x735231, secondaryColor: 0x543a20, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'rod' },
  'minecraft:spruce_trapdoor': { color: 0x735231, secondaryColor: 0x543a20, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'slab' },
  'minecraft:acacia_fence': { color: 0xa95a32, secondaryColor: 0x804222, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'rod' },
  'minecraft:acacia_trapdoor': { color: 0xa95a32, secondaryColor: 0x804222, pattern: 'wood', roughness: 0.85, metalness: 0.02, shape: 'slab' },

  // Lights & Clock Dials
  'minecraft:ochre_froglight': { color: 0xfbe5a2, secondaryColor: 0xe6bd68, pattern: 'lamp', roughness: 0.45, metalness: 0.0, emissive: 0xffd278, emissiveIntensity: 0.85 },
  'minecraft:sea_lantern': { color: 0xc9eee8, secondaryColor: 0x90cfc8, pattern: 'lamp', roughness: 0.35, metalness: 0.0, emissive: 0x8fe3dc, emissiveIntensity: 0.85 },
  'minecraft:lantern': { color: 0xffbe5c, secondaryColor: 0x3c414a, pattern: 'lamp', roughness: 0.4, metalness: 0.3, emissive: 0xff9f38, emissiveIntensity: 1.15, shape: 'lantern' },
  'minecraft:soul_lantern': { color: 0x5ee5e5, secondaryColor: 0x353b42, pattern: 'lamp', roughness: 0.4, metalness: 0.3, emissive: 0x38d9e8, emissiveIntensity: 1.15, shape: 'lantern' },
  'minecraft:soul_campfire': { color: 0x4ae0eb, secondaryColor: 0x543b24, pattern: 'lamp', roughness: 0.6, metalness: 0.0, emissive: 0x2fd0e0, emissiveIntensity: 1.0, shape: 'slab' },
  'minecraft:magma_block': { color: 0x8a371a, secondaryColor: 0xff8f26, pattern: 'brick', roughness: 0.72, metalness: 0.05, emissive: 0xff5e12, emissiveIntensity: 0.55 },

  // Sorter, Redstone & Utilities
  'minecraft:chest': { color: 0xa97438, secondaryColor: 0x6b451c, pattern: 'chest', roughness: 0.72, metalness: 0.1 },
  'minecraft:hopper': { color: 0x4c4f57, secondaryColor: 0x33353b, pattern: 'hopper', roughness: 0.42, metalness: 0.72, shape: 'hopper' },
  'minecraft:dropper': { color: 0x6f7378, secondaryColor: 0x3b3d42, pattern: 'hopper', roughness: 0.78, metalness: 0.12 },
  'minecraft:dispenser': { color: 0x6e7278, secondaryColor: 0x2e3036, pattern: 'hopper', roughness: 0.78, metalness: 0.12 },
  'minecraft:observer': { color: 0x5a5e63, secondaryColor: 0xc82b2b, pattern: 'brick', roughness: 0.72, metalness: 0.15 },
  'minecraft:comparator': { color: 0x9b9da1, secondaryColor: 0xd92626, pattern: 'polished', roughness: 0.65, metalness: 0.08, shape: 'dust' },
  'minecraft:repeater': { color: 0x96989c, secondaryColor: 0xb82222, pattern: 'polished', roughness: 0.65, metalness: 0.08, shape: 'dust' },
  'minecraft:redstone_wire': { color: 0xe32424, secondaryColor: 0x960f0f, pattern: 'polished', roughness: 0.45, metalness: 0.1, emissive: 0xc91a1a, emissiveIntensity: 0.55, shape: 'dust' },
  'minecraft:redstone_wall_torch': { color: 0xff3b2f, secondaryColor: 0x6b4a2b, pattern: 'lamp', roughness: 0.45, metalness: 0.05, emissive: 0xff2a1f, emissiveIntensity: 1.25, shape: 'torch' },
  'minecraft:gray_carpet': { color: 0x555961, secondaryColor: 0x45484f, pattern: 'polished', roughness: 0.96, metalness: 0.0, shape: 'carpet' },
  'minecraft:lava_cauldron': { color: 0xeb5a17, secondaryColor: 0x2f3238, pattern: 'metal', roughness: 0.4, metalness: 0.3, emissive: 0xff5a12, emissiveIntensity: 1.0 },
  'minecraft:lava': { color: 0xf0651a, secondaryColor: 0xffb336, pattern: 'lamp', roughness: 0.35, metalness: 0.0, emissive: 0xff5b0f, emissiveIntensity: 1.35, transparent: true, opacity: 0.88 },
  'minecraft:smooth_stone': { color: 0x9ea2a6, secondaryColor: 0x82868a, pattern: 'polished', roughness: 0.78, metalness: 0.03 },
  'minecraft:white_bed': { color: 0xdedad3, secondaryColor: 0x8f663c, pattern: 'wood', roughness: 0.88, metalness: 0.0, shape: 'slab' },
  'minecraft:smithing_table': { color: 0x3b3d4a, secondaryColor: 0x6e472b, pattern: 'metal', roughness: 0.52, metalness: 0.45 },
  'minecraft:composter': { color: 0x7c542f, secondaryColor: 0x52361c, pattern: 'wood', roughness: 0.9, metalness: 0.0 },
  'minecraft:oak_wall_sign': { color: 0xa68456, secondaryColor: 0x785d38, pattern: 'wood', roughness: 0.86, metalness: 0.0, shape: 'carpet' },
  'minecraft:spruce_fence_gate': { color: 0x735231, secondaryColor: 0x543a20, pattern: 'wood', roughness: 0.85, metalness: 0.0, shape: 'rod' },
  'minecraft:poppy': { color: 0xcf2929, secondaryColor: 0x3a6e34, pattern: 'lamp', roughness: 0.85, metalness: 0.0, shape: 'torch' },

  // Transparent
  'minecraft:glass': { color: 0xcbe8f5, secondaryColor: 0xffffff, pattern: 'glass', roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.32 },
  'minecraft:tinted_glass': { color: 0x2c303a, secondaryColor: 0x4f5666, pattern: 'glass', roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.52 },
  'minecraft:water': { color: 0x2c83d6, secondaryColor: 0x5ab1f2, pattern: 'water', roughness: 0.18, metalness: 0.05, transparent: true, opacity: 0.62, shape: 'slab' },
};

const DEFAULT_VISUAL: BlockVisualDef = {
  color: 0x7a7f87,
  secondaryColor: 0x5f646b,
  pattern: 'brick',
  roughness: 0.85,
  metalness: 0.05,
};

function makeSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBlockTexture(def: BlockVisualDef, seed: number, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const primary = new THREE.Color(def.color);
  const secondary = new THREE.Color(def.secondaryColor ?? def.color);
  const rand = makeSeededRandom(seed);

  const hex = (c: THREE.Color, jitter = 0) => {
    const r = Math.max(0, Math.min(255, Math.round((c.r + jitter) * 255)));
    const g = Math.max(0, Math.min(255, Math.round((c.g + jitter) * 255)));
    const b = Math.max(0, Math.min(255, Math.round((c.b + jitter) * 255)));
    return `rgb(${r},${g},${b})`;
  };

  // Base noise fill
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = hex(primary, (rand() - 0.5) * 0.08);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  if (def.pattern === 'brick') {
    ctx.fillStyle = hex(secondary, -0.02);
    for (let x = 0; x < size; x++) {
      ctx.fillRect(x, 0, 1, 1);
      ctx.fillRect(x, 7, 1, 1);
      ctx.fillRect(x, 15, 1, 1);
    }
    for (let y = 0; y < 8; y++) {
      ctx.fillRect(7, y, 1, 1);
    }
    for (let y = 8; y < 16; y++) {
      ctx.fillRect(0, y, 1, 1);
      ctx.fillRect(15, y, 1, 1);
    }
    // Subtle gold flecks for gilded blackstone
    if (def.color === 0x3b3136) {
      ctx.fillStyle = hex(secondary, 0.05);
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(Math.floor(rand() * 14) + 1, Math.floor(rand() * 14) + 1, 1, 1);
      }
    }
  } else if (def.pattern === 'polished' || def.pattern === 'metal') {
    // Crisp beveled border
    ctx.fillStyle = hex(secondary, -0.03);
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, size - 1, size, 1);
    ctx.fillRect(0, 0, 1, size);
    ctx.fillRect(size - 1, 0, 1, size);
    if (def.pattern === 'metal') {
      // Corner rivets
      ctx.fillStyle = hex(primary, 0.14);
      ctx.fillRect(2, 2, 2, 2);
      ctx.fillRect(12, 2, 2, 2);
      ctx.fillRect(2, 12, 2, 2);
      ctx.fillRect(12, 12, 2, 2);
      // Subtle patina streak
      ctx.fillStyle = hex(secondary, 0.03);
      ctx.fillRect(5, 5, 6, 1);
      ctx.fillRect(4, 10, 8, 1);
    }
  } else if (def.pattern === 'wood') {
    for (let y = 0; y < size; y++) {
      if (y % 4 === 0) {
        ctx.fillStyle = hex(secondary, -0.04);
        ctx.fillRect(0, y, size, 1);
      }
    }
    ctx.fillStyle = hex(secondary, -0.04);
    ctx.fillRect(5, 1, 1, 3);
    ctx.fillRect(11, 5, 1, 3);
    ctx.fillRect(3, 9, 1, 3);
    ctx.fillRect(9, 13, 1, 3);
  } else if (def.pattern === 'lamp') {
    ctx.fillStyle = hex(secondary, -0.04);
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, size - 1, size, 1);
    ctx.fillRect(0, 0, 1, size);
    ctx.fillRect(size - 1, 0, 1, size);
    ctx.fillStyle = hex(primary, 0.18);
    ctx.fillRect(4, 4, 8, 8);
  } else if (def.pattern === 'chest') {
    // Oak frame + center iron latch
    ctx.fillStyle = hex(secondary, -0.02);
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, size - 2, size, 2);
    ctx.fillRect(0, 0, 2, size);
    ctx.fillRect(size - 2, 0, 2, size);
    ctx.fillRect(0, 6, size, 1);
    ctx.fillStyle = '#d8d9de';
    ctx.fillRect(7, 5, 2, 3);
  } else if (def.pattern === 'hopper') {
    ctx.fillStyle = hex(secondary, -0.05);
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, 0, 2, size);
    ctx.fillRect(size - 2, 0, 2, size);
    ctx.fillRect(4, 6, 8, 8);
  } else if (def.pattern === 'glass') {
    ctx.fillStyle = hex(secondary, 0.1);
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, size - 1, size, 1);
    ctx.fillRect(0, 0, 1, size);
    ctx.fillRect(size - 1, 0, 1, size);
    // Diagonal glint
    ctx.fillRect(3, 5, 1, 1);
    ctx.fillRect(4, 4, 1, 1);
    ctx.fillRect(5, 3, 1, 1);
  } else if (def.pattern === 'water') {
    ctx.fillStyle = hex(secondary, 0.08);
    for (let i = 0; i < 6; i++) {
      ctx.fillRect((i * 3) % 14, (i * 5) % 14, 4, 1);
    }
  } else if (def.pattern === 'grass') {
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = hex(secondary, (rand() - 0.5) * 0.12);
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export class VoxelMaterialLibrary {
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  private textures: THREE.Texture[] = [];
  private geometries = new Map<string, THREE.BufferGeometry>();
  private maxAnisotropy: number;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
  }

  getDef(blockId: string): BlockVisualDef {
    return BLOCK_VISUALS[blockId] ?? DEFAULT_VISUAL;
  }

  getMaterial(blockId: string, duskMode: boolean): THREE.MeshStandardMaterial {
    const key = `${blockId}|${duskMode ? 'd' : 'l'}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const def = this.getDef(blockId);
    let seed = 1337;
    for (let i = 0; i < blockId.length; i++) seed = (seed * 31 + blockId.charCodeAt(i)) >>> 0;
    const map = createBlockTexture(def, seed, this.maxAnisotropy);
    this.textures.push(map);

    const emissiveScale = duskMode ? 1.55 : 0.72;
    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: def.roughness,
      metalness: def.metalness,
      transparent: Boolean(def.transparent),
      opacity: def.opacity ?? 1,
      depthWrite: !def.transparent,
      emissive: def.emissive !== undefined ? new THREE.Color(def.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: def.emissive !== undefined ? (def.emissiveIntensity ?? 0.6) * emissiveScale : 0,
    });
    this.cache.set(key, mat);
    return mat;
  }

  getGeometry(shape: BlockVisualDef['shape'] = 'box'): THREE.BufferGeometry {
    const existing = this.geometries.get(shape);
    if (existing) return existing;

    let geo: THREE.BufferGeometry;
    switch (shape) {
      case 'hopper': {
        geo = new THREE.CylinderGeometry(0.49, 0.2, 0.92, 4);
        geo.rotateY(Math.PI / 4);
        break;
      }
      case 'rod': {
        geo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
        break;
      }
      case 'carpet': {
        geo = new THREE.BoxGeometry(0.96, 0.12, 0.96);
        geo.translate(0, -0.44, 0);
        break;
      }
      case 'slab': {
        geo = new THREE.BoxGeometry(0.99, 0.56, 0.99);
        geo.translate(0, -0.22, 0);
        break;
      }
      case 'dust': {
        geo = new THREE.BoxGeometry(0.72, 0.14, 0.72);
        geo.translate(0, -0.42, 0);
        break;
      }
      case 'torch': {
        geo = new THREE.BoxGeometry(0.18, 0.68, 0.18);
        geo.translate(0, -0.1, 0);
        break;
      }
      case 'lantern': {
        geo = new THREE.BoxGeometry(0.46, 0.58, 0.46);
        geo.translate(0, -0.16, 0);
        break;
      }
      case 'bell': {
        geo = new THREE.CylinderGeometry(0.26, 0.4, 0.68, 8);
        break;
      }
      default: {
        geo = new THREE.BoxGeometry(1, 1, 1);
      }
    }
    this.geometries.set(shape, geo);
    return geo;
  }

  createGrassGroundTexture(): THREE.CanvasTexture {
    const tex = createBlockTexture(
      { color: 0x5b7c46, secondaryColor: 0x456335, pattern: 'grass', roughness: 0.95, metalness: 0 },
      9001,
      this.maxAnisotropy,
    );
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    this.textures.push(tex);
    return tex;
  }

  dispose() {
    this.cache.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.forEach((g) => g.dispose());
    this.cache.clear();
    this.textures = [];
    this.geometries.clear();
  }
}
