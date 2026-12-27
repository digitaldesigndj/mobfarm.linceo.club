import {
  type BlueprintBlock,
  type BlueprintEntity,
  type BlockZone,
  MATERIAL_PALETTES,
  MOB_DROP_CATALOG,
  type SorterLaneInfo,
  type TowerBlueprint,
  type TowerConfig,
} from './towerTypes';

function keyOf(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function buildTowerBlueprint(config: TowerConfig): TowerBlueprint {
  const palette = MATERIAL_PALETTES[config.style];
  const map = new Map<string, BlueprintBlock>();
  const entities: BlueprintEntity[] = [];
  const flushWaterCoords: Array<{ x: number; y: number; z: number }> = [];
  const ironShutterCoords: Array<{ x: number; y: number; z: number }> = [];
  const dispenserCoords: Array<{ x: number; y: number; z: number; facing: string }> = [];

  const set = (
    x: number,
    y: number,
    z: number,
    id: string,
    zone: BlockZone,
    state?: string,
    filterMeta?: BlueprintBlock['filterMeta'],
    nbt?: string,
  ) => {
    map.set(keyOf(x, y, z), { x, y, z, id, zone, state, filterMeta, nbt });
  };

  const clear = (x: number, y: number, z: number) => {
    map.delete(keyOf(x, y, z));
  };

  const fill = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    id: string,
    zone: BlockZone,
    state?: string,
  ) => {
    const lx = Math.min(x1, x2);
    const hx = Math.max(x1, x2);
    const ly = Math.min(y1, y2);
    const hy = Math.max(y1, y2);
    const lz = Math.min(z1, z2);
    const hz = Math.max(z1, z2);
    for (let x = lx; x <= hx; x++) {
      for (let y = ly; y <= hy; y++) {
        for (let z = lz; z <= hz; z++) {
          set(x, y, z, id, zone, state);
        }
      }
    }
  };

  const clearBox = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
    const lx = Math.min(x1, x2);
    const hx = Math.max(x1, x2);
    const ly = Math.min(y1, y2);
    const hy = Math.max(y1, y2);
    const lz = Math.min(z1, z2);
    const hz = Math.max(z1, z2);
    for (let x = lx; x <= hx; x++) {
      for (let y = ly; y <= hy; y++) {
        for (let z = lz; z <= hz; z++) {
          clear(x, y, z);
        }
      }
    }
  };

  // Validate selected drops (minimum 4, max 10)
  const activeDrops = config.selectedDrops
    .map((id) => MOB_DROP_CATALOG.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .slice(0, 10);

  const laneCount = Math.max(4, activeDrops.length);
  const totalSlices = laneCount + 1; // +1 overflow slice at the east end

  // Main tower half-width: base expands slightly if 10 lanes + overflow need extra room
  const baseHalfX = Math.max(7, Math.ceil((totalSlices + 3) / 2));
  const baseMinZ = -8; // accommodates sorter redstone back to z = -7 + rear wall at z = -8
  const baseMaxZ = 7;

  // Vertical milestones
  const sorterTopY = 5;
  const killFloorY = 7;
  const clockSectionStartY = 13;
  const clockCenterY = 21;
  const clockSectionTopY = 27;
  const spawnStartY = 29;
  const floorHeight = 4; // 3 air + 1 floor slab
  const spawnEndY = spawnStartY + config.spawnFloors * floorHeight;
  const belfryY = spawnEndY + 1;
  const belfryTopY = belfryY + 4;
  const roofStartY = belfryTopY + 1;

  // ------------------------------------------------------------------
  // 1. FOUNDATION & GROUND FLOOR PLINTH (y = 0)
  // ------------------------------------------------------------------
  fill(-baseHalfX, 0, baseMinZ, baseHalfX, 0, baseMaxZ, palette.floor, 'foundation');
  // Exterior plinth border
  fill(-baseHalfX - 1, 0, baseMinZ, -baseHalfX - 1, 0, baseMaxZ, palette.pillar, 'foundation');
  fill(baseHalfX + 1, 0, baseMinZ, baseHalfX + 1, 0, baseMaxZ, palette.pillar, 'foundation');
  fill(-baseHalfX - 1, 0, baseMinZ - 1, baseHalfX + 1, 0, baseMinZ - 1, palette.pillar, 'foundation');
  fill(-baseHalfX - 1, 0, baseMaxZ + 1, baseHalfX + 1, 0, baseMaxZ + 1, palette.pillar, 'foundation');

  // Front entrance staircase (+Z)
  fill(-2, 0, baseMaxZ + 1, 2, 0, baseMaxZ + 1, palette.pillar, 'foundation');
  fill(-2, 0, baseMaxZ + 2, 2, 0, baseMaxZ + 2, palette.wallPrimary, 'foundation');

  // Checkered walkway inlay inside ground hall
  for (let x = -baseHalfX + 2; x <= baseHalfX - 2; x++) {
    for (let z = 1; z <= baseMaxZ - 1; z++) {
      if ((x + z) % 2 === 0) {
        set(x, 0, z, palette.wallPrimary, 'foundation');
      }
    }
  }

  // ------------------------------------------------------------------
  // 2. GROUND SORTING HALL ENCLOSURE (y = 1..6)
  // ------------------------------------------------------------------
  for (let y = 1; y <= 6; y++) {
    // Perimeter walls
    for (let x = -baseHalfX; x <= baseHalfX; x++) {
      const isCorner = Math.abs(x) === baseHalfX;
      set(x, y, baseMinZ, isCorner ? palette.pillar : palette.wallPrimary, 'walls');
      set(x, y, baseMaxZ, isCorner ? palette.pillar : palette.wallPrimary, 'walls');
    }
    for (let z = baseMinZ; z <= baseMaxZ; z++) {
      const isCorner = z === baseMinZ || z === baseMaxZ;
      set(-baseHalfX, y, z, isCorner ? palette.pillar : palette.wallPrimary, 'walls');
      set(baseHalfX, y, z, isCorner ? palette.pillar : palette.wallPrimary, 'walls');
    }
  }

  // Buttresses around base corners
  for (const bx of [-baseHalfX, baseHalfX]) {
    for (const bz of [baseMinZ, baseMaxZ]) {
      for (let y = 1; y <= 6; y++) {
        set(bx, y, bz, palette.pillar, 'walls');
      }
      set(bx, 7, bz, palette.trim, 'walls');
      set(bx, 8, bz, palette.lightBlock, 'lighting');
    }
  }

  // Arched front doorway on +Z
  clearBox(-2, 1, baseMaxZ, 2, 4, baseMaxZ);
  clear(-1, 5, baseMaxZ);
  clear(0, 5, baseMaxZ);
  clear(1, 5, baseMaxZ);
  set(-2, 4, baseMaxZ, palette.trim, 'walls');
  set(2, 4, baseMaxZ, palette.trim, 'walls');
  set(-3, 3, baseMaxZ + 1, palette.fence, 'lighting');
  set(-3, 4, baseMaxZ + 1, palette.lightBlock, 'lighting');
  set(3, 3, baseMaxZ + 1, palette.fence, 'lighting');
  set(3, 4, baseMaxZ + 1, palette.lightBlock, 'lighting');

  // Side viewing windows on ground floor
  for (const side of [-baseHalfX, baseHalfX]) {
    fill(side, 2, 2, side, 4, 4, palette.windowGlass, 'walls');
    // Copper awning trim over ground windows
    fill(side + (side < 0 ? -1 : 1), 5, 1, side + (side < 0 ? -1 : 1), 5, 5, palette.trim, 'walls');
  }

  // Ground hall interior ceiling / gallery floor at y = 6
  fill(-baseHalfX, 6, baseMinZ, baseHalfX, 6, baseMaxZ, palette.floor, 'walls');
  // Trim ledge wrapping around base roof at y = 6
  for (let x = -baseHalfX - 1; x <= baseHalfX + 1; x++) {
    set(x, 6, baseMinZ - 1, palette.trim, 'walls');
    set(x, 6, baseMaxZ + 1, palette.trim, 'walls');
  }
  for (let z = baseMinZ; z <= baseMaxZ; z++) {
    set(-baseHalfX - 1, 6, z, palette.trim, 'walls');
    set(baseHalfX + 1, 6, z, palette.trim, 'walls');
  }

  // Interior hall lighting
  set(-4, 5, 4, palette.lightBlock, 'lighting');
  set(4, 5, 4, palette.lightBlock, 'lighting');
  set(-4, 5, 0, palette.lightBlock, 'lighting');
  set(4, 5, 0, palette.lightBlock, 'lighting');

  // ------------------------------------------------------------------
  // 3. GENUINE 1-WIDE TILEABLE IMPULSESV AUTOMATED ITEM SORTER
  //    Aligned along X (East +X item bus at z = -3, y = 4)
  //    Player stands at z = 1..4 looking North (-Z) at double chests
  // ------------------------------------------------------------------
  const startX = -Math.floor(totalSlices / 2);
  const sorterLanes: SorterLaneInfo[] = [];

  for (let i = 0; i < laneCount; i++) {
    const x = startX + i;
    const drop = activeDrops[i] ?? MOB_DROP_CATALOG[i % MOB_DROP_CATALOG.length];
    const filterCount = drop.stackSize === 16 ? 10 : 41;

    sorterLanes.push({
      sliceIndex: i,
      x,
      dropId: drop.id,
      mcId: drop.mcId,
      name: drop.name,
      filterCount,
      stackSize: drop.stackSize,
      color: drop.color,
    });

    // Clear slice interior first
    clearBox(x, 1, -7, x, 5, -1);

    // Storage: 2 stacked front-to-back DOUBLE chests (facing=east so adjacent lanes NEVER merge!)
    // In Java Edition facing east (+X): left = North (-Z), right = South (+Z)
    set(x, 1, -2, 'minecraft:chest', 'sorter', 'facing=east,type=left');
    set(x, 1, -1, 'minecraft:chest', 'sorter', 'facing=east,type=right');
    set(x, 2, -2, 'minecraft:chest', 'sorter', 'facing=east,type=left');
    set(x, 2, -1, 'minecraft:chest', 'sorter', 'facing=east,type=right');

    // Display backing block above chests so it looks clean & architectural
    set(x, 3, -1, palette.pillar, 'sorter');
    set(x, 4, -1, palette.trim, 'sorter');
    set(x, 5, -1, palette.floor, 'sorter');

    // Glowing item frame mounted on South face of upper double chest (y=2, z=0)
    entities.push({
      x,
      y: 2,
      z: 0,
      type: 'glow_item_frame',
      facing: 3, // South (+Z)
      itemMcId: drop.mcId,
    });

    // Output hopper feeding bottom chest (pulls down from locked hopper at y=2)
    set(x, 1, -3, 'minecraft:hopper', 'sorter', 'facing=south');
    // Locked hopper directly under filter hopper (locked by strongly powered block at x,2,-4)
    set(x, 2, -3, 'minecraft:hopper', 'sorter', 'facing=south');
    // Filter hopper pointing NORTH into comparator (never down!) — pre-filled via NBT
    set(x, 3, -3, 'minecraft:hopper', 'sorter', 'facing=north', {
      itemId: drop.mcId,
      itemCount: filterCount,
      fillerName: config.fillerName,
    });
    // Item transport bus hopper pointing EAST along X toward overflow chest
    set(x, 4, -3, 'minecraft:hopper', 'sorter', 'facing=east');
    // Glass cap over item bus so maintenance crew can see items flow
    set(x, 5, -3, 'minecraft:glass', 'sorter');

    // ImpulseSV Redstone logic (100% accurate signal math: 45=2, 46=3):
    // Support block under comparator (strongly powered by torch directly beneath at y=1,z=-4)
    set(x, 2, -4, palette.pillar, 'redstone');
    // Comparator reading filter hopper at z=-3 (facing=south means back input is South)
    set(x, 3, -4, 'minecraft:comparator', 'redstone', 'facing=south,mode=compare');

    // Support block + wire (strength 2 idle / 3 active)
    set(x, 2, -5, palette.pillar, 'redstone');
    set(x, 3, -5, 'minecraft:redstone_wire', 'redstone');

    // Support block + wire (strength 1 idle / 2 active)
    set(x, 2, -6, palette.pillar, 'redstone');
    set(x, 3, -6, 'minecraft:redstone_wire', 'redstone');

    // Step-down block + wire (strength 0 idle / 1 active -> drives repeater below)
    set(x, 1, -7, palette.pillar, 'redstone');
    set(x, 2, -7, 'minecraft:redstone_wire', 'redstone');

    // Repeater pointing SOUTH (facing=north means input is North at z=-7, output is South at z=-5)
    set(x, 1, -6, 'minecraft:repeater', 'redstone', 'facing=north,delay=1');
    // Solid block powered by repeater, holds redstone wall torch
    set(x, 1, -5, palette.pillar, 'redstone');
    // Wall torch mounted on North block (z=-5), projecting South into z=-4 directly under (x,2,-4)
    set(x, 1, -4, 'minecraft:redstone_wall_torch', 'redstone', 'facing=south');
  }

  // Overflow lane at East end of sorter bus
  const overflowX = startX + laneCount;
  sorterLanes.push({
    sliceIndex: laneCount,
    x: overflowX,
    dropId: 'overflow',
    mcId: config.overflowMode === 'lava_trash' ? 'minecraft:lava_bucket' : 'minecraft:chest',
    name: config.overflowMode === 'lava_trash' ? 'Trash Incinerator' : 'Overflow Storage',
    filterCount: 0,
    stackSize: 64,
    color: config.overflowMode === 'lava_trash' ? '#ea580c' : '#94a3b8',
    isOverflow: true,
  });

  clearBox(overflowX, 1, -4, overflowX, 5, -1);
  if (config.overflowMode === 'double_chest') {
    set(overflowX, 1, -2, 'minecraft:chest', 'sorter', 'facing=east,type=left');
    set(overflowX, 1, -1, 'minecraft:chest', 'sorter', 'facing=east,type=right');
    set(overflowX, 2, -2, 'minecraft:chest', 'sorter', 'facing=east,type=left');
    set(overflowX, 2, -1, 'minecraft:chest', 'sorter', 'facing=east,type=right');
    set(overflowX, 1, -3, 'minecraft:hopper', 'sorter', 'facing=south');
    set(overflowX, 2, -3, 'minecraft:hopper', 'sorter', 'facing=south');
    set(overflowX, 3, -3, 'minecraft:hopper', 'sorter', 'facing=down');
    set(overflowX, 4, -3, 'minecraft:hopper', 'sorter', 'facing=down');
    entities.push({
      x: overflowX,
      y: 2,
      z: 0,
      type: 'glow_item_frame',
      facing: 3,
      itemMcId: 'minecraft:chest',
    });
  } else {
    // Overflow lava incinerator (cauldron with lava encased behind tinted glass)
    set(overflowX, 1, -2, 'minecraft:obsidian', 'sorter');
    set(overflowX, 1, -1, 'minecraft:lava_cauldron', 'sorter');
    set(overflowX, 2, -1, 'minecraft:iron_bars', 'sorter');
    set(overflowX, 2, -2, 'minecraft:obsidian', 'sorter');
    set(overflowX, 3, -3, 'minecraft:dropper', 'sorter', 'facing=south');
    set(overflowX, 4, -3, 'minecraft:hopper', 'sorter', 'facing=down');
    set(overflowX, 3, -2, 'minecraft:hopper', 'sorter', 'facing=down');
    set(overflowX, 2, -3, 'minecraft:comparator', 'redstone', 'facing=east,mode=compare');
    set(overflowX, 3, -4, 'minecraft:observer', 'redstone', 'facing=north');
  }
  set(overflowX, 3, -1, palette.trim, 'sorter');
  set(overflowX, 4, -1, palette.trim, 'sorter');
  set(overflowX, 5, -3, 'minecraft:glass', 'sorter');

  // Maintenance inspection window on rear side of base (North wall at z=baseMinZ)
  for (let x = startX; x <= startX + laneCount - 1; x += 2) {
    set(x, 3, baseMinZ, palette.windowGlass, 'walls');
    set(x, 4, baseMinZ, palette.windowGlass, 'walls');
  }

  // Feed hopper conduit connecting Kill Chamber center (0, 6, 0) back into west start of sorter bus (startX, 4, -3)
  // Using a clean vertical drop + north/west hopper line visible beneath the viewing gallery ceiling!
  for (let z = 0; z >= -3; z--) {
    set(0, 5, z, 'minecraft:hopper', 'kill_chamber', z === -3 ? 'facing=west' : 'facing=north');
  }
  if (startX < 0) {
    for (let x = 0; x > startX; x--) {
      set(x, 5, -3, 'minecraft:hopper', 'kill_chamber', 'facing=west');
    }
    set(startX, 5, -3, 'minecraft:hopper', 'kill_chamber', 'facing=down');
  } else {
    set(0, 5, -3, 'minecraft:hopper', 'kill_chamber', 'facing=down');
  }

  // ------------------------------------------------------------------
  // 4. KILL CHAMBER & COLLECTION SHAFT (y = 7..12)
  //    Centered around (0, y, 0) — 2x2 drop chute landing on (0..1, 7, 0..1)
  // ------------------------------------------------------------------
  const shaftHalf = 5; // Main clock tower body is 11x11 (x, z in [-5, 5])
  for (let y = killFloorY; y <= killFloorY + 5; y++) {
    for (let x = -shaftHalf; x <= shaftHalf; x++) {
      for (let z = -shaftHalf; z <= shaftHalf; z++) {
        const onEdge = Math.abs(x) === shaftHalf || Math.abs(z) === shaftHalf;
        const onCorner = Math.abs(x) === shaftHalf && Math.abs(z) === shaftHalf;
        if (onEdge) {
          set(x, y, z, onCorner ? palette.pillar : palette.wallPrimary, 'walls');
        } else {
          clear(x, y, z);
        }
      }
    }
  }

  // Kill chamber base collection floor (y = 6..7)
  // Four hoppers feeding into the conduit at (0, 5, 0)
  set(0, 6, 0, 'minecraft:hopper', 'kill_chamber', 'facing=down');
  set(1, 6, 0, 'minecraft:hopper', 'kill_chamber', 'facing=west');
  set(0, 6, 1, 'minecraft:hopper', 'kill_chamber', 'facing=north');
  set(1, 6, 1, 'minecraft:hopper', 'kill_chamber', 'facing=west');

  if (config.farmType === 'iron_farm') {
    // Classic suspended Lava Blade kill chamber for Iron Golems (burns golem body, NEVER burns drops!)
    // Floor at y=7 stays open air above hoppers at y=6; open signs/gates hold lava at y=9!
    set(0, 8, 0, 'minecraft:spruce_fence_gate', 'kill_chamber', 'facing=north,open=true');
    set(1, 8, 0, 'minecraft:spruce_fence_gate', 'kill_chamber', 'facing=north,open=true');
    set(0, 8, 1, 'minecraft:spruce_fence_gate', 'kill_chamber', 'facing=south,open=true');
    set(1, 8, 1, 'minecraft:spruce_fence_gate', 'kill_chamber', 'facing=south,open=true');
    set(0, 9, 0, 'minecraft:lava', 'kill_chamber');
    set(1, 9, 0, 'minecraft:lava', 'kill_chamber');
    set(0, 9, 1, 'minecraft:lava', 'kill_chamber');
    set(1, 9, 1, 'minecraft:lava', 'kill_chamber');
  } else if (config.killMode === 'auto_campfire') {
    set(0, 7, 0, 'minecraft:soul_campfire', 'kill_chamber', 'lit=true');
    set(1, 7, 0, 'minecraft:soul_campfire', 'kill_chamber', 'lit=true');
    set(0, 7, 1, 'minecraft:soul_campfire', 'kill_chamber', 'lit=true');
    set(1, 7, 1, 'minecraft:soul_campfire', 'kill_chamber', 'lit=true');
  } else if (config.killMode === 'dual_magma') {
    set(0, 7, 0, 'minecraft:magma_block', 'kill_chamber');
    set(1, 7, 0, 'minecraft:magma_block', 'kill_chamber');
    set(0, 7, 1, 'minecraft:magma_block', 'kill_chamber');
    set(1, 7, 1, 'minecraft:magma_block', 'kill_chamber');
    entities.push({ x: 0, y: 7.5, z: 0, type: 'hopper_minecart' });
    entities.push({ x: 1, y: 7.5, z: 1, type: 'hopper_minecart' });
  } else {
    // Manual XP kill chamber: bottom half slabs so player hits feet safely through gap
    set(0, 7, 0, 'minecraft:polished_deepslate_slab', 'kill_chamber', 'type=bottom');
    set(1, 7, 0, 'minecraft:polished_deepslate_slab', 'kill_chamber', 'type=bottom');
    set(0, 7, 1, 'minecraft:polished_deepslate_slab', 'kill_chamber', 'type=bottom');
    set(1, 7, 1, 'minecraft:polished_deepslate_slab', 'kill_chamber', 'type=bottom');
    // Access hatch on +Z viewing corridor
    clear(0, 8, shaftHalf);
    clear(1, 8, shaftHalf);
    set(0, 9, 2, palette.trapdoor, 'kill_chamber', 'facing=south,open=true');
    set(1, 9, 2, palette.trapdoor, 'kill_chamber', 'facing=south,open=true');
  }

  // Central dark tinted-glass chute walls ascending from kill chamber (y=8..spawnStartY-1)
  for (let y = 8; y < spawnStartY; y++) {
    for (let x = -1; x <= 2; x++) {
      for (let z = -1; z <= 2; z++) {
        const isInterior = x >= 0 && x <= 1 && z >= 0 && z <= 1;
        if (!isInterior) {
          const isGlassSpot = y >= 8 && y <= 11 && (x === 0 || x === 1) && z === 2;
          set(x, y, z, isGlassSpot ? palette.windowGlass : palette.pillar, 'kill_chamber');
        }
      }
    }
  }

  // Arched tall windows on lower shaft section (y=9..11)
  for (const side of [-shaftHalf, shaftHalf]) {
    fill(side, 9, -1, side, 11, 1, palette.windowGlass, 'walls');
    fill(-1, 9, side, 1, 11, side, palette.windowGlass, 'walls');
  }
  // Copper cornice ledge at y = 12
  for (let x = -shaftHalf - 1; x <= shaftHalf + 1; x++) {
    set(x, 12, -shaftHalf - 1, palette.trim, 'walls');
    set(x, 12, shaftHalf + 1, palette.trim, 'walls');
  }
  for (let z = -shaftHalf; z <= shaftHalf; z++) {
    set(-shaftHalf - 1, 12, z, palette.trim, 'walls');
    set(shaftHalf + 1, 12, z, palette.trim, 'walls');
  }

  // ------------------------------------------------------------------
  // 5. GRAND 4-SIDED CLOCK TOWER SECTION (y = 13..27)
  //    Illuminated recessed dials + internal copper gear reliefs + real hands
  // ------------------------------------------------------------------
  const clockHalf = 5;
  for (let y = clockSectionStartY; y <= clockSectionTopY; y++) {
    for (let x = -clockHalf; x <= clockHalf; x++) {
      for (let z = -clockHalf; z <= clockHalf; z++) {
        const onEdge = Math.abs(x) === clockHalf || Math.abs(z) === clockHalf;
        const onCorner = Math.abs(x) === clockHalf && Math.abs(z) === clockHalf;
        if (onEdge) {
          const useAccent = (x + y + z) % 7 === 0 && !onCorner;
          set(
            x,
            y,
            z,
            onCorner ? palette.pillar : useAccent ? palette.wallAccent : palette.wallPrimary,
            'walls',
          );
        }
      }
    }
  }

  // Corner exterior trim ribs & mid-tower copper sconces
  for (const cx of [-clockHalf - 1, clockHalf + 1]) {
    for (const cz of [-clockHalf - 1, clockHalf + 1]) {
      set(cx, 15, cz, palette.trim, 'walls');
      set(cx, 16, cz, palette.lightBlock, 'lighting');
      set(cx, 26, cz, palette.trim, 'walls');
      set(cx, 27, cz, palette.lightBlock, 'lighting');
    }
  }

  // Clock faces centered at y = 21 on all 4 cardinal walls (radius = 3 -> 7x7 glowing face, 9x9 ornate frame!)
  const clockCenters: TowerBlueprint['clockCenters'] = [
    { face: 'south', x: 0, y: clockCenterY, z: clockHalf },
    { face: 'north', x: 0, y: clockCenterY, z: -clockHalf },
    { face: 'east', x: clockHalf, y: clockCenterY, z: 0 },
    { face: 'west', x: -clockHalf, y: clockCenterY, z: 0 },
  ];

  const drawClockFace = (face: 'north' | 'south' | 'east' | 'west') => {
    for (let u = -4; u <= 4; u++) {
      for (let v = -4; v <= 4; v++) {
        const distSq = u * u + v * v;
        const wy = clockCenterY + v;
        let wx = 0;
        let wz = 0;
        let outX = 0;
        let outZ = 0;
        if (face === 'south') { wx = u; wz = clockHalf; outZ = 1; }
        else if (face === 'north') { wx = -u; wz = -clockHalf; outZ = -1; }
        else if (face === 'east') { wx = clockHalf; wz = -u; outX = 1; }
        else { wx = -clockHalf; wz = u; outX = -1; }

        if (distSq <= 9.5) {
          // Recessed glowing clock face
          set(wx, wy, wz, palette.clockFace, 'clockwork');
          // 12, 3, 6, 9 numerals sitting 1 block flush in frame or on dial
          const isCardinal =
            (u === 0 && Math.abs(v) === 3) || (v === 0 && Math.abs(u) === 3);
          const isHourTick =
            (Math.abs(u) === 2 && Math.abs(v) === 2);
          if (isCardinal) {
            set(wx + outX, wy, wz + outZ, palette.clockNumeral, 'clockwork');
          } else if (isHourTick) {
            set(wx + outX, wy, wz + outZ, palette.trim, 'clockwork');
          }
          // Default 3 o'clock / 12 o'clock hands projecting outward (also updated live in datapack!)
          if (u === 0 && v === 0) {
            set(wx + outX, wy, wz + outZ, palette.clockFrame, 'clock_hands');
          } else if (u === 0 && (v === 1 || v === 2)) {
            set(wx + outX, wy, wz + outZ, palette.clockHand, 'clock_hands');
          } else if (v === 0 && (u === 1 || u === 2)) {
            set(wx + outX, wy, wz + outZ, palette.clockHand, 'clock_hands');
          }
        } else if (distSq <= 16.5) {
          // Raised ornate clock ring frame
          set(wx + outX, wy, wz + outZ, palette.clockFrame, 'clockwork');
          set(wx, wy, wz, palette.pillar, 'clockwork');
        }
      }
    }
  };

  drawClockFace('south');
  drawClockFace('north');
  drawClockFace('east');
  drawClockFace('west');

  // Internal decorative copper gearwheel cross-bracing around the drop chute (visible in cutaway!)
  for (const gy of [16, 21, 25]) {
    for (let i = -3; i <= 3; i++) {
      if (Math.abs(i) >= 2) {
        set(i, gy, -3, palette.gearBlock, 'clockwork');
        set(i, gy, 3, palette.gearBlock, 'clockwork');
        set(-3, gy, i, palette.gearBlock, 'clockwork');
        set(3, gy, i, palette.gearBlock, 'clockwork');
      }
    }
  }

  // Heavy cornice ledge separating clock room from spawning chambers (y = 28)
  for (let x = -clockHalf - 1; x <= clockHalf + 1; x++) {
    for (let z = -clockHalf - 1; z <= clockHalf + 1; z++) {
      const onOuter = Math.abs(x) === clockHalf + 1 || Math.abs(z) === clockHalf + 1;
      const onWall = Math.abs(x) === clockHalf || Math.abs(z) === clockHalf;
      if (onOuter) set(x, 28, z, palette.trim, 'walls');
      else if (onWall) set(x, 28, z, palette.pillar, 'walls');
    }
  }
  // Light-tight ceiling under first spawn chamber so light NEVER leaks upward from clock!
  for (let x = -clockHalf + 1; x <= clockHalf - 1; x++) {
    for (let z = -clockHalf + 1; z <= clockHalf - 1; z++) {
      if (!(x >= 0 && x <= 1 && z >= 0 && z <= 1)) {
        set(x, 28, z, palette.wallPrimary, 'spawn_floors');
      }
    }
  }

  // ------------------------------------------------------------------
  // 6. DARKENED MOB SPAWNING FLOORS (y = spawnStartY .. spawnEndY)
  //    Slightly overhanging architectural chamber (x, z in [-6, 6] => 13x13!)
  //    Periodic clock-driven water flush dispensers push mobs into central 2x2 drop chute!
  // ------------------------------------------------------------------
  const spawnHalf = 6;
  let spawnTiles = 0;

  for (let f = 0; f < config.spawnFloors; f++) {
    const baseY = spawnStartY + f * floorHeight;

    // Outer masonry walls (glass viewing band lets players inspect pods / spawn chambers)
    for (let y = baseY; y < baseY + floorHeight; y++) {
      for (let x = -spawnHalf; x <= spawnHalf; x++) {
        for (let z = -spawnHalf; z <= spawnHalf; z++) {
          const onEdge = Math.abs(x) === spawnHalf || Math.abs(z) === spawnHalf;
          const onCorner = Math.abs(x) === spawnHalf && Math.abs(z) === spawnHalf;
          if (onEdge) {
            const useGlassBand =
              (config.tintedGlassBand || config.farmType === 'iron_farm') &&
              (y === baseY + 2 || (config.farmType === 'iron_farm' && y === baseY + 1)) &&
              !onCorner &&
              Math.abs(x) <= 3 &&
              Math.abs(z) === spawnHalf;
            const useGlassSide =
              (config.tintedGlassBand || config.farmType === 'iron_farm') &&
              (y === baseY + 2 || (config.farmType === 'iron_farm' && y === baseY + 1)) &&
              !onCorner &&
              Math.abs(z) <= 3 &&
              Math.abs(x) === spawnHalf;
            if (useGlassBand || useGlassSide) {
              set(x, y, z, palette.windowGlass, 'spawn_floors');
            } else {
              set(x, y, z, onCorner ? palette.pillar : palette.wallPrimary, 'spawn_floors');
            }
          }
        }
      }
    }

    if (config.farmType === 'iron_farm') {
      // ------------------------------------------------------------------
      // IRON GOLEM POD: 3 Villagers (beds + workstations) + 1 Scare Zombie
      //                 + Smooth stone water-flushed spawning pad around central 2x2 chute!
      // ------------------------------------------------------------------
      for (let x = -spawnHalf + 1; x <= spawnHalf - 1; x++) {
        for (let z = -spawnHalf + 1; z <= spawnHalf - 1; z++) {
          const isChute = x >= 0 && x <= 1 && z >= 0 && z <= 1;
          if (isChute) {
            clear(x, baseY, z);
          } else {
            // Smooth stone high-visibility spawning deck
            set(x, baseY, z, 'minecraft:smooth_stone', 'spawn_floors');
            spawnTiles++;
          }
        }
      }

      // Water push channels sweeping Iron Golems into central 2x2 Lava Blade chute
      for (let x = -spawnHalf + 1; x <= -1; x++) {
        set(x, baseY + 1, 0, 'minecraft:water', 'water');
        set(x, baseY + 1, 1, 'minecraft:water', 'water');
        flushWaterCoords.push({ x, y: baseY + 1, z: 0 });
        flushWaterCoords.push({ x, y: baseY + 1, z: 1 });
      }
      for (let x = 2; x <= spawnHalf - 1; x++) {
        set(x, baseY + 1, 0, 'minecraft:water', 'water');
        set(x, baseY + 1, 1, 'minecraft:water', 'water');
        flushWaterCoords.push({ x, y: baseY + 1, z: 0 });
        flushWaterCoords.push({ x, y: baseY + 1, z: 1 });
      }

      // Open fence gates along the chute lip keep water suspended while letting golems fall!
      set(-1, baseY, 0, 'minecraft:spruce_fence_gate', 'spawn_floors', 'facing=west,open=true');
      set(-1, baseY, 1, 'minecraft:spruce_fence_gate', 'spawn_floors', 'facing=west,open=true');
      set(2, baseY, 0, 'minecraft:spruce_fence_gate', 'spawn_floors', 'facing=east,open=true');
      set(2, baseY, 1, 'minecraft:spruce_fence_gate', 'spawn_floors', 'facing=east,open=true');

      // West Villager Sleeping Alcove (3 white beds + glass containment + workstations)
      set(-4, baseY + 1, -4, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=head');
      set(-4, baseY + 1, -3, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=foot');
      set(-3, baseY + 1, -4, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=head');
      set(-3, baseY + 1, -3, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=foot');
      set(-2, baseY + 1, -4, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=head');
      set(-2, baseY + 1, -3, 'minecraft:white_bed', 'spawn_floors', 'facing=north,part=foot');

      // Workstations keeping villager professions locked
      set(-4, baseY + 1, -2, 'minecraft:smithing_table', 'spawn_floors');
      set(-3, baseY + 1, -2, 'minecraft:composter', 'spawn_floors');
      set(-2, baseY + 1, -2, 'minecraft:smithing_table', 'spawn_floors');

      // Iron bars separating villagers from zombie scare alcove while preserving sightline
      set(-1, baseY + 1, -3, 'minecraft:iron_bars', 'spawn_floors');
      set(-1, baseY + 2, -3, 'minecraft:iron_bars', 'spawn_floors');
      set(-1, baseY + 1, -4, 'minecraft:iron_bars', 'spawn_floors');
      set(-1, baseY + 2, -4, 'minecraft:iron_bars', 'spawn_floors');

      // Night sleep-reset sightline shutter coords (briefly filled with stone/glass at night!)
      ironShutterCoords.push({ x: 0, y: baseY + 2, z: -3 });
      ironShutterCoords.push({ x: 0, y: baseY + 2, z: -4 });

      // East Zombie Scare Alcove (safe enclosed chamber, light-protected roof!)
      set(1, baseY + 1, -5, palette.pillar, 'spawn_floors');
      set(2, baseY + 1, -5, palette.pillar, 'spawn_floors');
      set(3, baseY + 1, -3, palette.windowGlass, 'spawn_floors');
      set(3, baseY + 2, -3, palette.windowGlass, 'spawn_floors');
      set(3, baseY + 1, -4, palette.windowGlass, 'spawn_floors');
      set(3, baseY + 2, -4, palette.windowGlass, 'spawn_floors');
      set(2, baseY + 1, -2, palette.windowGlass, 'spawn_floors');
      set(2, baseY + 2, -2, palette.windowGlass, 'spawn_floors');
      set(1, baseY + 1, -2, palette.windowGlass, 'spawn_floors');
      set(1, baseY + 2, -2, palette.windowGlass, 'spawn_floors');

      // Subtle decorative poppy & lantern corner on pod floor (iron farm vibe!)
      set(-4, baseY + 1, 4, 'minecraft:poppy', 'lighting');
      set(4, baseY + 1, 4, palette.lightBlock, 'lighting');

      // Pre-populated entities (3 villagers + 1 named Scare Zombie per pod)
      if (config.summonIronEntities) {
        entities.push({ x: -4, y: baseY + 2, z: -3, type: 'villager', tag: `pod_${f}_v1` });
        entities.push({ x: -3, y: baseY + 2, z: -3, type: 'villager', tag: `pod_${f}_v2` });
        entities.push({ x: -2, y: baseY + 2, z: -3, type: 'villager', tag: `pod_${f}_v3` });
        entities.push({
          x: 2,
          y: baseY + 1,
          z: -3,
          type: 'zombie',
          tag: `pod_${f}_z`,
          customName: 'Scarecrow',
        });
      }
    } else {
      // Spawning quadrant pads (4 pads separated by 2-wide water-flush channels draining to center 2x2 chute!)
      for (let x = -spawnHalf + 1; x <= spawnHalf - 1; x++) {
        for (let z = -spawnHalf + 1; z <= spawnHalf - 1; z++) {
          const isChute = x >= 0 && x <= 1 && z >= 0 && z <= 1;
          const isChannelX = z === 0 || z === 1;
          const isChannelZ = x === 0 || x === 1;

          if (isChute) {
            clear(x, baseY, z);
            // Line top of chute edges with open trapdoors on spawning side so mobs walk right in
          } else if (isChannelX || isChannelZ) {
            // Recessed water channel bed
            set(x, baseY - 1, z, 'minecraft:stone_bricks', 'spawn_floors');
            clear(x, baseY, z);
            // Record flush water coords along the 4 cardinal channels
            if (Math.abs(x) >= 2 || Math.abs(z) >= 2) {
              set(x, baseY, z, 'minecraft:water', 'water');
              flushWaterCoords.push({ x, y: baseY, z });
            }
          } else {
            // High-efficiency solid spawning pad
            set(x, baseY, z, 'minecraft:deepslate_bricks', 'spawn_floors');
            spawnTiles++;

            // Anti-spider grid (carpets spaced every 2 blocks prevents 3x3 spider spawning footprint)
            if (config.antiSpiderSlabs) {
              if ((Math.abs(x) === 3 || Math.abs(x) === 5) && (Math.abs(z) === 3 || Math.abs(z) === 5)) {
                set(x, baseY + 1, z, 'minecraft:gray_carpet', 'spawn_floors');
              }
            }
          }
        }
      }

      // Open trapdoors flanking the 2x2 central drop chute (mobs treat open trapdoors as solid blocks!)
      set(-1, baseY, 0, palette.trapdoor, 'spawn_floors', 'facing=west,open=true');
      set(-1, baseY, 1, palette.trapdoor, 'spawn_floors', 'facing=west,open=true');
      set(2, baseY, 0, palette.trapdoor, 'spawn_floors', 'facing=east,open=true');
      set(2, baseY, 1, palette.trapdoor, 'spawn_floors', 'facing=east,open=true');
      set(0, baseY, -1, palette.trapdoor, 'spawn_floors', 'facing=north,open=true');
      set(1, baseY, -1, palette.trapdoor, 'spawn_floors', 'facing=north,open=true');
      set(0, baseY, 2, palette.trapdoor, 'spawn_floors', 'facing=south,open=true');
      set(1, baseY, 2, palette.trapdoor, 'spawn_floors', 'facing=south,open=true');

      // Water-flush dispensers mounted at the 4 ends of each cardinal channel (triggered on clock chime!)
      dispenserCoords.push({ x: -spawnHalf + 1, y: baseY + 1, z: 0, facing: 'east' });
      dispenserCoords.push({ x: spawnHalf - 1, y: baseY + 1, z: 1, facing: 'west' });
      dispenserCoords.push({ x: 0, y: baseY + 1, z: -spawnHalf + 1, facing: 'south' });
      dispenserCoords.push({ x: 1, y: baseY + 1, z: spawnHalf - 1, facing: 'north' });

      set(-spawnHalf + 1, baseY + 1, 0, 'minecraft:dispenser', 'water', 'facing=east');
      set(spawnHalf - 1, baseY + 1, 1, 'minecraft:dispenser', 'water', 'facing=west');
      set(0, baseY + 1, -spawnHalf + 1, 'minecraft:dispenser', 'water', 'facing=south');
      set(1, baseY + 1, spawnHalf - 1, 'minecraft:dispenser', 'water', 'facing=north');
    }

    // Horizontal trim band marking each tier from outside
    for (let x = -spawnHalf - 1; x <= spawnHalf + 1; x++) {
      set(x, baseY, -spawnHalf - 1, palette.trim, 'walls');
      set(x, baseY, spawnHalf + 1, palette.trim, 'walls');
    }
    for (let z = -spawnHalf; z <= spawnHalf; z++) {
      set(-spawnHalf - 1, baseY, z, palette.trim, 'walls');
      set(spawnHalf + 1, baseY, z, palette.trim, 'walls');
    }
  }

  // Light-tight ceiling over the top spawning floor (y = spawnEndY)
  for (let x = -spawnHalf; x <= spawnHalf; x++) {
    for (let z = -spawnHalf; z <= spawnHalf; z++) {
      set(x, spawnEndY, z, palette.pillar, 'spawn_floors');
    }
  }
  // Overhang cornice around belfry deck
  for (let x = -spawnHalf - 1; x <= spawnHalf + 1; x++) {
    set(x, spawnEndY, -spawnHalf - 1, palette.roofTrim, 'roof');
    set(x, spawnEndY, spawnHalf + 1, palette.roofTrim, 'roof');
  }
  for (let z = -spawnHalf; z <= spawnHalf; z++) {
    set(-spawnHalf - 1, spawnEndY, z, palette.roofTrim, 'roof');
    set(spawnHalf + 1, spawnEndY, z, palette.roofTrim, 'roof');
  }

  // ------------------------------------------------------------------
  // 7. OPEN BELFRY WITH HANGING BELL (y = belfryY .. belfryTopY)
  // ------------------------------------------------------------------
  const belfryHalf = 4;
  for (let y = belfryY; y <= belfryTopY; y++) {
    for (const bx of [-belfryHalf, belfryHalf]) {
      for (const bz of [-belfryHalf, belfryHalf]) {
        set(bx, y, bz, palette.pillar, 'roof');
      }
    }
    // Iron/fence balustrade on bottom layer of belfry
    if (y === belfryY) {
      for (let i = -belfryHalf + 1; i <= belfryHalf - 1; i++) {
        set(i, y, -belfryHalf, palette.fence, 'roof');
        set(i, y, belfryHalf, palette.fence, 'roof');
        set(-belfryHalf, y, i, palette.fence, 'roof');
        set(belfryHalf, y, i, palette.fence, 'roof');
      }
    }
  }
  // Corner lanterns around belfry deck
  for (const lx of [-spawnHalf, spawnHalf]) {
    for (const lz of [-spawnHalf, spawnHalf]) {
      set(lx, belfryY, lz, palette.fence, 'lighting');
      set(lx, belfryY + 1, lz, palette.lightBlock, 'lighting');
    }
  }
  // Hanging Minecraft Bell right under the steeple beam!
  set(0, belfryTopY - 1, 0, 'minecraft:bell', 'clockwork', 'attachment=ceiling');
  set(0, belfryTopY, 0, palette.trim, 'clockwork');
  set(1, belfryTopY, 0, palette.trim, 'clockwork');
  set(-1, belfryTopY, 0, palette.trim, 'clockwork');

  // ------------------------------------------------------------------
  // 8. STEEPED COPPER/SLATE SPIRE & LIGHTNING ROD
  // ------------------------------------------------------------------
  const spireLevels = [
    { half: 5, dy: 0 },
    { half: 5, dy: 1 },
    { half: 4, dy: 2 },
    { half: 4, dy: 3 },
    { half: 3, dy: 4 },
    { half: 3, dy: 5 },
    { half: 2, dy: 6 },
    { half: 2, dy: 7 },
    { half: 1, dy: 8 },
    { half: 1, dy: 9 },
    { half: 0, dy: 10 },
    { half: 0, dy: 11 },
  ];

  for (const lvl of spireLevels) {
    const y = roofStartY + lvl.dy;
    const h = lvl.half;
    for (let x = -h; x <= h; x++) {
      for (let z = -h; z <= h; z++) {
        const onEdge = Math.abs(x) === h || Math.abs(z) === h;
        if (onEdge) {
          const isTrim = Math.abs(x) === h && Math.abs(z) === h && h >= 2;
          set(x, y, z, isTrim ? palette.roofTrim : palette.roofPrimary, 'roof');
        }
      }
    }
    // Spawn-proof crown lantern on peak base
    if (h === 2 && lvl.dy === 7) {
      set(0, y, 0, palette.lightBlock, 'lighting');
    }
  }

  // Tall gilded spire + Lightning rod tip (protects copper roof from lightning!)
  const tipBaseY = roofStartY + 12;
  set(0, tipBaseY, 0, palette.roofTrim, 'roof');
  set(0, tipBaseY + 1, 0, palette.lightBlock, 'lighting');
  set(0, tipBaseY + 2, 0, 'minecraft:lightning_rod', 'roof');
  set(0, tipBaseY + 3, 0, 'minecraft:lightning_rod', 'roof');
  const spireTopY = tipBaseY + 3;

  // Compute bounds and accurate stats
  const blocks = Array.from(map.values());
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let hopperCount = 0;
  let chestCount = 0;
  let redstoneBlocks = 0;

  for (const b of blocks) {
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
    if (b.z > maxZ) maxZ = b.z;
    if (b.id === 'minecraft:hopper') hopperCount++;
    if (b.id === 'minecraft:chest') chestCount++;
    if (b.zone === 'redstone') redstoneBlocks++;
  }

  // Grounded realistic rates estimate
  // Mob Farm: ~320-450 drops/hr per tier in standard overworld light-lit surroundings
  // Iron Farm: ~340 iron ingots/hr per classic 3-villager scared pod
  const flushMultiplier = config.flushIntervalSec <= 15 ? 1.15 : config.flushIntervalSec <= 25 ? 1.0 : 0.82;
  const estimatedRatesPerHour =
    config.farmType === 'iron_farm'
      ? Math.round(config.spawnFloors * 340 * (config.nightSleepReset ? 1.05 : 0.82))
      : Math.round(spawnTiles * config.spawnFloors * 3.8 * flushMultiplier);

  return {
    farmType: config.farmType,
    blocks,
    entities,
    sorterLanes,
    flushWaterCoords,
    ironShutterCoords,
    dispenserCoords,
    clockCenters,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      width: maxX - minX + 1,
      depth: maxZ - minZ + 1,
      height: maxY - minY + 1,
    },
    stats: {
      totalBlocks: blocks.length,
      hopperCount,
      chestCount,
      redstoneBlocks,
      spawnTiles,
      sorterLanes: laneCount,
      estimatedRatesPerHour,
    },
    heights: {
      sorterTopY,
      killFloorY,
      clockCenterY,
      spawnStartY,
      spawnEndY,
      belfryY,
      spireTopY,
    },
  };
}
