'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { TELEGRAPH_RPM_MAP } from '@/lib/simulation/scenarios';
import { TelegraphOrder } from '@/types/simulation';
import { AlertTriangle, Compass } from 'lucide-react';

const ORDERS: { order: TelegraphOrder; label: string }[] = [
  { order: 'STOP', label: 'Stop' },
  { order: 'DEAD_SLOW', label: 'Dead Slow' },
  { order: 'SLOW', label: 'Slow' },
  { order: 'HALF', label: 'Half' },
  { order: 'FULL', label: 'Full Ahead' },
];

export default function EngineOrderTelegraph() {
  const {
    telegraphOrder,
    targetRpm,
    vesselData,
    systemState,
    protectionStatus,
    protectionReason,
    setTelegraph,
  } = useGlobalSystem();

  const actualRpm = vesselData.mainEngine.rpm;
  const isEngineRunning = systemState.mainEngine.status === 'running';

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Compass className="w-4 h-4 text-sky-400" />
          <div>
            <h3 className="text-sm font-medium text-slate-100">Engine Order Telegraph</h3>
            <p className="text-xs text-slate-400">
              {isEngineRunning
                ? 'Command target propulsion RPM'
                : 'Start Main Engine to execute ahead orders'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="bg-[#091120] border border-slate-800 rounded-lg px-3 py-1.5">
            <span className="text-slate-400 mr-1.5">Ordered</span>
            <span className="font-mono font-medium text-sky-400 tabular-nums">
              {targetRpm.toFixed(0)} RPM
            </span>
          </div>
          <div className="bg-[#091120] border border-slate-800 rounded-lg px-3 py-1.5">
            <span className="text-slate-400 mr-1.5">Actual</span>
            <span className="font-mono font-medium text-emerald-400 tabular-nums">
              {actualRpm.toFixed(1)} RPM
            </span>
          </div>
        </div>
      </div>

      {protectionStatus !== 'normal' && (
        <div
          className={`px-3 py-2 rounded-lg border flex items-center gap-2 text-xs ${
            protectionStatus === 'shutdown'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong className="font-medium mr-1">
              {protectionStatus === 'shutdown' ? 'Auto-Shutdown:' : 'Auto-Slowdown (Max 45 RPM):'}
            </strong>
            {protectionReason}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 bg-[#091120] p-1 rounded-lg border border-slate-800">
        {ORDERS.map(({ order, label }) => {
          const isActive = telegraphOrder === order;
          return (
            <button
              key={order}
              type="button"
              onClick={() => setTelegraph(order)}
              className={`px-3 py-2 rounded-md text-xs font-medium transition-colors border ${
                isActive
                  ? order === 'STOP'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                  : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <div>{label}</div>
              <div className="text-[11px] font-mono tabular-nums opacity-75">
                {TELEGRAPH_RPM_MAP[order]} RPM
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <div className="flex justify-between text-xs text-slate-400 mb-1.5">
          <span>Fine RPM Setpoint</span>
          <span className="font-mono text-slate-200 tabular-nums">{targetRpm.toFixed(0)} / 127 RPM</span>
        </div>
        <input
          type="range"
          min={0}
          max={127}
          step={1}
          value={targetRpm}
          onChange={e => {
            const rpm = Number(e.target.value);
            const matchedOrder: TelegraphOrder =
              rpm === 0
                ? 'STOP'
                : rpm <= 40
                  ? 'DEAD_SLOW'
                  : rpm <= 65
                    ? 'SLOW'
                    : rpm <= 80
                      ? 'HALF'
                      : 'FULL';
            setTelegraph(matchedOrder, rpm);
          }}
          className="w-full accent-sky-400"
        />
      </div>
    </div>
  );
}
