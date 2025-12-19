'use client';

import { EquipmentState } from '@/types/equipment';
import { Power, Loader2, AlertCircle, Lock } from 'lucide-react';

interface EquipmentControlProps {
  equipment: EquipmentState;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
  showDetails?: boolean;
}

export default function EquipmentControl({
  equipment,
  onStart,
  onStop,
  disabled = false,
  showDetails = true,
}: EquipmentControlProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'bg-green-500';
      case 'stopped':
        return 'bg-gray-500';
      case 'starting':
      case 'stopping':
        return 'bg-yellow-500';
      case 'fault':
        return 'bg-red-500';
      case 'standby':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    return status.toUpperCase();
  };

  const isTransitioning = equipment.status === 'starting' || equipment.status === 'stopping';
  const isRunning = equipment.status === 'running';
  const isStopped = equipment.status === 'stopped' || equipment.status === 'standby';

  return (
    <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Power className="w-5 h-5 text-cyan-400" />
          <h3 className="font-semibold text-sm">{equipment.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          {equipment.localControl && (
            <div className="flex items-center gap-1 text-xs text-amber-400">
              <Lock className="w-3 h-3" />
              <span>LOCAL</span>
            </div>
          )}
          <div className={`px-2 py-0.5 rounded text-xs font-bold ${getStatusColor(equipment.status)} ${isTransitioning ? 'pulse-glow' : ''}`}>
            {isTransitioning && <Loader2 className="w-3 h-3 inline mr-1 animate-spin" />}
            {getStatusText(equipment.status)}
          </div>
        </div>
      </div>

      {/* Details */}
      {showDetails && (
        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
          {equipment.speed !== undefined && (
            <div>
              <span className="text-gray-400">Speed:</span>
              <span className="ml-1 font-semibold">{equipment.speed.toFixed(0)} RPM</span>
            </div>
          )}
          {equipment.pressure !== undefined && (
            <div>
              <span className="text-gray-400">Pressure:</span>
              <span className="ml-1 font-semibold">{equipment.pressure.toFixed(1)} bar</span>
            </div>
          )}
          {equipment.temperature !== undefined && (
            <div>
              <span className="text-gray-400">Temp:</span>
              <span className="ml-1 font-semibold">{equipment.temperature.toFixed(0)}°C</span>
            </div>
          )}
          {equipment.flow !== undefined && (
            <div>
              <span className="text-gray-400">Flow:</span>
              <span className="ml-1 font-semibold">{equipment.flow.toFixed(0)} {equipment.type === 'pump' ? 'm³/h' : 'L/min'}</span>
            </div>
          )}
          {equipment.load !== undefined && (
            <div>
              <span className="text-gray-400">Load:</span>
              <span className="ml-1 font-semibold">{equipment.load.toFixed(0)}%</span>
            </div>
          )}
          <div className="col-span-2">
            <span className="text-gray-400">Running Hours:</span>
            <span className="ml-1 font-mono text-xs">{equipment.runningHours.toFixed(1)} hrs</span>
          </div>
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex gap-2">
        <button
          onClick={onStart}
          disabled={disabled || isRunning || isTransitioning || equipment.localControl}
          className={`flex-1 px-3 py-2 rounded font-semibold text-sm transition-colors ${
            isRunning || isTransitioning || equipment.localControl
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          {isTransitioning ? 'STARTING...' : 'START'}
        </button>
        <button
          onClick={onStop}
          disabled={disabled || isStopped || isTransitioning || equipment.localControl}
          className={`flex-1 px-3 py-2 rounded font-semibold text-sm transition-colors ${
            isStopped || isTransitioning || equipment.localControl
              ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {isTransitioning ? 'STOPPING...' : 'STOP'}
        </button>
      </div>

      {/* Mode Indicators */}
      <div className="mt-2 flex gap-2 text-xs">
        <div className={`px-2 py-0.5 rounded ${equipment.autoMode ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-700 text-gray-400'}`}>
          {equipment.autoMode ? 'AUTO' : 'MANUAL'}
        </div>
        {equipment.status === 'fault' && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/20 text-red-400">
            <AlertCircle className="w-3 h-3" />
            <span>FAULT</span>
          </div>
        )}
      </div>
    </div>
  );
}
