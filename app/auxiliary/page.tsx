'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { Zap, Droplets, AlertTriangle } from 'lucide-react';
import EquipmentControl from '@/components/controls/EquipmentControl';

export default function AuxiliaryPage() {
  const {
    systemState,
    blackoutActive,
    startEquipment,
    stopEquipment,
    toggleAutoMode,
    toggleLocalControl,
    resetEquipmentFault,
  } = useGlobalSystem();
  const { data } = useRealtimeData();

  const runningGenerators = data.auxiliary.generators.filter(g => g.running);
  const totalDemandKW = runningGenerators.reduce((sum, g) => sum + g.power, 0);
  const availableCapacityKW = runningGenerators.length * 750;
  const busUtilizationPct =
    availableCapacityKW > 0 ? Math.min(100, (totalDemandKW / availableCapacityKW) * 100) : 0;
  const busVoltage = runningGenerators.length > 0 ? runningGenerators[0].voltage : 0;
  const busFrequency = runningGenerators.length > 0 ? runningGenerators[0].frequency : 0;

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            Auxiliary &amp; 440V Switchboard
          </h1>
          {blackoutActive || runningGenerators.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Dead Bus / Blackout</span>
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium">
              Bus Energized ({runningGenerators.length} Gen Online)
            </span>
          )}
        </div>

        {/* 440V Main Switchboard Bus */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Main Switchboard Busbar
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Bus Voltage</div>
              <div className="text-2xl font-semibold font-mono text-slate-50 tabular-nums mt-1">
                {busVoltage.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">V</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Frequency</div>
              <div className="text-2xl font-semibold font-mono text-slate-50 tabular-nums mt-1">
                {busFrequency.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">Hz</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Total Demand</div>
              <div className="text-2xl font-semibold font-mono text-slate-50 tabular-nums mt-1">
                {totalDemandKW}{' '}
                <span className="text-xs font-normal text-slate-400">kW</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Available Capacity</div>
              <div className="text-2xl font-semibold font-mono text-emerald-400 tabular-nums mt-1">
                {availableCapacityKW}{' '}
                <span className="text-xs font-normal text-slate-400">kW</span>
              </div>
            </div>
          </div>

          <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5 space-y-3">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Bus Utilization</span>
              <span className="font-mono text-slate-200 tabular-nums">
                {busUtilizationPct.toFixed(1)}% ({totalDemandKW} / {availableCapacityKW} kW)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  busUtilizationPct > 90
                    ? 'bg-rose-400'
                    : busUtilizationPct > 75
                      ? 'bg-amber-400'
                      : 'bg-sky-400'
                }`}
                style={{ width: `${busUtilizationPct}%` }}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {systemState.generators.map(gen => {
                const breakerClosed = gen.status === 'running';
                const faulted = gen.status === 'fault';
                return (
                  <div
                    key={gen.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded-md bg-[#0d1729] border border-slate-800"
                  >
                    <span className="text-slate-300">{gen.name} ACB</span>
                    <span
                      className={`font-mono font-medium ${
                        faulted
                          ? 'text-rose-400'
                          : breakerClosed
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {faulted ? 'TRIPPED' : breakerClosed ? 'CLOSED' : 'OPEN'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Unified Diesel Generators (Control + Live Telemetry) */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Diesel Generators &amp; Load Sharing
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {systemState.generators.map((gen, idx) => {
              const genTelemetry = data.auxiliary.generators[idx];
              return (
                <div key={gen.id} className="space-y-2 flex flex-col">
                  <div className="flex-1">
                    <EquipmentControl
                      equipment={gen}
                      onStart={() => startEquipment(gen.id)}
                      onStop={() => stopEquipment(gen.id)}
                      onToggleAuto={() => toggleAutoMode(gen.id)}
                      onToggleLocal={() => toggleLocalControl(gen.id)}
                      onResetFault={() => resetEquipmentFault(gen.id)}
                    />
                  </div>
                  <div className="bg-[#0d1729] border border-slate-800 rounded-xl px-4 py-3 text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Output &amp; Bus Freq</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {genTelemetry?.running
                          ? `${genTelemetry.power} kW · ${genTelemetry.frequency.toFixed(1)} Hz`
                          : 'Offline'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          (genTelemetry?.load || 0) > 90 ? 'bg-rose-400' : 'bg-sky-400'
                        }`}
                        style={{
                          width: `${Math.min(100, genTelemetry?.running ? genTelemetry.load : 0)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pumps & Compressed Air */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Auxiliary Pumps &amp; Compressed Air
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <EquipmentControl
              equipment={systemState.startingAirCompressor}
              onStart={() => startEquipment('starting-air-compressor')}
              onStop={() => stopEquipment('starting-air-compressor')}
              onToggleAuto={() => toggleAutoMode('starting-air-compressor')}
              onToggleLocal={() => toggleLocalControl('starting-air-compressor')}
              onResetFault={() => resetEquipmentFault('starting-air-compressor')}
            />
            <EquipmentControl
              equipment={systemState.fuelTransferPump}
              onStart={() => startEquipment('fuel-transfer-pump')}
              onStop={() => stopEquipment('fuel-transfer-pump')}
              onToggleAuto={() => toggleAutoMode('fuel-transfer-pump')}
              onToggleLocal={() => toggleLocalControl('fuel-transfer-pump')}
              onResetFault={() => resetEquipmentFault('fuel-transfer-pump')}
            />
            <EquipmentControl
              equipment={systemState.ballastPump}
              onStart={() => startEquipment('ballast-pump')}
              onStop={() => stopEquipment('ballast-pump')}
              onToggleAuto={() => toggleAutoMode('ballast-pump')}
              onToggleLocal={() => toggleLocalControl('ballast-pump')}
              onResetFault={() => resetEquipmentFault('ballast-pump')}
            />
            <EquipmentControl
              equipment={systemState.firePump}
              onStart={() => startEquipment('fire-pump')}
              onStop={() => stopEquipment('fire-pump')}
              onToggleAuto={() => toggleAutoMode('fire-pump')}
              onToggleLocal={() => toggleLocalControl('fire-pump')}
              onResetFault={() => resetEquipmentFault('fire-pump')}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
