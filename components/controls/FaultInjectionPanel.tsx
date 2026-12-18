'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { FAULT_METADATA } from '@/lib/simulation/scenarios';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';

export default function FaultInjectionPanel() {
  const { activeFaults, injectFault, clearFault, clearAllFaults } = useGlobalSystem();

  const anyActive = Object.values(activeFaults).some(Boolean);
  const meFaults = FAULT_METADATA.filter(f => f.category === 'main-engine');
  const auxFaults = FAULT_METADATA.filter(f => f.category === 'auxiliary');

  const renderGroup = (title: string, items: typeof FAULT_METADATA) => (
    <div className="space-y-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </div>
      {items.map(fault => {
        const isActive = activeFaults[fault.id];
        const isCrit = fault.severity === 'critical';

        return (
          <div
            key={fault.id}
            className={`p-2.5 rounded-lg border transition-colors ${
              isActive
                ? isCrit
                  ? 'bg-rose-500/10 border-rose-500/35'
                  : 'bg-amber-500/10 border-amber-500/35'
                : 'bg-[#091120] border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className={`text-xs font-medium ${
                  isActive
                    ? isCrit
                      ? 'text-rose-300'
                      : 'text-amber-300'
                    : 'text-slate-200'
                }`}
              >
                {fault.label}
              </span>
              <button
                type="button"
                onClick={() => (isActive ? clearFault(fault.id) : injectFault(fault.id))}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors shrink-0 ${
                  isActive
                    ? 'bg-emerald-600/90 hover:bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                {isActive ? 'Clear' : 'Inject'}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{fault.description}</p>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="border-t border-slate-800 pt-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Fault Injection
          </span>
        </div>
        {anyActive && (
          <button
            type="button"
            onClick={clearAllFaults}
            className="text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/25 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {renderGroup('Main Engine Internal Faults', meFaults)}
      {renderGroup('Auxiliary & Cooling / Bus Faults', auxFaults)}

      {!anyActive && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>All machinery nominal</span>
        </div>
      )}
    </div>
  );
}
