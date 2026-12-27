import {
  type ArchitectureStyleId,
  type ClockMode,
  type FarmType,
  type KillMode,
  MATERIAL_PALETTES,
  MC_VERSIONS,
  type McVersionId,
  type TowerBlueprint,
  type TowerConfig,
} from '../lib/towerTypes';
import { RotateCcw } from 'lucide-react';

interface ConfigurePanelProps {
  config: TowerConfig;
  blueprint: TowerBlueprint;
  onChange: (patch: Partial<TowerConfig>) => void;
  onFarmTypeChange: (farmType: FarmType) => void;
  onReset: () => void;
}

const STYLE_ORDER: ArchitectureStyleId[] = ['brass_deepslate', 'gothic_stone', 'sandstone_copper'];

const KILL_MODES: Array<{ id: KillMode; label: string; desc: string }> = [
  { id: 'auto_campfire', label: 'Auto Campfire', desc: 'Hands-free drop collection on soul campfires.' },
  { id: 'dual_magma', label: 'Magma & Carts', desc: 'Fast hopper minecart vacuum under magma floor.' },
  { id: 'manual_xp', label: 'Manual XP', desc: 'Low-HP arrival gap for looting sword farming.' },
];

const CLOCK_MODES: Array<{ id: ClockMode; label: string }> = [
  { id: 'live_daytime', label: 'Live Daytime' },
  { id: 'flush_countdown', label: 'Flush Cycle' },
  { id: 'static', label: 'Static Hands' },
];

export function ConfigurePanel({ config, blueprint, onChange, onFarmTypeChange, onReset }: ConfigurePanelProps) {
  const isIron = config.farmType === 'iron_farm';

  return (
    <aside
      aria-label="Tower configuration"
      className="fixed top-[60px] right-0 bottom-0 z-20 w-full max-w-[390px] bg-[#121721]/95 border-l border-white/10 overflow-y-auto px-6 py-6 flex flex-col gap-7"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-100">
            Tower Configuration
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Changes rebuild the 3D preview and datapack instantly.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 px-2 py-1 rounded hover:bg-white/5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Farm Mode Selector */}
      <section className="flex flex-col gap-2.5">
        <h3 className="text-sm font-medium text-slate-200">Farm Type</h3>
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0b0f16] rounded-md border border-white/8">
          <button
            type="button"
            onClick={() => onFarmTypeChange('mob_farm')}
            className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              !isIron ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Mob Farm
          </button>
          <button
            type="button"
            onClick={() => onFarmTypeChange('iron_farm')}
            className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              isIron ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Iron Farm
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          {isIron
            ? 'Villager scare pods with beds, workstations, zombie alcove, and suspended lava blade kill shaft.'
            : 'Light-tight multi-tier spawning platforms with clock-synced water flush channels.'}
        </p>
      </section>

      {/* Identity & Version */}
      <section className="flex flex-col gap-3 border-t border-white/8 pt-5">
        <h3 className="text-sm font-medium text-slate-200">Datapack Target</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-slate-400">Namespace</span>
            <input
              type="text"
              value={config.namespace}
              onChange={(e) => onChange({ namespace: e.target.value })}
              spellCheck={false}
              className="w-full h-9 px-3 rounded-md bg-[#0b0f16] border border-white/10 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500/70"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-slate-400">Minecraft Version</span>
            <select
              value={config.mcVersion}
              onChange={(e) => onChange({ mcVersion: e.target.value as McVersionId })}
              className="w-full h-9 px-2.5 rounded-md bg-[#0b0f16] border border-white/10 text-xs text-slate-100 focus:outline-none focus:border-amber-500/70 cursor-pointer"
            >
              {MC_VERSIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} (fmt {v.packFormat})
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Architectural Style */}
      <section className="flex flex-col gap-3 border-t border-white/8 pt-5">
        <h3 className="text-sm font-medium text-slate-200">Architecture Palette</h3>
        <div className="flex flex-col gap-2">
          {STYLE_ORDER.map((id) => {
            const p = MATERIAL_PALETTES[id];
            const active = config.style === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ style: id })}
                className={`w-full text-left px-3.5 py-3 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-amber-500/12 border-amber-500/60 text-slate-100'
                    : 'bg-white/[0.02] border-white/8 text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">{p.name}</div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{p.summary}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  {p.swatchHex.map((hex, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-sm border border-black/30"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Spawning Chamber / Iron Pod Parameters */}
      <section className="flex flex-col gap-4 border-t border-white/8 pt-5">
        <h3 className="text-sm font-medium text-slate-200">
          {isIron ? 'Iron Golem Pods' : 'Spawning Tower'}
        </h3>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">{isIron ? 'Villager Pods' : 'Spawning Tiers'}</span>
            <span className="font-mono tabular-nums text-slate-200">
              {config.spawnFloors}{' '}
              {isIron
                ? config.spawnFloors === 1
                  ? 'pod'
                  : 'pods'
                : config.spawnFloors === 1
                  ? 'floor'
                  : 'floors'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#0b0f16] rounded-md border border-white/8">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChange({ spawnFloors: n })}
                className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  config.spawnFloors === n
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {isIron ? (
          <div className="flex flex-col gap-2.5 pt-1">
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer select-none">
              <span>Auto-summon villagers & zombie</span>
              <input
                type="checkbox"
                checked={config.summonIronEntities}
                onChange={(e) => onChange({ summonIronEntities: e.target.checked })}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer select-none">
              <span>Night sleep-reset shutter</span>
              <input
                type="checkbox"
                checked={config.nightSleepReset}
                onChange={(e) => onChange({ nightSleepReset: e.target.checked })}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>
          </div>
        ) : (
          <>
            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Water Flush Interval</span>
                <span className="font-mono tabular-nums text-slate-200">{config.flushIntervalSec}s</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={5}
                value={config.flushIntervalSec}
                onChange={(e) => onChange({ flushIntervalSec: Number(e.target.value) })}
                className="cf-slider w-full"
              />
            </label>

            <div className="flex flex-col gap-2.5 pt-1">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer select-none">
                <span>Anti-spider carpet grid</span>
                <input
                  type="checkbox"
                  checked={config.antiSpiderSlabs}
                  onChange={(e) => onChange({ antiSpiderSlabs: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer select-none">
                <span>Tinted glass inspection band</span>
                <input
                  type="checkbox"
                  checked={config.tintedGlassBand}
                  onChange={(e) => onChange({ tintedGlassBand: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </label>
            </div>
          </>
        )}
      </section>

      {/* Kill Chamber & Clockwork */}
      <section className="flex flex-col gap-4 border-t border-white/8 pt-5">
        <h3 className="text-sm font-medium text-slate-200">
          {isIron ? 'Clockwork' : 'Kill Chamber & Clockwork'}
        </h3>
        {!isIron ? (
          <div className="flex flex-col gap-2">
            {KILL_MODES.map((km) => (
              <button
                key={km.id}
                type="button"
                onClick={() => onChange({ killMode: km.id })}
                className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                  config.killMode === km.id
                    ? 'bg-amber-500/12 border-amber-500/60 text-slate-100'
                    : 'bg-white/[0.02] border-white/8 text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="text-xs font-medium">{km.label}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{km.desc}</div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 leading-relaxed">
            Golem kill chamber uses a suspended lava blade above 4 collection hoppers so iron ingots and poppies never burn.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <span className="text-xs text-slate-400">Clock Hand Sync</span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#0b0f16] rounded-md border border-white/8">
            {CLOCK_MODES.map((cm) => (
              <button
                key={cm.id}
                type="button"
                onClick={() => onChange({ clockMode: cm.id })}
                className={`h-8 px-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                  config.clockMode === cm.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {cm.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer select-none">
          <span>Belfry bell chime on hour</span>
          <input
            type="checkbox"
            checked={config.chimeEnabled}
            onChange={(e) => onChange({ chimeEnabled: e.target.checked })}
            className="w-4 h-4 accent-amber-500 cursor-pointer"
          />
        </label>
      </section>

      {/* Structural Summary Table */}
      <section className="border-t border-white/8 pt-5 pb-4">
        <h3 className="text-sm font-medium text-slate-200 mb-3">Blueprint Specs</h3>
        <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">Footprint</dt>
            <dd className="font-mono tabular-nums text-slate-100">
              {blueprint.bounds.width}×{blueprint.bounds.depth}
            </dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">Height</dt>
            <dd className="font-mono tabular-nums text-slate-100">{blueprint.bounds.height} blk</dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">Blocks</dt>
            <dd className="font-mono tabular-nums text-slate-100">
              {blueprint.stats.totalBlocks.toLocaleString()}
            </dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">Hoppers</dt>
            <dd className="font-mono tabular-nums text-slate-100">{blueprint.stats.hopperCount}</dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">Chests</dt>
            <dd className="font-mono tabular-nums text-slate-100">{blueprint.stats.chestCount}</dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
            <dt className="text-slate-400">{isIron ? 'Est. Iron' : 'Est. Drops'}</dt>
            <dd className="font-mono tabular-nums text-amber-400">
              ~{blueprint.stats.estimatedRatesPerHour.toLocaleString()}/hr
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
