'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { DRILL_CATALOG } from '@/lib/simulation/drills';
import { FuelGrade, SeaState } from '@/types/simulation';
import { Compass, Flame, Timer, Waves } from 'lucide-react';

const SEA_TEMPS = [10, 22, 32, 36];
const SEA_STATES: { id: SeaState; label: string }[] = [
  { id: 'calm', label: 'Calm' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'heavy', label: 'Heavy Swell' },
];
const FUEL_GRADES: { id: FuelGrade; label: string; sulfur: string }[] = [
  { id: 'MGO', label: 'MGO', sulfur: '0.1% S' },
  { id: 'VLSFO', label: 'VLSFO', sulfur: '0.5% S' },
  { id: 'HFO', label: 'HFO', sulfur: '3.5% S' },
];

export default function ConditionsAndDrillsPanel() {
  const { conditions, activeDrill, setConditions, startDrill, stopDrill } = useGlobalSystem();

  return (
    <div className="space-y-5">
      {/* 1. Timed STCW Drills */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Timed STCW Drills
            </span>
          </div>
          {activeDrill && (
            <button
              type="button"
              onClick={stopDrill}
              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              Exit Active Drill
            </button>
          )}
        </div>

        <div className="space-y-2">
          {DRILL_CATALOG.map(drill => {
            const isThisActive = activeDrill?.id === drill.id;
            return (
              <div
                key={drill.id}
                className={`p-2.5 rounded-lg border transition-colors ${
                  isThisActive
                    ? 'bg-sky-500/10 border-sky-500/40'
                    : 'bg-[#091120] border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-medium text-slate-100">{drill.title}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] text-slate-400">
                      {isThisActive && activeDrill
                        ? `${Math.ceil(activeDrill.remainingSeconds)}s`
                        : `${drill.durationSeconds}s`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isThisActive && activeDrill?.status === 'active'
                          ? stopDrill()
                          : startDrill(drill.id)
                      }
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                        isThisActive && activeDrill?.status === 'active'
                          ? 'bg-rose-600/80 hover:bg-rose-600 text-white'
                          : 'bg-sky-600 hover:bg-sky-500 text-white'
                      }`}
                    >
                      {isThisActive && activeDrill?.status === 'active' ? 'Abort' : 'Start'}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{drill.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Sea & Fuel Conditions */}
      <div className="border-t border-slate-800 pt-4 space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sea &amp; Fuel Conditions
          </span>
        </div>

        {/* Sea Water Temp */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300">Sea Water Temperature</span>
            <span className="font-mono text-sky-400 tabular-nums">{conditions.seaWaterTemp}°C</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SEA_TEMPS.map(temp => (
              <button
                key={temp}
                type="button"
                onClick={() => setConditions({ seaWaterTemp: temp })}
                className={`py-1.5 rounded-md border font-mono text-xs transition-colors ${
                  conditions.seaWaterTemp === temp
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : 'bg-[#091120] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {temp}°C
              </button>
            ))}
          </div>
        </div>

        {/* Sea State */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Waves className="w-3.5 h-3.5 text-sky-400" />
            <span>Sea State (Hull Load &amp; Swell)</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {SEA_STATES.map(ss => (
              <button
                key={ss.id}
                type="button"
                onClick={() => setConditions({ seaState: ss.id })}
                className={`py-1.5 px-2 rounded-md border text-xs font-medium transition-colors ${
                  conditions.seaState === ss.id
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : 'bg-[#091120] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {ss.label}
              </button>
            ))}
          </div>
        </div>

        {/* Fuel Grade */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Bunker Fuel Grade</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {FUEL_GRADES.map(fg => (
              <button
                key={fg.id}
                type="button"
                onClick={() => setConditions({ fuelGrade: fg.id })}
                className={`py-1.5 px-2 rounded-md border text-xs transition-colors ${
                  conditions.fuelGrade === fg.id
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                    : 'bg-[#091120] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="font-semibold">{fg.label}</div>
                <div className="text-[10px] font-mono opacity-80">{fg.sulfur}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
