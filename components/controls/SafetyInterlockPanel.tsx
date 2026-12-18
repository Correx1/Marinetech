'use client';

import { useEffect, useRef } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { CheckCircle2, Lock, Unlock, X } from 'lucide-react';

interface SafetyInterlockPanelProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLDivElement | null>;
}

export default function SafetyInterlockPanel({
  open,
  onClose,
  anchorRef,
}: SafetyInterlockPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const {
    systemState,
    interlocks,
    startEquipment,
    stopEquipment,
    toggleLocalControl,
    resetEquipmentFault,
  } = useGlobalSystem();

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) {
        return;
      }
      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  const hasElectricalPower = systemState.generators.some(g => g.status === 'running');
  const meLocalLocked = systemState.mainEngine.localControl;
  const lubePress = Math.max(
    systemState.lubeOilPump.pressure || 0,
    systemState.lubeOilStandbyPump.pressure || 0
  );
  const lubeEtaSec =
    systemState.lubeOilStandbyPump.status === 'running'
      ? Math.max(1, Math.ceil((2.5 - lubePress) / 0.2))
      : Math.max(1, Math.ceil((2.5 - lubePress) / 0.09));
  const fuelPress = systemState.fuelOilPump.pressure || 0;
  const fuelEtaSec = Math.max(1, Math.ceil((4.0 - fuelPress) / 0.26));

  const lockMap = Object.fromEntries(interlocks.map(i => [i.id, i]));
  const lubeLock = lockMap['me-lube-oil'];
  const coolingLock = lockMap['me-cooling'];
  const airLock = lockMap['me-starting-air'];
  const tgLock = lockMap['me-turning-gear'];
  const fuelLock = lockMap['me-fuel'];

  const totalBlocking =
    (!hasElectricalPower ? 1 : 0) +
    (meLocalLocked ? 1 : 0) +
    interlocks.filter(i => i.active).length;

  return (
    <div
      ref={panelRef}
      className="absolute left-0 top-full mt-2 w-[500px] max-w-[calc(100vw-1.5rem)] z-50 bg-[#0b1424] border border-slate-700/90 rounded-xl shadow-2xl overflow-hidden"
      role="dialog"
      aria-label="Main Engine Safety Lock Inspector"
    >
      {/* Header */}
      <div className="px-4 py-2.5 bg-[#091120] border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {totalBlocking > 0 ? (
            <Lock className="w-4 h-4 text-rose-400" />
          ) : (
            <Unlock className="w-4 h-4 text-emerald-400" />
          )}
          <span className="text-xs font-semibold text-slate-100">
            Main Engine Safety Lock Inspector
          </span>
          <span
            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
              totalBlocking > 0
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
            }`}
          >
            {totalBlocking > 0 ? `${totalBlocking} LOCKED` : 'ALL CLEAR'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors"
          aria-label="Close safety lock inspector"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Lock Rows */}
      <div className="p-3 space-y-2 max-h-[70vh] overflow-y-auto text-xs">
        {/* 1. 440V Electrical Bus Power */}
        <div
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
            !hasElectricalPower
              ? 'bg-rose-950/30 border-rose-500/35'
              : 'bg-[#091120] border-slate-800/80'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {!hasElectricalPower ? (
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-slate-100">440V Switchboard Power</div>
              <div className="text-[11px] text-slate-400">
                {hasElectricalPower
                  ? `${systemState.generators.filter(g => g.status === 'running').length} Generator(s) online`
                  : 'Dead bus — start a generator to power auxiliaries'}
              </div>
            </div>
          </div>
          {!hasElectricalPower && (
            <button
              type="button"
              onClick={() => void startEquipment('generator-1')}
              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
            >
              Start Gen 1
            </button>
          )}
        </div>

        {/* 2. Main Engine Remote Control Lock */}
        {meLocalLocked && (
          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border bg-rose-950/30 border-rose-500/35">
            <div className="flex items-start gap-2 min-w-0">
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-medium text-slate-100">Main Engine Control Mode</div>
                <div className="text-[11px] text-amber-300">
                  Locked in LOCAL control — switch to REMOTE for ECR start
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleLocalControl('main-engine')}
              className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
            >
              Switch REMOTE
            </button>
          </div>
        )}

        {/* 3. Lube Oil Interlock */}
        {lubeLock && (
          <div
            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
              lubeLock.active
                ? 'bg-rose-950/30 border-rose-500/35'
                : 'bg-[#091120] border-slate-800/80'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {lubeLock.active ? (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-100">{lubeLock.condition}</div>
                <div className="text-[11px] font-mono text-slate-400">{lubeLock.reason}</div>
              </div>
            </div>
            {lubeLock.active && (
              <div className="shrink-0">
                {systemState.lubeOilPump.status === 'fault' ? (
                  <button
                    type="button"
                    onClick={() => resetEquipmentFault('lube-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Reset Fault
                  </button>
                ) : systemState.lubeOilPump.localControl ? (
                  <button
                    type="button"
                    onClick={() => toggleLocalControl('lube-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Switch REMOTE
                  </button>
                ) : systemState.lubeOilPump.status === 'running' ||
                  systemState.lubeOilPump.status === 'starting' ||
                  systemState.lubeOilStandbyPump.status === 'running' ? (
                  <span className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px]">
                    Pressurizing (~{lubeEtaSec}s)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startEquipment('lube-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Start LO Pump
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. HT & LT Cooling Interlock */}
        {coolingLock && (
          <div
            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
              coolingLock.active
                ? 'bg-rose-950/30 border-rose-500/35'
                : 'bg-[#091120] border-slate-800/80'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {coolingLock.active ? (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-100">{coolingLock.condition}</div>
                <div className="text-[11px] font-mono text-slate-400">{coolingLock.reason}</div>
              </div>
            </div>
            {coolingLock.active && (
              <div className="flex items-center gap-1.5 shrink-0">
                {systemState.htCoolingPump.status !== 'running' &&
                  systemState.htCoolingPump.status !== 'starting' && (
                    <button
                      type="button"
                      onClick={() =>
                        systemState.htCoolingPump.status === 'fault'
                          ? resetEquipmentFault('ht-cooling-pump')
                          : systemState.htCoolingPump.localControl
                            ? toggleLocalControl('ht-cooling-pump')
                            : void startEquipment('ht-cooling-pump')
                      }
                      className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium whitespace-nowrap"
                    >
                      {systemState.htCoolingPump.status === 'fault'
                        ? 'Reset HT'
                        : systemState.htCoolingPump.localControl
                          ? 'HT REMOTE'
                          : 'Start HT'}
                    </button>
                  )}
                {systemState.ltCoolingPump.status !== 'running' &&
                  systemState.ltCoolingPump.status !== 'starting' && (
                    <button
                      type="button"
                      onClick={() =>
                        systemState.ltCoolingPump.status === 'fault'
                          ? resetEquipmentFault('lt-cooling-pump')
                          : systemState.ltCoolingPump.localControl
                            ? toggleLocalControl('lt-cooling-pump')
                            : void startEquipment('lt-cooling-pump')
                      }
                      className="px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium whitespace-nowrap"
                    >
                      {systemState.ltCoolingPump.status === 'fault'
                        ? 'Reset LT'
                        : systemState.ltCoolingPump.localControl
                          ? 'LT REMOTE'
                          : 'Start LT'}
                    </button>
                  )}
              </div>
            )}
          </div>
        )}

        {/* 5. Starting Air Interlock */}
        {airLock && (
          <div
            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
              airLock.active
                ? 'bg-rose-950/30 border-rose-500/35'
                : 'bg-[#091120] border-slate-800/80'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {airLock.active ? (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-100">{airLock.condition}</div>
                <div className="text-[11px] font-mono text-slate-400">{airLock.reason}</div>
              </div>
            </div>
            {airLock.active && (
              <div className="shrink-0">
                {systemState.startingAirCompressor.status === 'running' ||
                systemState.startingAirCompressor.status === 'starting' ? (
                  <span className="px-2 py-1 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[10px]">
                    Charging...
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startEquipment('starting-air-compressor')}
                    className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Start Air Comp
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. Turning Gear Interlock */}
        {tgLock && (
          <div
            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
              tgLock.active
                ? 'bg-rose-950/30 border-rose-500/35'
                : 'bg-[#091120] border-slate-800/80'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {tgLock.active ? (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-100">{tgLock.condition}</div>
                <div className="text-[11px] font-mono text-slate-400">{tgLock.reason}</div>
              </div>
            </div>
            {tgLock.active && (
              <button
                type="button"
                onClick={() => void stopEquipment('turning-gear')}
                className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
              >
                Disengage TG
              </button>
            )}
          </div>
        )}

        {/* 7. Fuel Oil Interlock */}
        {fuelLock && (
          <div
            className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
              fuelLock.active
                ? 'bg-rose-950/30 border-rose-500/35'
                : 'bg-[#091120] border-slate-800/80'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {fuelLock.active ? (
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-100">{fuelLock.condition}</div>
                <div className="text-[11px] font-mono text-slate-400">{fuelLock.reason}</div>
              </div>
            </div>
            {fuelLock.active && (
              <div className="shrink-0">
                {systemState.fuelOilPump.status === 'fault' ? (
                  <button
                    type="button"
                    onClick={() => resetEquipmentFault('fuel-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Reset Fault
                  </button>
                ) : systemState.fuelOilPump.localControl ? (
                  <button
                    type="button"
                    onClick={() => toggleLocalControl('fuel-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Switch REMOTE
                  </button>
                ) : systemState.fuelOilPump.status === 'running' ||
                  systemState.fuelOilPump.status === 'starting' ? (
                  <span className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px]">
                    Pressurizing (~{fuelEtaSec}s)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void startEquipment('fuel-oil-pump')}
                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium whitespace-nowrap"
                  >
                    Start Fuel Pump
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
