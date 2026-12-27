import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import {
  IRON_FARM_DEFAULT_DROPS,
  MOB_DROP_CATALOG,
  MOB_FARM_DEFAULT_DROPS,
  type OverflowMode,
  type TowerBlueprint,
  type TowerConfig,
} from '../lib/towerTypes';

interface SorterPanelProps {
  config: TowerConfig;
  blueprint: TowerBlueprint;
  onChange: (patch: Partial<TowerConfig>) => void;
  onFocusSorter: () => void;
}

export function SorterPanel({ config, blueprint, onChange, onFocusSorter }: SorterPanelProps) {
  const toggleDrop = (id: string) => {
    const exists = config.selectedDrops.includes(id);
    if (exists) {
      if (config.selectedDrops.length <= 4) return; // keep min 4 lanes
      onChange({ selectedDrops: config.selectedDrops.filter((d) => d !== id) });
    } else {
      if (config.selectedDrops.length >= 10) return; // keep max 10 lanes
      onChange({ selectedDrops: [...config.selectedDrops, id] });
    }
  };

  const moveLane = (index: number, dir: -1 | 1) => {
    const next = [...config.selectedDrops];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ selectedDrops: next });
  };

  return (
    <aside
      aria-label="Automated item sorter"
      className="fixed top-[60px] right-0 bottom-0 z-20 w-full max-w-[390px] bg-[#121721]/95 border-l border-white/10 overflow-y-auto px-6 py-6 flex flex-col gap-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-100">
            Automated Item Sorter
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            ImpulseSV 1-wide tileable slices with pre-loaded NBT filter hoppers.
          </p>
        </div>
        <button
          type="button"
          onClick={onFocusSorter}
          className="text-xs text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer pt-0.5"
        >
          View in 3D
        </button>
      </div>

      {/* Quick Presets */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange({ selectedDrops: MOB_FARM_DEFAULT_DROPS })}
          className="flex-1 h-8 text-xs font-medium rounded-md border border-white/10 text-slate-300 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          Mob Drops Preset
        </button>
        <button
          type="button"
          onClick={() => onChange({ selectedDrops: IRON_FARM_DEFAULT_DROPS })}
          className="flex-1 h-8 text-xs font-medium rounded-md border border-white/10 text-slate-300 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          Iron Farm Preset
        </button>
      </div>

      {/* Active Lanes Order */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-200">Active Lanes (West → East)</h3>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {config.selectedDrops.length}/10 + 1 overflow
          </span>
        </div>
        <div className="flex flex-col border border-white/8 rounded-md divide-y divide-white/6 bg-[#0b0f16]/70">
          {blueprint.sorterLanes.map((lane, idx) => (
            <div key={lane.dropId} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-[11px] tabular-nums text-slate-500 w-4 shrink-0">
                  {idx + 1}
                </span>
                <span
                  className="w-3 h-3 rounded-sm shrink-0 border border-white/15"
                  style={{ backgroundColor: lane.color }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">{lane.name}</div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                    {lane.isOverflow
                      ? config.overflowMode === 'lava_trash'
                        ? 'Auto-incinerates unsorted items'
                        : 'Double chest catch-all'
                      : `${lane.filterCount} + 4 filter · stack ${lane.stackSize}`}
                  </div>
                </div>
              </div>
              {!lane.isOverflow && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${lane.name} left`}
                    disabled={idx === 0}
                    onClick={() => moveLane(idx, -1)}
                    className="p-1 text-slate-500 hover:text-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${lane.name} right`}
                    disabled={idx === config.selectedDrops.length - 1}
                    onClick={() => moveLane(idx, 1)}
                    className="p-1 text-slate-500 hover:text-slate-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Catalog Picker */}
      <section className="flex flex-col gap-2.5 border-t border-white/8 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-200">Mob Drop Filter Catalog</h3>
          <span className="text-[11px] text-slate-400">Pick 4–10 items</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {MOB_DROP_CATALOG.map((item) => {
            const active = config.selectedDrops.includes(item.id);
            const disabled = !active && config.selectedDrops.length >= 10;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleDrop(item.id)}
                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-amber-500/12 border-amber-500/55 text-slate-100'
                    : 'bg-white/[0.02] border-white/8 text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium truncate">{item.name}</span>
                </div>
                {active && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Overflow & Filler Naming */}
      <section className="flex flex-col gap-4 border-t border-white/8 pt-5 pb-4">
        <h3 className="text-sm font-medium text-slate-200">Overflow & Filter Sticks</h3>
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#0b0f16] rounded-md border border-white/8">
          {(
            [
              { id: 'double_chest', label: 'Double Chest' },
              { id: 'lava_trash', label: 'Lava Trash' },
            ] as Array<{ id: OverflowMode; label: string }>
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChange({ overflowMode: mode.id })}
              className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                config.overflowMode === mode.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-slate-400">Renamed Filter Filler Stick</span>
          <input
            type="text"
            value={config.fillerName}
            onChange={(e) => onChange({ fillerName: e.target.value })}
            maxLength={24}
            className="w-full h-9 px-3 rounded-md bg-[#0b0f16] border border-white/10 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500/70"
          />
          <span className="text-[11px] text-slate-500">
            Slots 1–4 hold uniquely named filler sticks so stray sticks never jam the filter.
          </span>
        </label>
      </section>
    </aside>
  );
}
