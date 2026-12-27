import { ChevronDown, ChevronUp, Droplets, Moon, Pause, Play, Scissors, Sun } from 'lucide-react';
import type { CameraPresetId } from '../lib/towerTypes';

interface BottomDockProps {
  maxY: number;
  sliceMaxY: number;
  onSliceChange: (y: number) => void;
  cutawayFront: boolean;
  onToggleCutaway: () => void;
  animateFlow: boolean;
  onToggleAnimate: () => void;
  duskMode: boolean;
  onToggleDusk: () => void;
  onFlushPulse: () => void;
  activeCamera: CameraPresetId;
  onSelectCamera: (id: CameraPresetId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  shiftLeft?: boolean;
  isIron?: boolean;
}

export function BottomDock({
  maxY,
  sliceMaxY,
  onSliceChange,
  cutawayFront,
  onToggleCutaway,
  animateFlow,
  onToggleAnimate,
  duskMode,
  onToggleDusk,
  onFlushPulse,
  activeCamera,
  onSelectCamera,
  collapsed,
  onToggleCollapse,
  shiftLeft = false,
  isIron = false,
}: BottomDockProps) {
  const cameraPresets: Array<{ id: CameraPresetId; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'sorter', label: 'Sorter' },
    { id: 'clock', label: 'Clock' },
    { id: 'spawn', label: isIron ? 'Pods' : 'Spawns' },
    { id: 'top', label: 'Top' },
  ];
  return (
    <div
      className={`fixed bottom-4 z-10 flex flex-col items-center transition-transform duration-200 ease-out pointer-events-none ${
        shiftLeft ? 'left-6 right-[400px] hidden lg:flex' : 'left-1/2 -translate-x-1/2 w-[min(940px,95vw)]'
      }`}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#121721]/95 border border-b-0 border-white/10 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        {collapsed ? 'Show Controls' : 'Hide Controls'}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-lg bg-[#121721]/95 border border-white/10 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
          {/* Layer Cutaway Slider */}
          <div className="flex items-center gap-3 min-w-[200px] flex-1">
            <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
              Layer
            </span>
            <input
              type="range"
              aria-label="Slice tower height"
              min={1}
              max={maxY}
              value={sliceMaxY}
              onChange={(e) => onSliceChange(Number(e.target.value))}
              className="cf-slider flex-1 min-w-[90px]"
            />
            <span className="text-xs font-mono tabular-nums text-slate-200 w-12 text-right shrink-0">
              Y {sliceMaxY}
            </span>
          </div>

          <div className="h-5 w-px bg-white/10 hidden md:block" aria-hidden="true" />

          {/* Camera Presets */}
          <div className="flex items-center gap-1 p-0.5 bg-[#0b0f16] rounded-md border border-white/8">
            {cameraPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCamera(preset.id)}
                className={`h-7 px-2.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCamera === preset.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-white/10 hidden md:block" aria-hidden="true" />

          {/* Action Toggles */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleCutaway}
              title="Slice open front wall to inspect interior"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cutawayFront
                  ? 'bg-amber-500/15 border-amber-500/55 text-amber-300'
                  : 'border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              Cutaway
            </button>

            <button
              type="button"
              onClick={onFlushPulse}
              title="Test periodic water flush & belfry chime"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-medium rounded-md border border-white/10 text-slate-300 hover:bg-white/5 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Droplets className="w-3.5 h-3.5" />
              Flush
            </button>

            <button
              type="button"
              onClick={onToggleAnimate}
              aria-label={animateFlow ? 'Pause item flow' : 'Play item flow'}
              title={animateFlow ? 'Pause item flow' : 'Play item flow'}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors shrink-0 cursor-pointer ${
                animateFlow
                  ? 'border-white/15 text-slate-200 bg-white/[0.06]'
                  : 'border-white/10 text-slate-400 hover:text-slate-100'
              }`}
            >
              {animateFlow ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleDusk}
              aria-label={duskMode ? 'Switch to daylight' : 'Switch to dusk lighting'}
              title={duskMode ? 'Switch to daylight' : 'Switch to dusk lighting'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-white/10 text-slate-300 hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
            >
              {duskMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
