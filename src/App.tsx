import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { ConfigurePanel } from './components/ConfigurePanel';
import { FilesView } from './components/FilesView';
import { SorterPanel } from './components/SorterPanel';
import { playBellChime, TowerViewport } from './components/TowerViewport';
import { downloadDatapackZip, generateDatapack } from './lib/datapackGenerator';
import { buildTowerBlueprint } from './lib/towerBlueprint';
import {
  type CameraPresetId,
  DEFAULT_TOWER_CONFIG,
  type FarmType,
  IRON_FARM_DEFAULT_DROPS,
  MATERIAL_PALETTES,
  MOB_FARM_DEFAULT_DROPS,
  type TowerConfig,
  type ViewTab,
} from './lib/towerTypes';

const STORAGE_KEY = 'clockwork_forge_config_v1';

function loadSavedConfig(): TowerConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TOWER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TowerConfig>;
    return {
      ...DEFAULT_TOWER_CONFIG,
      ...parsed,
      selectedDrops:
        Array.isArray(parsed.selectedDrops) && parsed.selectedDrops.length >= 4
          ? parsed.selectedDrops
          : DEFAULT_TOWER_CONFIG.selectedDrops,
    };
  } catch {
    return DEFAULT_TOWER_CONFIG;
  }
}

const NAV_TABS: Array<{ id: ViewTab; label: string }> = [
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'configure', label: 'Configure' },
  { id: 'sorter', label: 'Sorter' },
  { id: 'files', label: 'Files' },
];

export default function App() {
  const [config, setConfig] = useState<TowerConfig>(loadSavedConfig);
  const [activeTab, setActiveTab] = useState<ViewTab>('blueprint');
  const [cutawayFront, setCutawayFront] = useState(false);
  const [animateFlow, setAnimateFlow] = useState(true);
  const [duskMode, setDuskMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [flushPulseTick, setFlushPulseTick] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<{ id: CameraPresetId; nonce: number }>({
    id: 'overview',
    nonce: 0,
  });
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const blueprint = useMemo(() => buildTowerBlueprint(config), [config]);
  const datapack = useMemo(() => generateDatapack(config, blueprint), [config, blueprint]);

  const [sliceMaxY, setSliceMaxY] = useState<number>(blueprint.bounds.maxY);

  // Keep slice slider synced when tower height grows/shrinks if previously at top
  useEffect(() => {
    setSliceMaxY((prev) => (prev >= blueprint.bounds.maxY - 6 || prev > blueprint.bounds.maxY ? blueprint.bounds.maxY : prev));
  }, [blueprint.bounds.maxY]);

  // Persist user configuration locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Storage quota unavailable
    }
  }, [config]);

  // Keyboard shortcut 'H' to hide/show bottom control dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key.toLowerCase() === 'h' && activeTab !== 'files') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const updateConfig = useCallback((patch: Partial<TowerConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleFarmTypeChange = useCallback(
    (farmType: FarmType) => {
      setConfig((prev) => {
        if (prev.farmType === farmType) return prev;
        return {
          ...prev,
          farmType,
          selectedDrops: farmType === 'iron_farm' ? IRON_FARM_DEFAULT_DROPS : MOB_FARM_DEFAULT_DROPS,
          namespace:
            prev.namespace === 'clocktower_farm' && farmType === 'iron_farm'
              ? 'iron_clocktower'
              : prev.namespace === 'iron_clocktower' && farmType === 'mob_farm'
                ? 'clocktower_farm'
                : prev.namespace,
        };
      });
      showToast(
        farmType === 'iron_farm'
          ? 'Switched to Iron Golem Clock Tower Farm'
          : 'Switched to Mob Farming Clock Tower',
      );
    },
    [showToast],
  );

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_TOWER_CONFIG);
    setCutawayFront(false);
    setCameraPreset((c) => ({ id: 'overview', nonce: c.nonce + 1 }));
    showToast('Reset to default clock tower blueprint');
  }, [showToast]);

  const selectCamera = useCallback((id: CameraPresetId) => {
    setCameraPreset((prev) => ({ id, nonce: prev.nonce + 1 }));
  }, []);

  const handleFlushPulse = useCallback(() => {
    setFlushPulseTick((n) => n + 1);
    if (config.chimeEnabled) {
      playBellChime();
    }
    showToast(
      config.farmType === 'iron_farm'
        ? 'Triggered golem water sweep pulse'
        : 'Triggered water flush pulse across spawning tiers',
    );
  }, [config.chimeEnabled, config.farmType, showToast]);

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      await downloadDatapackZip(config, datapack);
      showToast(`Downloaded ${datapack.zipName}`);
    } catch {
      showToast('Could not generate datapack archive');
    } finally {
      setDownloading(false);
    }
  }, [config, datapack, showToast]);

  const handleFocusSorter = useCallback(() => {
    setCutawayFront(true);
    setSliceMaxY(Math.max(8, blueprint.heights.killFloorY + 2));
    selectCamera('sorter');
    setActiveTab('blueprint');
  }, [blueprint.heights.killFloorY, selectCamera]);

  const paletteName = MATERIAL_PALETTES[config.style].name;
  const sideOpen = activeTab === 'configure' || activeTab === 'sorter';
  const isIron = config.farmType === 'iron_farm';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f131a] text-slate-100 select-none">
      {/* Top Bar Contract: [Brand wordmark] — [4 nav links] — [1 primary action] */}
      <header className="fixed top-0 inset-x-0 z-30 h-[60px] px-6 flex items-center justify-between gap-8 bg-[#0f131a]/95 border-b border-white/8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('blueprint');
          }}
          className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          Clockwork Forge
        </a>

        <nav className="flex items-center gap-6" aria-label="Primary workspace views">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                  active ? 'text-slate-100' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-amber-500"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="h-9 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {downloading ? 'Packing...' : 'Download .zip'}
        </button>
      </header>

      {/* Primary Unobstructed 3D Viewport */}
      <main className="fixed inset-0 top-[60px] z-0">
        <TowerViewport
          blueprint={blueprint}
          sliceMaxY={sliceMaxY}
          cutawayFront={cutawayFront}
          duskMode={duskMode}
          animateFlow={animateFlow}
          flushPulseTick={flushPulseTick}
          cameraPreset={cameraPreset}
        />

        {/* Quiet Top-Left Unboxed Metadata Readout + Farm Type Switch */}
        {activeTab !== 'files' && (
          <div className="fixed top-[76px] left-6 z-10 flex flex-col gap-2 max-w-md pointer-events-none">
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-slate-100 drop-shadow-sm">
                {isIron ? 'Iron Golem Clock Tower' : 'Mob Farming Clock Tower'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300/90 font-mono tabular-nums mt-0.5">
                <span>{paletteName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {blueprint.bounds.width}×{blueprint.bounds.depth}×{blueprint.bounds.height}
                </span>
                <span aria-hidden="true">·</span>
                <span>{blueprint.stats.totalBlocks.toLocaleString()} blocks</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isIron
                    ? `~${blueprint.stats.estimatedRatesPerHour.toLocaleString()} iron/hr`
                    : `${blueprint.stats.sorterLanes} lanes`}
                </span>
              </div>
            </div>
            <div className="pointer-events-auto inline-flex items-center gap-1 p-0.5 w-fit rounded-md bg-[#121721]/92 border border-white/10">
              <button
                type="button"
                onClick={() => handleFarmTypeChange('mob_farm')}
                className={`h-7 px-3 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  !isIron ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Mob Farm
              </button>
              <button
                type="button"
                onClick={() => handleFarmTypeChange('iron_farm')}
                className={`h-7 px-3 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  isIron ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Iron Farm
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Collapsible Bottom Control Dock */}
      {activeTab !== 'files' && (
        <BottomDock
          maxY={blueprint.bounds.maxY}
          sliceMaxY={sliceMaxY}
          onSliceChange={setSliceMaxY}
          cutawayFront={cutawayFront}
          onToggleCutaway={() => setCutawayFront((v) => !v)}
          animateFlow={animateFlow}
          onToggleAnimate={() => setAnimateFlow((v) => !v)}
          duskMode={duskMode}
          onToggleDusk={() => setDuskMode((v) => !v)}
          onFlushPulse={handleFlushPulse}
          activeCamera={cameraPreset.id}
          onSelectCamera={selectCamera}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          shiftLeft={sideOpen}
          isIron={isIron}
        />
      )}

      {/* Docked Side Drawers (only rendered when selected) */}
      {activeTab === 'configure' && (
        <ConfigurePanel
          config={config}
          blueprint={blueprint}
          onChange={updateConfig}
          onFarmTypeChange={handleFarmTypeChange}
          onReset={resetConfig}
        />
      )}

      {activeTab === 'sorter' && (
        <SorterPanel
          config={config}
          blueprint={blueprint}
          onChange={updateConfig}
          onFocusSorter={handleFocusSorter}
        />
      )}

      {activeTab === 'files' && (
        <FilesView datapack={datapack} onDownload={handleDownload} downloading={downloading} />
      )}

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-md bg-[#161c28] border border-white/12 text-xs text-slate-100 shadow-lg pointer-events-none whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
