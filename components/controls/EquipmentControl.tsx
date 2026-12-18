'use client';

import { EquipmentState } from '@/types/equipment';
import { Loader2, Lock, RotateCcw } from 'lucide-react';

interface EquipmentControlProps {
  equipment: EquipmentState;
  onStart: () => void;
  onStop: () => void;
  onToggleAuto?: () => void;
  onToggleLocal?: () => void;
  onResetFault?: () => void;
  disabled?: boolean;
  showDetails?: boolean;
}

export default function EquipmentControl({
  equipment,
  onStart,
  onStop,
  onToggleAuto,
  onToggleLocal,
  onResetFault,
  disabled = false,
  showDetails = true,
}: EquipmentControlProps) {
  const isTransitioning = equipment.status === 'starting' || equipment.status === 'stopping';
  const isRunning = equipment.status === 'running';
  const isFaulted = equipment.status === 'fault';
  const isStopped = equipment.status === 'stopped' || equipment.status === 'standby' || isFaulted;

  const statusBadge =
    equipment.status === 'running'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
      : equipment.status === 'fault'
        ? 'bg-rose-500/15 text-rose-400 border-rose-500/25'
        : isTransitioning
          ? 'bg-amber-500/15 text-amber-400 border-amber-500/25'
          : equipment.status === 'standby'
            ? 'bg-sky-500/15 text-sky-400 border-sky-500/25'
            : 'bg-slate-800/80 text-slate-400 border-slate-700/60';

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-medium text-slate-100 truncate">{equipment.name}</h3>
          <div className="flex items-center gap-1.5 shrink-0">
            {equipment.localControl && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400">
                <Lock className="w-3 h-3" />
                <span>LOCAL</span>
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium uppercase tracking-wide ${statusBadge}`}
            >
              {isTransitioning && <Loader2 className="w-3 h-3 animate-spin" />}
              {equipment.status}
            </span>
          </div>
        </div>

        {/* Details */}
        {showDetails && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-4 text-xs bg-[#091120] border border-slate-800/80 rounded-lg p-2.5">
            {equipment.speed !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Speed</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {equipment.speed.toFixed(0)} RPM
                </span>
              </div>
            )}
            {equipment.pressure !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Press</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {equipment.pressure.toFixed(1)} bar
                </span>
              </div>
            )}
            {equipment.flow !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Flow</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {equipment.flow.toFixed(0)} {equipment.type === 'pump' ? 'm³/h' : 'L/m'}
                </span>
              </div>
            )}
            {equipment.load !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Load</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {equipment.load.toFixed(0)}%
                </span>
              </div>
            )}
            {equipment.powerDrawKW !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-400">Bus</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {isRunning ? equipment.powerDrawKW : 0} kW
                </span>
              </div>
            )}
            <div className="col-span-2 flex justify-between pt-1 border-t border-slate-800/70">
              <span className="text-slate-500">Run Hours</span>
              <span className="font-mono tabular-nums text-slate-300">
                {equipment.runningHours.toFixed(1)} h
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Controls & Mode Toggles */}
      <div className="space-y-2.5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onStart}
            disabled={disabled || isRunning || isTransitioning || isFaulted || equipment.localControl}
            className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              isRunning || isTransitioning || isFaulted || equipment.localControl
                ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-600/90 hover:bg-emerald-600 text-white'
            }`}
          >
            {equipment.status === 'starting'
              ? `Starting (${(equipment.transitionRemainingSec ?? 0).toFixed(1)}s)`
              : 'Start'}
          </button>
          <button
            type="button"
            onClick={onStop}
            disabled={disabled || isStopped || isTransitioning || equipment.localControl}
            className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              isStopped || isTransitioning || equipment.localControl
                ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                : 'bg-rose-600/90 hover:bg-rose-600 text-white'
            }`}
          >
            {equipment.status === 'stopping'
              ? `Stopping (${(equipment.transitionRemainingSec ?? 0).toFixed(1)}s)`
              : 'Stop'}
          </button>
          {isFaulted && onResetFault && (
            <button
              type="button"
              onClick={onResetFault}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-600/90 hover:bg-amber-600 text-white transition-colors inline-flex items-center gap-1"
              title="Reset equipment fault"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {(onToggleAuto || onToggleLocal) && (
          <div className="flex items-center gap-2 pt-1">
            {onToggleAuto && (
              <button
                type="button"
                onClick={onToggleAuto}
                className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                  equipment.autoMode
                    ? 'bg-sky-500/15 text-sky-400 border-sky-500/25 hover:bg-sky-500/25'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
                title="Toggle AUTO / MANUAL mode"
              >
                {equipment.autoMode ? 'AUTO' : 'MANUAL'}
              </button>
            )}
            {onToggleLocal && (
              <button
                type="button"
                onClick={onToggleLocal}
                className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                  equipment.localControl
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/25 hover:bg-amber-500/25'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
                title="Toggle REMOTE / LOCAL control"
              >
                {equipment.localControl ? 'LOCAL' : 'REMOTE'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
