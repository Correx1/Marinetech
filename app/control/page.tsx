'use client';

import { useCallback, useRef, useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import MainEngine3D from '@/components/mimic/MainEngine3D';
import EngineOperationsBar from '@/components/controls/EngineOperationsBar';
import EngineOrderTelegraph from '@/components/controls/EngineOrderTelegraph';
import EngineRoomDrawer, { DrawerTab } from '@/components/layout/EngineRoomDrawer';
import SafetyInterlockPanel from '@/components/controls/SafetyInterlockPanel';
import SafetyDisclaimer from '@/components/SafetyDisclaimer';
import {
  Sliders,
  Activity,
  AlertOctagon,
  Bell,
  BookOpen,
  Lock,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';

const INTERLOCK_SHORT_LABELS: Record<string, string> = {
  'me-lube-oil': 'LO',
  'me-cooling': 'COOL',
  'me-starting-air': 'AIR',
  'me-turning-gear': 'TG',
  'me-fuel': 'FUEL',
};

export default function ControlPanel() {
  const { systemState, vesselData, interlocks, startEquipment, stopEquipment } = useGlobalSystem();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('controls');
  const [selectedCylinder, setSelectedCylinder] = useState(0);
  const [locksOpen, setLocksOpen] = useState(false);
  const lockBarRef = useRef<HTMLDivElement | null>(null);

  const openDrawer = useCallback((tab: DrawerTab) => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  }, []);

  const handleSelectCylinder = useCallback((index: number) => {
    setSelectedCylinder(index);
    setDrawerTab('telemetry');
    setDrawerOpen(true);
  }, []);

  const handleMimicEquipmentClick = useCallback(
    async (equipmentId: string) => {
      const lookup: Record<string, string> = {
        'main-engine': systemState.mainEngine.status,
        'lube-oil-pump': systemState.lubeOilPump.status,
        'lube-oil-standby-pump': systemState.lubeOilStandbyPump.status,
        'ht-cooling-pump': systemState.htCoolingPump.status,
        'lt-cooling-pump': systemState.ltCoolingPump.status,
        'fuel-oil-pump': systemState.fuelOilPump.status,
        'starting-air-compressor': systemState.startingAirCompressor.status,
        'turning-gear': systemState.turningGear.status,
      };
      const status = lookup[equipmentId] || 'stopped';
      if (status === 'running' || status === 'starting') {
        await stopEquipment(equipmentId);
      } else {
        const result = await startEquipment(equipmentId);
        if (equipmentId === 'main-engine' && !result.success) {
          setLocksOpen(true);
        }
      }
    },
    [systemState, startEquipment, stopEquipment]
  );

  const hasElectricalPower = systemState.generators.some(g => g.status === 'running');
  const meLocalLocked = systemState.mainEngine.localControl;
  const activeInterlockCount = interlocks.filter(i => i.active).length;
  const blockingCount =
    (!hasElectricalPower ? 1 : 0) + (meLocalLocked ? 1 : 0) + activeInterlockCount;

  const unackedCount = vesselData.alarms.filter(a => !a.acknowledged).length;

  const drawerButtons: { id: DrawerTab; label: string; icon: typeof Sliders; badge?: number }[] = [
    { id: 'controls', label: 'Controls', icon: Sliders },
    { id: 'telemetry', label: 'Telemetry', icon: Activity },
    { id: 'faults', label: 'Faults', icon: AlertOctagon },
    { id: 'alarms', label: 'Alarms', icon: Bell, badge: unackedCount },
    { id: 'copilot', label: 'Copilot', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-3">
        {/* Single Sleek Top Toolbar: Title + Clickable Safety Lock Indicator Bar + Drawer Triggers */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              Main Engine &middot; 6S50ME-C
            </h1>

            {/* Clickable Safety Lock Indicator Bar + Inspector Popover */}
            <div ref={lockBarRef} className="relative">
              <div
                className="flex flex-wrap items-center gap-1 bg-[#0d1729] border border-slate-800 rounded-lg px-1.5 py-1"
                aria-label="Pre-start safety interlocks"
              >
                <button
                  type="button"
                  onClick={() => setLocksOpen(prev => !prev)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
                    blockingCount > 0
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                      : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                  }`}
                  title="Click to inspect & clear all Main Engine safety locks"
                >
                  {blockingCount > 0 ? (
                    <Lock className="w-3 h-3 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  )}
                  <span>
                    {blockingCount > 0 ? `${blockingCount} Safety Lock` : 'ME Ready'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${locksOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {!hasElectricalPower && (
                  <button
                    type="button"
                    onClick={() => setLocksOpen(prev => !prev)}
                    title="440V Switchboard Dead — Start Generator 1 first"
                    className="flex items-center gap-1 px-2 py-0.5 rounded border bg-rose-500/10 border-rose-500/35 text-rose-300 text-[11px] font-mono font-medium hover:bg-rose-500/20 transition-colors"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 pulse-glow" />
                    <span>PWR</span>
                  </button>
                )}

                {meLocalLocked && (
                  <button
                    type="button"
                    onClick={() => setLocksOpen(prev => !prev)}
                    title="Main Engine is locked in LOCAL control — switch to REMOTE"
                    className="flex items-center gap-1 px-2 py-0.5 rounded border bg-amber-500/15 border-amber-500/40 text-amber-300 text-[11px] font-mono font-medium hover:bg-amber-500/25 transition-colors"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>LOCAL</span>
                  </button>
                )}

                {interlocks.map(interlock => {
                  const shortCode = INTERLOCK_SHORT_LABELS[interlock.id] ?? interlock.id;
                  const blocked = interlock.active;
                  return (
                    <button
                      key={interlock.id}
                      type="button"
                      onClick={() => setLocksOpen(prev => !prev)}
                      title={`${interlock.condition} — ${interlock.reason}`}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-mono font-medium transition-colors ${
                        blocked
                          ? 'bg-rose-500/10 border-rose-500/35 text-rose-300 hover:bg-rose-500/20'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          blocked ? 'bg-rose-400' : 'bg-emerald-400'
                        }`}
                      />
                      <span>{shortCode}</span>
                    </button>
                  );
                })}
              </div>

              <SafetyInterlockPanel
                open={locksOpen}
                onClose={() => setLocksOpen(false)}
                anchorRef={lockBarRef}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-[#0d1729] p-1 rounded-xl border border-slate-800">
            {drawerButtons.map(btn => {
              const Icon = btn.icon;
              const active = drawerOpen && drawerTab === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => (active ? setDrawerOpen(false) : openDrawer(btn.id))}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-sky-400" />
                  <span>{btn.label}</span>
                  {btn.badge !== undefined && btn.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-400 font-mono text-[10px]">
                      {btn.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Main Engine Centerpiece */}
        <MainEngine3D
          onEquipmentClick={id => void handleMimicEquipmentClick(id)}
          onSelectCylinder={handleSelectCylinder}
          selectedCylinder={selectedCylinder}
        />

        {/* Real ECR Timed Operations, Conditions & Drill HUD */}
        <EngineOperationsBar onOpenPanel={() => openDrawer('faults')} />

        {/* Compact Engine Order Telegraph */}
        <EngineOrderTelegraph />

        <SafetyDisclaimer />
      </div>

      {/* Unified Slide-Over Side Drawer */}
      <EngineRoomDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        selectedCylinder={selectedCylinder}
        onSelectCylinder={setSelectedCylinder}
        defaultGroup="main"
      />
    </div>
  );
}
