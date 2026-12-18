'use client';

import Link from 'next/link';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { evaluateDrillObjectives } from '@/lib/simulation/drills';
import QuickFaultPopover from '@/components/controls/QuickFaultPopover';
import {
  CheckCircle2,
  Circle,
  Clock,
  Droplets,
  Flame,
  FlameKindling,
  GraduationCap,
  SlidersHorizontal,
  Thermometer,
  Timer,
  Wind,
  X,
} from 'lucide-react';

interface EngineOperationsBarProps {
  onOpenPanel: () => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function EngineOperationsBar({ onOpenPanel }: EngineOperationsBarProps) {
  const {
    currentScenario,
    systemState,
    vesselData,
    operatingMode,
    overrides,
    activeFaults,
    conditions,
    operations,
    fuelSystem,
    activeDrill,
    paused,
    simSpeed,
    hornSilenced,
    alarmHistory,
    eventLog,
    history,
    blackoutActive,
    protectionStatus,
    protectionReason,
    lubeOilLowDurationSec,
    overheatDurationSec,
    telegraphOrder,
    targetRpm,
    startBlowThrough,
    toggleJacketPreheat,
    dischargeScavengeCo2,
    startDrill,
    stopDrill,
    activeEducationCard,
    openEducationCard,
  } = useGlobalSystem();

  const blowRunning = operations.blowThroughRemainingSec > 0;
  const co2Running = operations.scavengeCo2RemainingSec > 0;
  const fireActive = activeFaults['scavenge-air-fire'];
  const htTemp = vesselData.cooling.htOutletTemp;
  const isEngineRunning = systemState.mainEngine.status === 'running';

  // Approximate ETA to reach 65°C under jacket pre-heat (smoothBlend rate 0.18/s)
  const preheatEtaSec =
    operations.jacketPreheatActive && htTemp < 64.5
      ? Math.max(1, Math.round(Math.log(Math.max(1, 65 - htTemp) / 1.5) / 0.18))
      : 0;

  // Evaluate drill objectives if activeDrill is shown
  const drillEval = activeDrill
    ? evaluateDrillObjectives(activeDrill.id, {
        currentScenario,
        systemState,
        vesselData,
        operatingMode,
        overrides,
        activeFaults,
        conditions,
        operations,
        fuelSystem,
        activeDrill,
        telegraphOrder,
        targetRpm,
        simSpeed,
        paused,
        hornSilenced,
        alarmHistory,
        eventLog,
        history,
        simElapsedSeconds: 0,
        lastUpdatedAt: 0,
        version: 1,
        blackoutActive,
        protectionStatus,
        protectionReason,
        lubeOilLowDurationSec,
        overheatDurationSec,
      })
    : null;

  return (
    <div className="space-y-2.5">
      {/* Active Timed Drill HUD */}
      {activeDrill && drillEval && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
            activeDrill.status === 'passed'
              ? 'bg-emerald-950/35 border-emerald-500/45'
              : activeDrill.status === 'failed'
                ? 'bg-rose-950/35 border-rose-500/45'
                : 'bg-[#0b172b] border-sky-500/40'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <Timer
                className={`w-4 h-4 ${
                  activeDrill.status === 'passed'
                    ? 'text-emerald-400'
                    : activeDrill.status === 'failed'
                      ? 'text-rose-400'
                      : 'text-sky-400'
                }`}
              />
              <span className="font-semibold text-slate-100">{activeDrill.title}</span>
            </div>

            <span
              className={`px-2 py-0.5 rounded font-mono font-bold tabular-nums border ${
                activeDrill.status === 'passed'
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : activeDrill.status === 'failed' || activeDrill.remainingSeconds <= 15
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-sky-500/15 border-sky-500/35 text-sky-300'
              }`}
            >
              {activeDrill.status === 'passed'
                ? `PASSED · ${activeDrill.score}/100`
                : activeDrill.status === 'failed'
                  ? 'TIME EXPIRED'
                  : formatClock(activeDrill.remainingSeconds)}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {drillEval.objectives.map(obj => (
                <span
                  key={obj.id}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] ${
                    obj.done
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-[#070d18] border-slate-800 text-slate-400'
                  }`}
                >
                  {obj.done ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-3 h-3 text-slate-600 shrink-0" />
                  )}
                  <span>{obj.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeDrill.status !== 'active' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    openEducationCard(
                      activeDrill.status === 'passed' ? 'drill-passed' : 'drill-failed',
                      'resolved',
                      activeDrill.status === 'passed'
                        ? `${activeDrill.title} — Passed (${activeDrill.score}/100)`
                        : `${activeDrill.title} — Time Expired`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-medium"
                >
                  <GraduationCap className="w-3 h-3" />
                  <span>Debrief</span>
                </button>
                <button
                  type="button"
                  onClick={() => startDrill(activeDrill.id)}
                  className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium"
                >
                  Retry
                </button>
              </>
            )}
            <button
              type="button"
              onClick={stopDrill}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
              title="Exit timed drill"
            >
              <X className="w-3 h-3" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      )}

      {/* Single-Row Real ECR Operations & Conditions Bar */}
      <div className="bg-[#0d1729] border border-slate-800 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mr-0.5">
            ECR Ops
          </span>

          {/* 1. Air Blow-Through (5s) */}
          <button
            type="button"
            onClick={startBlowThrough}
            disabled={isEngineRunning || blowRunning}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              blowRunning
                ? 'bg-slate-700/60 border-slate-400 text-slate-100'
                : operations.blowThroughCompleted
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20'
                  : isEngineRunning
                    ? 'bg-[#091120] border-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-[#091120] border-slate-700 text-slate-200 hover:border-slate-500'
            }`}
            title="Blow starting air through open indicator cocks before engine start (5s)"
          >
            {blowRunning ? (
              <Clock className="w-3.5 h-3.5 text-slate-200 animate-spin" />
            ) : (
              <Wind className="w-3.5 h-3.5 text-slate-300" />
            )}
            <span>
              {blowRunning
                ? `Blowing ${operations.blowThroughRemainingSec.toFixed(1)}s`
                : operations.blowThroughCompleted
                  ? 'Blow-Through OK'
                  : 'Air Blow-Through (5s)'}
            </span>
          </button>

          {/* 2. Jacket Water Pre-Heater (65°C) */}
          <button
            type="button"
            onClick={toggleJacketPreheat}
            disabled={isEngineRunning}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              operations.jacketPreheatActive
                ? 'bg-sky-500/15 border-sky-500/45 text-sky-200'
                : isEngineRunning
                  ? 'bg-[#091120] border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-[#091120] border-slate-700 text-slate-200 hover:border-slate-500'
            }`}
            title="Circulate warm jacket pre-heater toward 65°C (18 kW bus load)"
          >
            <Thermometer
              className={`w-3.5 h-3.5 ${
                operations.jacketPreheatActive ? 'text-amber-400' : 'text-sky-400'
              }`}
            />
            <span>
              {operations.jacketPreheatActive
                ? `Pre-Heat ON · ${htTemp.toFixed(0)}°C${preheatEtaSec > 0 ? ` (~${preheatEtaSec}s)` : ''}`
                : 'Jacket Pre-Heat (65°C)'}
            </span>
          </button>

          {/* 3. Scavenge Space CO2 Discharge (8s) */}
          <button
            type="button"
            onClick={dischargeScavengeCo2}
            disabled={co2Running}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              co2Running
                ? 'bg-slate-200/15 border-slate-300 text-slate-100'
                : fireActive
                  ? 'bg-rose-600/30 border-rose-400 text-rose-100 fault-pulse hover:bg-rose-600/40'
                  : 'bg-[#091120] border-rose-500/30 text-rose-300 hover:bg-rose-500/15'
            }`}
            title="Flood scavenge space with CO₂ for 8s (extinguishes scavenge fire when ME < 45 RPM)"
          >
            {fireActive && !co2Running ? (
              <Flame className="w-3.5 h-3.5 text-rose-300" />
            ) : (
              <FlameKindling className="w-3.5 h-3.5 text-rose-400" />
            )}
            <span>
              {co2Running
                ? `CO₂ Flood ${operations.scavengeCo2RemainingSec.toFixed(1)}s`
                : 'Scavenge CO₂ (8s)'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/auxiliary?view=fuel"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] transition-colors ${
              fuelSystem.serviceTankPct < 8
                ? 'bg-rose-500/15 border-rose-500/45 text-rose-200 fault-pulse'
                : fuelSystem.serviceTankPct < 20
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                  : 'bg-[#091120] border-amber-500/30 text-amber-300 hover:border-amber-400/60'
            }`}
            title="Open 3D Fuel Oil Transfer & HFO Purifier Plant"
          >
            <Droplets className="w-3.5 h-3.5 text-amber-400" />
            <span>Fuel &amp; Purifier · Svc {fuelSystem.serviceTankPct.toFixed(0)}%</span>
          </Link>

          <QuickFaultPopover />

          <button
            type="button"
            onClick={onOpenPanel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#091120] border border-slate-800 hover:border-slate-600 text-slate-300 font-mono text-[11px] transition-colors"
            title="Configure Sea Water Temp, Sea State, and Fuel Grade"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
            <span>
              SW {conditions.seaWaterTemp}°C &middot; {conditions.seaState.toUpperCase()} &middot;{' '}
              {conditions.fuelGrade}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPanel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-medium transition-colors"
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Timed Drills</span>
          </button>

          <button
            type="button"
            onClick={() => openEducationCard()}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              activeEducationCard?.phase === 'active'
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-200'
                : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300'
            }`}
            title="Open Chief Engineer Troubleshooting & Education Cards"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Debrief &amp; Learn</span>
            {activeEducationCard && (
              <span
                className={`w-1.5 h-1.5 rounded-full pulse-glow ${
                  activeEducationCard.phase === 'active' ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
