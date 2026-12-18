'use client';

import { useEffect, useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import AuxiliaryPlant3D from '@/components/mimic/AuxiliaryPlant3D';
import FuelOilPlant3D from '@/components/mimic/FuelOilPlant3D';
import EngineRoomDrawer, { DrawerTab } from '@/components/layout/EngineRoomDrawer';
import {
  Zap,
  AlertTriangle,
  Sliders,
  Activity,
  AlertOctagon,
  Bell,
  BookOpen,
  Droplets,
} from 'lucide-react';

export default function AuxiliaryPage() {
  const { systemState, fuelSystem, blackoutActive } = useGlobalSystem();
  const { data } = useRealtimeData();

  const [plantView, setPlantView] = useState<'power' | 'fuel'>('power');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('controls');
  const [selectedCylinder, setSelectedCylinder] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'fuel') {
      queueMicrotask(() => setPlantView('fuel'));
    }
  }, []);

  const runningGenerators = data.auxiliary.generators.filter(g => g.running);
  const totalDemandKW = runningGenerators.reduce((sum, g) => sum + g.power, 0);
  const availableCapacityKW = runningGenerators.length * 750;
  const busUtilizationPct =
    availableCapacityKW > 0 ? Math.min(100, (totalDemandKW / availableCapacityKW) * 100) : 0;
  const busVoltage = runningGenerators.length > 0 ? runningGenerators[0].voltage : 0;
  const busFrequency = runningGenerators.length > 0 ? runningGenerators[0].frequency : 0;
  const unackedCount = data.alarms.filter(a => !a.acknowledged).length;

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
        {/* Single Slim Top Toolbar: Title + View Switcher + Bus Readout + Drawer Triggers */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-100">
              Auxiliary &amp; Fuel Plant
            </h1>

            {/* Clean 2-Tab Plant Switcher */}
            <div className="flex items-center gap-1 bg-[#0d1729] p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setPlantView('power')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  plantView === 'power'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>440V Power &amp; Aux</span>
              </button>
              <button
                type="button"
                onClick={() => setPlantView('fuel')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  plantView === 'fuel'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 text-amber-400" />
                <span>Fuel Oil &amp; Purifier 3D</span>
                <span className="font-mono text-[10px] text-amber-300">
                  {fuelSystem.serviceTankPct.toFixed(0)}%
                </span>
              </button>
            </div>

            {blackoutActive || runningGenerators.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Dead Bus / Blackout</span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-medium">
                Bus Live ({runningGenerators.length} Gen)
              </span>
            )}

            <div className="hidden xl:flex items-center gap-2 bg-[#0d1729] border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-mono tabular-nums">
              <span className="text-slate-200">{busVoltage.toFixed(0)}V</span>
              <span className="text-slate-600">&middot;</span>
              <span className="text-slate-200">{busFrequency.toFixed(1)}Hz</span>
              <span className="text-slate-600">&middot;</span>
              <span className="text-sky-400">
                {totalDemandKW}/{availableCapacityKW} kW ({busUtilizationPct.toFixed(0)}%)
              </span>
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
                  onClick={() => {
                    if (active) {
                      setDrawerOpen(false);
                    } else {
                      setDrawerTab(btn.id);
                      setDrawerOpen(true);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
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

        {/* 3D Interactive Plant Stage */}
        {plantView === 'fuel' ? <FuelOilPlant3D /> : <AuxiliaryPlant3D />}

        {/* Compact Generator Load & Breaker Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {systemState.generators.map((gen, idx) => {
            const tele = data.auxiliary.generators[idx];
            const closed = gen.status === 'running';
            const faulted = gen.status === 'fault';
            return (
              <div
                key={gen.id}
                className={`border rounded-xl p-3 space-y-2 text-xs transition-colors ${
                  faulted
                    ? 'bg-rose-950/35 border-rose-500/40'
                    : closed
                      ? 'bg-emerald-950/25 border-emerald-500/35'
                      : 'bg-[#0d1729] border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-100 flex items-center gap-1.5">
                    <Zap className={`w-3.5 h-3.5 ${closed ? 'text-emerald-400' : 'text-sky-400'}`} />
                    <span>{gen.name}</span>
                  </span>
                  <span
                    className={`font-mono font-medium ${
                      faulted
                        ? 'text-rose-400'
                        : closed
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {faulted ? 'ACB TRIPPED' : closed ? 'ACB CLOSED' : 'ACB OPEN'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400 font-mono tabular-nums">
                  <span>{tele?.running ? `${tele.power} kW (${tele.load.toFixed(1)}%)` : 'Offline'}</span>
                  <span>{gen.runningHours.toFixed(1)} h</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      (tele?.load || 0) > 90
                        ? 'bg-rose-400'
                        : closed
                          ? 'bg-emerald-400'
                          : 'bg-sky-400'
                    }`}
                    style={{ width: `${Math.min(100, tele?.running ? tele.load : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {/* Unified Slide-Over Side Drawer */}
      <EngineRoomDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        selectedCylinder={selectedCylinder}
        onSelectCylinder={setSelectedCylinder}
        defaultGroup="auxiliary"
      />
    </div>
  );
}
