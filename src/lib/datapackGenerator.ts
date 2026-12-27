import JSZip from 'jszip';
import {
  type BlueprintBlock,
  MATERIAL_PALETTES,
  MC_VERSIONS,
  type TowerBlueprint,
  type TowerConfig,
} from './towerTypes';

export interface DatapackFile {
  path: string;
  content: string;
  language: 'mcfunction' | 'json' | 'text';
  summary: string;
}

export interface GeneratedDatapack {
  zipName: string;
  namespace: string;
  packFormat: number;
  fnFolder: string;
  commandCount: number;
  partCount: number;
  files: DatapackFile[];
}

function sanitizeNamespace(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'clocktower_farm';
}

function formatBlockSpec(block: BlueprintBlock, useComponents: boolean): string {
  const stateStr = block.state ? `[${block.state}]` : '';
  if (block.filterMeta) {
    const { itemId, itemCount, fillerName } = block.filterMeta;
    const safeName = fillerName.replace(/["'\\]/g, '') || 'CF_Filter';
    if (useComponents) {
      // 1.20.5+ / 1.21+ item component format
      const items = [
        `{Slot:0b,id:"${itemId}",count:${itemCount}}`,
        `{Slot:1b,id:"minecraft:stick",count:1,components:{"minecraft:custom_name":'{"text":"${safeName} 1"}'}}`,
        `{Slot:2b,id:"minecraft:stick",count:1,components:{"minecraft:custom_name":'{"text":"${safeName} 2"}'}}`,
        `{Slot:3b,id:"minecraft:stick",count:1,components:{"minecraft:custom_name":'{"text":"${safeName} 3"}'}}`,
        `{Slot:4b,id:"minecraft:stick",count:1,components:{"minecraft:custom_name":'{"text":"${safeName} 4"}'}}`,
      ];
      return `${block.id}${stateStr}{Items:[${items.join(',')}]}`;
    } else {
      // 1.20.4 and earlier legacy NBT format
      const items = [
        `{Slot:0b,id:"${itemId}",Count:${itemCount}b}`,
        `{Slot:1b,id:"minecraft:stick",Count:1b,tag:{display:{Name:'{"text":"${safeName} 1"}'}}}`,
        `{Slot:2b,id:"minecraft:stick",Count:1b,tag:{display:{Name:'{"text":"${safeName} 2"}'}}}`,
        `{Slot:3b,id:"minecraft:stick",Count:1b,tag:{display:{Name:'{"text":"${safeName} 3"}'}}}`,
        `{Slot:4b,id:"minecraft:stick",Count:1b,tag:{display:{Name:'{"text":"${safeName} 4"}'}}}`,
      ];
      return `${block.id}${stateStr}{Items:[${items.join(',')}]}`;
    }
  }
  return `${block.id}${stateStr}`;
}

/**
 * Compresses identical non-NBT blocks into run-length `fill` commands along X and Y,
 * drastically shrinking the generated .mcfunction size while staying 100% lossless.
 */
function compressBlocksToCommands(blocks: BlueprintBlock[], useComponents: boolean): string[] {
  const simple: BlueprintBlock[] = [];
  const complex: BlueprintBlock[] = [];

  for (const b of blocks) {
    // Redstone dust, torches, repeaters, comparators, hoppers with NBT, doors/trapdoors placed AFTER solid blocks!
    const isDependent =
      Boolean(b.filterMeta) ||
      b.id === 'minecraft:redstone_wire' ||
      b.id === 'minecraft:redstone_wall_torch' ||
      b.id === 'minecraft:repeater' ||
      b.id === 'minecraft:comparator' ||
      b.id === 'minecraft:lantern' ||
      b.id === 'minecraft:soul_lantern' ||
      b.id === 'minecraft:bell' ||
      b.id === 'minecraft:gray_carpet' ||
      b.id === 'minecraft:water';
    if (isDependent) {
      complex.push(b);
    } else {
      simple.push(b);
    }
  }

  // Group simple blocks by exact blockspec
  const bySpec = new Map<string, Set<string>>();
  const parsed = new Map<string, [number, number, number]>();

  for (const b of simple) {
    const spec = formatBlockSpec(b, useComponents);
    let set = bySpec.get(spec);
    if (!set) {
      set = new Set();
      bySpec.set(spec, set);
    }
    const key = `${b.x},${b.y},${b.z}`;
    set.add(key);
    parsed.set(key, [b.x, b.y, b.z]);
  }

  const commands: string[] = [];

  for (const [spec, coords] of bySpec.entries()) {
    const visited = new Set<string>();
    const sorted = Array.from(coords)
      .map((k) => ({ key: k, pos: parsed.get(k)! }))
      .sort((a, b) => a.pos[1] - b.pos[1] || a.pos[2] - b.pos[2] || a.pos[0] - b.pos[0]);

    for (const item of sorted) {
      if (visited.has(item.key)) continue;
      const [x, y, z] = item.pos;

      // Expand along X
      let maxX = x;
      while (coords.has(`${maxX + 1},${y},${z}`) && !visited.has(`${maxX + 1},${y},${z}`)) {
        maxX++;
      }

      // Expand along Z
      let maxZ = z;
      outerZ: while (true) {
        const nextZ = maxZ + 1;
        for (let tx = x; tx <= maxX; tx++) {
          const k = `${tx},${y},${nextZ}`;
          if (!coords.has(k) || visited.has(k)) break outerZ;
        }
        maxZ = nextZ;
      }

      // Expand along Y
      let maxY = y;
      outerY: while (true) {
        const nextY = maxY + 1;
        for (let tx = x; tx <= maxX; tx++) {
          for (let tz = z; tz <= maxZ; tz++) {
            const k = `${tx},${nextY},${tz}`;
            if (!coords.has(k) || visited.has(k)) break outerY;
          }
        }
        maxY = nextY;
      }

      for (let tx = x; tx <= maxX; tx++) {
        for (let ty = y; ty <= maxY; ty++) {
          for (let tz = z; tz <= maxZ; tz++) {
            visited.add(`${tx},${ty},${tz}`);
          }
        }
      }

      if (x === maxX && y === maxY && z === maxZ) {
        commands.push(`setblock ~${x} ~${y} ~${z} ${spec}`);
      } else {
        commands.push(`fill ~${x} ~${y} ~${z} ~${maxX} ~${maxY} ~${maxZ} ${spec}`);
      }
    }
  }

  // Sort dependent blocks bottom-to-top so supporting blocks already exist
  complex.sort((a, b) => {
    const prio = (blk: BlueprintBlock) => {
      if (blk.filterMeta) return 1;
      if (blk.id === 'minecraft:water') return 2;
      if (blk.id === 'minecraft:redstone_wall_torch') return 4;
      if (blk.id === 'minecraft:repeater' || blk.id === 'minecraft:comparator') return 5;
      if (blk.id === 'minecraft:redstone_wire') return 6;
      return 3;
    };
    return prio(a) - prio(b) || a.y - b.y;
  });

  for (const b of complex) {
    commands.push(`setblock ~${b.x} ~${b.y} ~${b.z} ${formatBlockSpec(b, useComponents)}`);
  }

  return commands;
}

export function generateDatapack(config: TowerConfig, blueprint: TowerBlueprint): GeneratedDatapack {
  const ver = MC_VERSIONS.find((v) => v.id === config.mcVersion) ?? MC_VERSIONS[0];
  const palette = MATERIAL_PALETTES[config.style];
  const ns = sanitizeNamespace(config.namespace);
  const fnFolder = ver.singularFolders ? 'function' : 'functions';
  const tagsFolder = ver.singularFolders ? 'tags/function' : 'tags/functions';
  const flushTicks = Math.max(100, Math.round(config.flushIntervalSec * 20));
  const files: DatapackFile[] = [];

  const isIron = config.farmType === 'iron_farm';
  const farmLabel = isIron ? 'Iron Golem Clock Tower Farm' : 'Mob Farming Clock Tower';

  // 1. pack.mcmeta
  const packMcmeta = {
    pack: {
      pack_format: ver.packFormat,
      description: `Clockwork Forge · ${palette.name} ${farmLabel} (${blueprint.stats.sorterLanes} sorter lanes)`,
    },
  };
  files.push({
    path: 'pack.mcmeta',
    content: JSON.stringify(packMcmeta, null, 2),
    language: 'json',
    summary: `Datapack manifest for ${ver.label} (pack_format ${ver.packFormat})`,
  });

  // 2. Tag registries
  files.push({
    path: `data/minecraft/${tagsFolder}/load.json`,
    content: JSON.stringify({ values: [`${ns}:load`] }, null, 2),
    language: 'json',
    summary: 'Runs initialization & prints clickable commands on /reload',
  });
  files.push({
    path: `data/minecraft/${tagsFolder}/tick.json`,
    content: JSON.stringify({ values: [`${ns}:tick`] }, null, 2),
    language: 'json',
    summary: 'Runs clockwork hand updates & timed mob-flush chimes',
  });

  // 3. Compress placement commands into chunks
  const placementCommands = compressBlocksToCommands(blueprint.blocks, ver.useComponents);
  const chunkSize = 420;
  const chunks: string[][] = [];
  for (let i = 0; i < placementCommands.length; i += chunkSize) {
    chunks.push(placementCommands.slice(i, i + chunkSize));
  }
  if (chunks.length === 0) chunks.push([]);

  // 4. load.mcfunction
  const loadLines = [
    `scoreboard objectives add cf_state dummy`,
    `scoreboard objectives add cf_timer dummy`,
    `scoreboard objectives add cf_time dummy`,
    `tellraw @a [{"text":"\\n[Clockwork Forge] ","color":"gold","bold":true},{"text":"${farmLabel} loaded. ","color":"gray"},{"text":"[Build Here]","color":"green","bold":true,"clickEvent":{"action":"run_command","value":"/function ${ns}:build"},"hoverEvent":{"action":"show_text","contents":"Construct tower at your current position"}},{"text":"  "},{"text":"[Info]","color":"aqua","clickEvent":{"action":"run_command","value":"/function ${ns}:info"}},{"text":"  "},{"text":"[Undo]","color":"red","clickEvent":{"action":"run_command","value":"/function ${ns}:undo"}}]`,
  ];
  files.push({
    path: `data/${ns}/${fnFolder}/load.mcfunction`,
    content: loadLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Initializes scoreboards and prints clickable build controls in chat',
  });

  // 5. build.mcfunction
  const { minX, minY, minZ, maxX, maxY, maxZ } = blueprint.bounds;
  const buildLines = [
    `# Clockwork Forge — ${farmLabel} (${palette.name})`,
    `# Footprint: ${blueprint.bounds.width}x${blueprint.bounds.depth} | Height: ${blueprint.bounds.height} | Sorter Lanes: ${blueprint.stats.sorterLanes}`,
    `kill @e[type=minecraft:marker,tag=${ns}_anchor]`,
    `summon minecraft:marker ~ ~ ~ {Tags:["${ns}_anchor"]}`,
    `# Clear build volume cleanly before placing masonry & sorter`,
    `fill ~${minX - 1} ~${minY} ~${minZ - 1} ~${maxX + 1} ~${Math.min(maxY + 2, 24)} ~${maxZ + 1} minecraft:air`,
    `fill ~${minX - 1} ~25 ~${minZ - 1} ~${maxX + 1} ~${maxY + 2} ~${maxZ + 1} minecraft:air`,
    `# Build structure in chunked parts`,
    ...chunks.map((_, idx) => `function ${ns}:build_part_${String(idx + 1).padStart(2, '0')}`),
    `# Summon glowing item frames & entities`,
    `function ${ns}:build_entities`,
    `# Enable live clockwork timer`,
    `scoreboard players set #built cf_state 1`,
    `scoreboard players set #active cf_state 1`,
    `scoreboard players set #tick_timer cf_timer 0`,
    `scoreboard players set #hour_prev cf_time -1`,
    `execute at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run playsound minecraft:block.anvil.use master @a ~ ~ ~ 1 0.85`,
    `tellraw @a [{"text":"[Clockwork Forge] ","color":"gold","bold":true},{"text":"Tower constructed! Entrance faces South (+Z). Automated sorter armed with ${blueprint.stats.sorterLanes} lanes + overflow.","color":"white"}]`,
  ];
  files.push({
    path: `data/${ns}/${fnFolder}/build.mcfunction`,
    content: buildLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Places anchor marker, clears footprint, executes build chunks, and arms clock',
  });

  // 6. build_part_XX.mcfunction
  chunks.forEach((cmds, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    files.push({
      path: `data/${ns}/${fnFolder}/build_part_${num}.mcfunction`,
      content:
        `# Build Chunk ${num}/${String(chunks.length).padStart(2, '0')} (${cmds.length} commands)\n` +
        cmds.join('\n') +
        '\n',
      language: 'mcfunction',
      summary: `Compressed fill/setblock commands (${cmds.length} ops)`,
    });
  });

  // 7. build_entities.mcfunction (glowing item frames, villagers, named scare zombie, minecarts)
  const entityLines: string[] = [
    `# Glowing Item Frames displaying automated sorter lanes`,
  ];
  for (const ent of blueprint.entities) {
    if (ent.type === 'glow_item_frame' && ent.itemMcId) {
      if (ver.useComponents) {
        entityLines.push(
          `summon minecraft:glow_item_frame ~${ent.x} ~${ent.y} ~${ent.z} {Facing:${ent.facing ?? 3}b,Fixed:0b,Tags:["${ns}_entity"],Item:{id:"${ent.itemMcId}",count:1}}`,
        );
      } else {
        entityLines.push(
          `summon minecraft:glow_item_frame ~${ent.x} ~${ent.y} ~${ent.z} {Facing:${ent.facing ?? 3}b,Fixed:0b,Tags:["${ns}_entity"],Item:{id:"${ent.itemMcId}",Count:1b}}`,
        );
      }
    } else if (ent.type === 'hopper_minecart') {
      entityLines.push(
        `summon minecraft:hopper_minecart ~${ent.x} ~${ent.y} ~${ent.z} {Tags:["${ns}_entity"]}`,
      );
    } else if (ent.type === 'villager') {
      entityLines.push(
        `summon minecraft:villager ~${ent.x} ~${ent.y} ~${ent.z} {PersistenceRequired:1b,Tags:["${ns}_entity","${ns}_villager"],VillagerData:{profession:"minecraft:armorer",level:2,type:"minecraft:plains"}}`,
      );
    } else if (ent.type === 'zombie') {
      const zName = (ent.customName ?? 'Scarecrow').replace(/["'\\]/g, '');
      entityLines.push(
        `summon minecraft:zombie ~${ent.x} ~${ent.y} ~${ent.z} {PersistenceRequired:1b,CanPickUpLoot:0b,Silent:1b,Tags:["${ns}_entity","${ns}_zombie"],CustomName:'{"text":"${zName}"}',CustomNameVisible:0b}`,
      );
    }
  }
  files.push({
    path: `data/${ns}/${fnFolder}/build_entities.mcfunction`,
    content: entityLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: `Spawns ${blueprint.entities.length} item frames${isIron ? ', villagers, zombie,' : ''} and collection entities`,
  });

  // 8. tick.mcfunction
  const tickLines = [
    `execute unless score #built cf_state matches 1 run return 0`,
    `execute unless score #active cf_state matches 1 run return 0`,
  ];
  if (!isIron) {
    tickLines.push(
      `# Periodic water-flush cycle + bell chime`,
      `scoreboard players add #tick_timer cf_timer 1`,
      `execute if score #tick_timer cf_timer matches ${flushTicks}.. at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run function ${ns}:flush_cycle`,
    );
  }
  if (config.clockMode === 'live_daytime' || (isIron && config.nightSleepReset)) {
    tickLines.push(
      `execute store result score #current cf_time run time query daytime`,
    );
  }
  if (config.clockMode === 'live_daytime') {
    tickLines.push(
      `# Sync clock hands to world daytime`,
      `scoreboard players operation #hour cf_time = #current cf_time`,
      `scoreboard players set #div cf_time 3000`,
      `scoreboard players operation #hour cf_time /= #div cf_time`,
      `execute unless score #hour cf_time = #hour_prev cf_time at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run function ${ns}:clock_update`,
    );
  }
  if (isIron && config.nightSleepReset && blueprint.ironShutterCoords.length > 0) {
    tickLines.push(
      `# Brief night sightline break so villagers sleep 1s & reset Iron Golem spawn timer`,
      `execute if score #current cf_time matches 12550 at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run function ${ns}:iron_sleep_close`,
      `execute if score #current cf_time matches 12720 at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run function ${ns}:iron_sleep_open`,
    );
  }
  files.push({
    path: `data/${ns}/${fnFolder}/tick.mcfunction`,
    content: tickLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: isIron
      ? `Runs clockwork sync${config.nightSleepReset ? ' + night sleep-reset shutter' : ''}`
      : `Updates every game tick (${flushTicks}-tick flush cycle${config.clockMode === 'live_daytime' ? ' + daytime hands' : ''})`,
  });

  if (isIron && blueprint.ironShutterCoords.length > 0) {
    files.push({
      path: `data/${ns}/${fnFolder}/iron_sleep_close.mcfunction`,
      content: [
        `# Blocks zombie sightline briefly at dusk so villagers enter beds`,
        ...blueprint.ironShutterCoords.map((c) => `setblock ~${c.x} ~${c.y} ~${c.z} ${palette.pillar}`),
      ].join('\n') + '\n',
      language: 'mcfunction',
      summary: 'Closes sightline shutters so villagers sleep and reset golem timer',
    });
    files.push({
      path: `data/${ns}/${fnFolder}/iron_sleep_open.mcfunction`,
      content: [
        `# Re-opens zombie sightline after sleep reset to resume Iron Golem spawning`,
        ...blueprint.ironShutterCoords.map((c) => `setblock ~${c.x} ~${c.y} ~${c.z} minecraft:air`),
      ].join('\n') + '\n',
      language: 'mcfunction',
      summary: 'Re-opens sightline shutters to scare villagers and spawn golems',
    });
  }

  // 9. clock_update.mcfunction — actually redraws the 4 tower clock hands based on Minecraft's daytime!
  const clockHandBlock = palette.clockHand;
  const clockFaceBlock = palette.clockFace;
  const clockUpdateLines = [
    `scoreboard players operation #hour_prev cf_time = #hour cf_time`,
    `# Clear previous rotating hand blocks on all 4 clock faces`,
  ];

  // Clear inner clock cross/diagonals on all 4 faces (offset 1..2 from center)
  const handOffsets: Array<[number, number]> = [
    [0, 1], [0, 2],   // 12 o'clock
    [1, 1], [2, 2],   // 1:30
    [1, 0], [2, 0],   // 3 o'clock
    [1, -1], [2, -2], // 4:30
    [0, -1], [0, -2], // 6 o'clock
    [-1, -1], [-2, -2], // 7:30
    [-1, 0], [-2, 0], // 9 o'clock
    [-1, 1], [-2, 2], // 10:30
  ];

  const faceCoord = (
    face: 'north' | 'south' | 'east' | 'west',
    u: number,
    v: number,
    centerY: number,
  ) => {
    if (face === 'south') return `~${u} ~${centerY + v} ~6`;
    if (face === 'north') return `~${-u} ~${centerY + v} ~-6`;
    if (face === 'east') return `~6 ~${centerY + v} ~${-u}`;
    return `~-6 ~${centerY + v} ~${u}`;
  };

  for (const c of blueprint.clockCenters) {
    for (const [u, v] of handOffsets) {
      clockUpdateLines.push(`setblock ${faceCoord(c.face, u, v, c.y)} minecraft:air`);
    }
    clockUpdateLines.push(`setblock ${faceCoord(c.face, 0, 0, c.y)} ${palette.clockFrame}`);
  }

  // Draw hour hand matching Minecraft daytime ticks (0 = 6:00 AM, 6000 = 12:00 PM, 12000 = 6:00 PM, 18000 = Midnight)
  const timeVectors: Array<{ score: number; vec: [number, number] }> = [
    { score: 0, vec: [-1, 0] },   // 6:00 AM (9 o'clock position relative to top)
    { score: 1, vec: [-1, 1] },   // 9:00 AM
    { score: 2, vec: [0, 1] },    // 12:00 PM (Noon)
    { score: 3, vec: [1, 1] },    // 3:00 PM
    { score: 4, vec: [1, 0] },    // 6:00 PM
    { score: 5, vec: [1, -1] },   // 9:00 PM
    { score: 6, vec: [0, -1] },   // 12:00 AM (Midnight)
    { score: 7, vec: [-1, -1] },  // 3:00 AM
  ];

  for (const tv of timeVectors) {
    for (const c of blueprint.clockCenters) {
      clockUpdateLines.push(
        `execute if score #hour cf_time matches ${tv.score} run setblock ${faceCoord(c.face, tv.vec[0], tv.vec[1], c.y)} ${clockHandBlock}`,
      );
      clockUpdateLines.push(
        `execute if score #hour cf_time matches ${tv.score} run setblock ${faceCoord(c.face, tv.vec[0] * 2, tv.vec[1] * 2, c.y)} ${clockHandBlock}`,
      );
    }
  }
  if (config.chimeEnabled) {
    clockUpdateLines.push(
      `playsound minecraft:block.bell.use block @a ~ ~${blueprint.heights.belfryY} ~ 1.8 0.72`,
    );
  }
  clockUpdateLines.push(`# Clock faces use ${clockFaceBlock} for crisp twilight illumination`);
  files.push({
    path: `data/${ns}/${fnFolder}/clock_update.mcfunction`,
    content: clockUpdateLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Rotates all 4 tower clock hands every 3 Minecraft hours + chimes bell',
  });

  // 10. flush_cycle.mcfunction
  const flushLines = [
    `scoreboard players set #tick_timer cf_timer 0`,
    `# Trigger periodic flush pulse inside all ${config.spawnFloors} spawning tiers`,
    ...blueprint.flushWaterCoords.map((w) => `setblock ~${w.x} ~${w.y} ~${w.z} minecraft:water`),
  ];
  if (config.chimeEnabled) {
    flushLines.push(`playsound minecraft:block.bell.resonate block @a ~ ~${blueprint.heights.belfryY} ~ 1.2 0.85`);
  }
  flushLines.push(
    `schedule function ${ns}:flush_retract 6s`,
  );
  files.push({
    path: `data/${ns}/${fnFolder}/flush_cycle.mcfunction`,
    content: flushLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Flushes water channels across all spawning pads and chimes the belfry bell',
  });

  const retractLines = [
    `# Drain channels so new mobs spawn cleanly across full platforms`,
    `execute at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run function ${ns}:flush_drain`,
  ];
  files.push({
    path: `data/${ns}/${fnFolder}/flush_retract.mcfunction`,
    content: retractLines.join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Scheduled callback to drain flush water after 6 seconds',
  });

  const drainLines = blueprint.flushWaterCoords.map(
    (w) => `setblock ~${w.x} ~${w.y} ~${w.z} minecraft:air`,
  );
  files.push({
    path: `data/${ns}/${fnFolder}/flush_drain.mcfunction`,
    content: (drainLines.length ? drainLines.join('\n') : '# No channels') + '\n',
    language: 'mcfunction',
    summary: 'Clears water channels between flush intervals',
  });

  // 11. toggle_clock.mcfunction
  files.push({
    path: `data/${ns}/${fnFolder}/toggle_clock.mcfunction`,
    content: [
      `execute if score #active cf_state matches 1 run scoreboard players set #active cf_state 0`,
      `execute if score #active cf_state matches 0 run tellraw @a {"text":"[Clockwork Forge] Tower clock paused.","color":"yellow"}`,
      `execute unless score #active cf_state matches 0 run scoreboard players set #active cf_state 1`,
    ].join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Pauses or resumes the clockwork timer & flush cycle',
  });

  // 12. undo.mcfunction
  files.push({
    path: `data/${ns}/${fnFolder}/undo.mcfunction`,
    content: [
      `# Removes the last constructed tower anchored at ${ns}_anchor`,
      `execute at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run fill ~${minX - 2} ~${minY} ~${minZ - 2} ~${maxX + 2} ~${Math.min(maxY + 3, 24)} ~${maxZ + 2} minecraft:air`,
      `execute at @e[type=minecraft:marker,tag=${ns}_anchor,limit=1] run fill ~${minX - 2} ~25 ~${minZ - 2} ~${maxX + 2} ~${maxY + 3} ~${maxZ + 2} minecraft:air`,
      `kill @e[tag=${ns}_entity]`,
      `kill @e[type=minecraft:marker,tag=${ns}_anchor]`,
      `scoreboard players set #built cf_state 0`,
      `tellraw @a {"text":"[Clockwork Forge] Tower removed cleanly.","color":"red"}`,
    ].join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Deletes the constructed tower and entities at the saved anchor',
  });

  // 13. info.mcfunction
  const laneSummary = blueprint.sorterLanes
    .map((l, i) => `tellraw @a {"text":"  Lane ${i + 1}: ${l.name} (${l.isOverflow ? 'Overflow' : `${l.filterCount} filter items`})","color":"gray"}`)
    .join('\n');
  files.push({
    path: `data/${ns}/${fnFolder}/info.mcfunction`,
    content: [
      `tellraw @a {"text":"[Clockwork Forge] ${farmLabel}","color":"gold","bold":true}`,
      `tellraw @a {"text":"  Style: ${palette.name} | Version: ${ver.label}","color":"white"}`,
      `tellraw @a {"text":"  Dimensions: ${blueprint.bounds.width}x${blueprint.bounds.depth}x${blueprint.bounds.height} (${blueprint.stats.totalBlocks} blocks)","color":"white"}`,
      `tellraw @a {"text":"  ${isIron ? 'Villager Pods' : 'Spawning Tiers'}: ${config.spawnFloors} | Est. Rate: ~${blueprint.stats.estimatedRatesPerHour}/hr","color":"white"}`,
      laneSummary,
    ].join('\n') + '\n',
    language: 'mcfunction',
    summary: 'Prints tower dimensions and sorter lane order in chat',
  });

  // 14. README.txt
  files.push({
    path: 'README.txt',
    content: [
      `Clockwork Forge — ${farmLabel} Datapack`,
      `============================================================`,
      ``,
      `Target Version: ${ver.label} (pack_format ${ver.packFormat})`,
      `Farm Type:      ${isIron ? 'Iron Golem Farm (Villager Scare Pods + Lava Blade)' : 'Darkroom Mob Farm (Water-Flushed Tiers)'}`,
      `Architecture:   ${palette.name}`,
      `Footprint:      ${blueprint.bounds.width} × ${blueprint.bounds.depth} × ${blueprint.bounds.height} blocks`,
      `Blocks Placed:  ${blueprint.stats.totalBlocks.toLocaleString()}`,
      `Sorter Lanes:   ${blueprint.stats.sorterLanes} + 1 ${config.overflowMode === 'lava_trash' ? 'Trash Incinerator' : 'Overflow Double Chest'}`,
      isIron
        ? `Villager Pods:  ${config.spawnFloors} (${config.summonIronEntities ? 'pre-populated with 3 villagers + named zombie each' : 'empty pods ready for survival villagers'})`
        : `Flush Interval: Every ${config.flushIntervalSec} seconds`,
      ``,
      `Installation`,
      `------------`,
      `1. Place this .zip file directly inside your world's datapacks folder:`,
      `   .minecraft/saves/<YourWorld>/datapacks/`,
      `2. Open your world (or run /reload in chat).`,
      `3. Stand at the desired center ground level with clear sky above.`,
      `4. Click [Build Here] in chat or run:`,
      `   /function ${ns}:build`,
      ``,
      `Sorter Lanes (West to East, facing South +Z entrance)`,
      `-----------------------------------------------------`,
      ...blueprint.sorterLanes.map(
        (l, i) => `  ${i + 1}. ${l.name} (${l.mcId})${l.isOverflow ? '' : ` — pre-loaded ${l.filterCount} + 4 filler sticks`}`,
      ),
      ``,
      `Useful Commands`,
      `---------------`,
      `  /function ${ns}:build          Construct the tower at your feet`,
      ...(isIron && config.nightSleepReset
        ? [
            `  /function ${ns}:iron_sleep_close   Close zombie sightline shutters`,
            `  /function ${ns}:iron_sleep_open    Open zombie sightline shutters`,
          ]
        : [`  /function ${ns}:flush_cycle    Trigger an immediate water flush & chime`]),
      `  /function ${ns}:clock_update   Sync clock hands to current daytime`,
      `  /function ${ns}:info           Print tower stats & lane order`,
      `  /function ${ns}:undo           Remove the tower cleanly`,
      ``,
      isIron
        ? `Iron Farm Tip: Keep the tower at least 64 blocks away from other beds/villages so villagers link cleanly to the tower pods.`
        : `Survival Tip: Light up nearby caves and surface within 128 blocks or build 120 blocks above ocean level for maximum spawn rates.`,
    ].join('\n'),
    language: 'text',
    summary: 'Step-by-step installation guide and lane reference',
  });

  return {
    zipName: `${ns}-${isIron ? 'iron-' : ''}mc${config.mcVersion}.zip`,
    namespace: ns,
    packFormat: ver.packFormat,
    fnFolder,
    commandCount: placementCommands.length,
    partCount: chunks.length,
    files,
  };
}

/**
 * Generates a crisp 128x128 procedural pixel-art clock tower pack.png icon.
 */
function renderPackIconBlob(config: TowerConfig): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    const palette = MATERIAL_PALETTES[config.style];
    // Dusk sky backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#131b29');
    grad.addColorStop(1, '#263449');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle stars
    ctx.fillStyle = 'rgba(255,248,220,0.65)';
    for (const [sx, sy] of [[20, 22], [104, 18], [92, 42], [16, 56], [112, 66]]) {
      ctx.fillRect(sx, sy, 3, 3);
    }

    // Tower silhouette
    ctx.fillStyle = palette.swatchHex[0];
    ctx.fillRect(42, 44, 44, 72);
    // Base wider plinth
    ctx.fillRect(30, 92, 68, 24);
    // Copper spire
    ctx.fillStyle = palette.swatchHex[1];
    ctx.beginPath();
    ctx.moveTo(64, 10);
    ctx.lineTo(86, 44);
    ctx.lineTo(42, 44);
    ctx.closePath();
    ctx.fill();
    // Lightning rod
    ctx.fillStyle = palette.swatchHex[2];
    ctx.fillRect(62, 4, 4, 10);
    // Illuminated clock dial
    ctx.fillStyle = palette.swatchHex[2];
    ctx.fillRect(50, 54, 28, 28);
    ctx.fillStyle = '#fdf4c7';
    ctx.fillRect(54, 58, 20, 20);
    // Clock hands
    ctx.fillStyle = '#181c24';
    ctx.fillRect(63, 60, 2, 9);
    ctx.fillRect(63, 67, 8, 2);
    // Entrance arch
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(56, 100, 16, 16);

    // Frame border
    ctx.strokeStyle = palette.swatchHex[2];
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadDatapackZip(
  config: TowerConfig,
  datapack: GeneratedDatapack,
): Promise<void> {
  const zip = new JSZip();
  for (const file of datapack.files) {
    zip.file(file.path, file.content);
  }
  const iconBlob = await renderPackIconBlob(config);
  if (iconBlob) {
    zip.file('pack.png', iconBlob);
  }
  const content = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = datapack.zipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
