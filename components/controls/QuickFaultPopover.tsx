'use client';

import { useEffect, useRef, useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { FAULT_METADATA } from '@/lib/simulation/scenarios';
import { AlertOctagon, CheckCircle2, ChevronDown, X } from 'lucide-react';

export default function QuickFaultPopover() {
  const { activeFaults, injectFault, clearFault, clearAllFaults } = useGlobalSystem();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeCount = Object.values(activeFaults).filter(Boolean).length;
  const meFaults = FAULT_METADATA.filter(f => f.category === 'main-engine');
  const auxFaults = FAULT_METADATA.filter(f => f.category === 'auxiliary');

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
          activeCount > 0
            ? 'bg-rose-500/15 border-rose-500/45 text-rose-200 hover:bg-rose-500/25'
            : open
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              : 'bg-[#091120] border-amber-500/30 text-amber-300 hover:border-amber-400/60'
        }`}
        title="Simulate internal Main Engine faults and plant casualties"
      >
        <AlertOctagon className={`w-3.5 h-3.5 ${activeCount > 0 ? 'text-rose-400' : 'text-amber-400'}`} />
        <span>{activeCount > 0 ? `ME Faults (${activeCount})` : 'Simulate Faults'}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className="fixed sm:absolute bottom-auto left-4 right-4 sm:left-auto sm:right-0 sm:bottom-full sm:mb-2 w-auto sm:w-[460px] z-50 bg-[#0b1424] border border-slate-700/90 rounded-xl shadow-2xl overflow-hidden"
          role="dialog"
          aria-label="Simulate Main Engine and Plant Faults"
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 bg-[#091120] border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-slate-100">
                Fault &amp; Casualty Simulator
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFaults}
                  className="px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-100 rounded"
                aria-label="Close fault simulator"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 space-y-3 max-h-[62vh] overflow-y-auto text-xs">
            {/* Main Engine Internal Faults */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                Main Engine Internal Faults
              </div>
              <div className="space-y-1.5">
                {meFaults.map(fault => {
                  const active = activeFaults[fault.id];
                  const isCrit = fault.severity === 'critical';
                  return (
                    <div
                      key={fault.id}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2.5 ${
                        active
                          ? isCrit
                            ? 'bg-rose-500/15 border-rose-500/40'
                            : 'bg-amber-500/15 border-amber-500/40'
                          : 'bg-[#070d18] border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100">{fault.label}</div>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          {fault.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (active ? clearFault(fault.id) : injectFault(fault.id))}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium shrink-0 transition-colors ${
                          active
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : isCrit
                              ? 'bg-rose-600/80 hover:bg-rose-600 text-white'
                              : 'bg-amber-600/80 hover:bg-amber-600 text-white'
                        }`}
                      >
                        {active ? 'Clear' : 'Inject'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Auxiliary & Plant Faults */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                Auxiliary &amp; Cooling / Bus Casualties
              </div>
              <div className="space-y-1.5">
                {auxFaults.map(fault => {
                  const active = activeFaults[fault.id];
                  const isCrit = fault.severity === 'critical';
                  return (
                    <div
                      key={fault.id}
                      className={`p-2 rounded-lg border flex items-center justify-between gap-2.5 ${
                        active
                          ? isCrit
                            ? 'bg-rose-500/15 border-rose-500/40'
                            : 'bg-amber-500/15 border-amber-500/40'
                          : 'bg-[#070d18] border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100">{fault.label}</div>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          {fault.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (active ? clearFault(fault.id) : injectFault(fault.id))}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium shrink-0 transition-colors ${
                          active
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                        }`}
                      >
                        {active ? 'Clear' : 'Inject'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {activeCount === 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>All 11 fault channels nominal</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
