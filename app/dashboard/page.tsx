'use client';

import { useRealtimeData } from '@/hooks/useRealtimeData';
import { useState } from 'react';
import {
  Activity,
  Gauge,
  Droplets,
  Wind,
  AlertTriangle,
  Settings2,
  Leaf,
  CheckCircle2,
} from 'lucide-react';
import CircularGauge from '@/components/gauges/CircularGauge';
import TelemetryTrends from '@/components/charts/TelemetryTrends';
import FaultInjectionPanel from '@/components/controls/FaultInjectionPanel';
import { getSeverityLevel } from '@/lib/thresholds';
import { format } from 'date-fns';

export default function Dashboard() {
  const {
    data,
    operatingMode,
    overrides,
    protectionStatus,
    protectionReason,
    setMode,
    setOverride,
    clearOverrides,
    acknowledgeAlarm,
  } = useRealtimeData();

  const [showControls, setShowControls] = useState(true);
  const [overrideValues, setOverrideValues] = useState({
    rpm: 85,
    cylinderTemp: 420,
    lubeOilPressure: 2.7,
    coolingWaterTemp: 80,
  });

  const criticalAlarms = data.alarms.filter(a => a.severity === 'critical' && !a.acknowledged);
  const warningAlarms = data.alarms.filter(a => a.severity === 'warning' && !a.acknowledged);
  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="flex flex-col lg:flex-row">
        {/* Main Workspace */}
        <main className="flex-1 min-w-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* Page Header & Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-slate-100">
                  Monitoring Dashboard
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-[#0d1729] border border-slate-800 text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Mode: <span className="text-sky-400">{operatingMode}</span>
                </span>
                {hasOverrides && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[11px] font-medium uppercase tracking-wider text-amber-400">
                    Override Active
                  </span>
                )}
                {protectionStatus !== 'normal' && (
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-medium uppercase tracking-wider ${
                      protectionStatus === 'shutdown'
                        ? 'bg-rose-500/10 border-rose-500/25 text-rose-400'
                        : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
                    }`}
                  >
                    {protectionStatus}: {protectionReason}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {criticalAlarms.length > 0 && (
                  <span className="px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-mono font-medium tabular-nums">
                    {criticalAlarms.length} Critical
                  </span>
                )}
                {warningAlarms.length > 0 && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-mono font-medium tabular-nums">
                    {warningAlarms.length} Warning
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowControls(prev => !prev)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 transition-colors"
                >
                  <Settings2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>{showControls ? 'Hide Controls' : 'Controls & Faults'}</span>
                </button>
              </div>
            </div>

            {/* Propulsion Gauges */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Main Engine &mdash; MAN B&amp;W 6S50ME-C
                </h2>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 flex justify-center">
                  <CircularGauge
                    value={data.mainEngine.rpm}
                    min={0}
                    max={127}
                    label="Engine RPM"
                    unit="RPM"
                    severity={getSeverityLevel('rpm', data.mainEngine.rpm)}
                  />
                </div>
                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 flex justify-center">
                  <CircularGauge
                    value={data.mainEngine.load}
                    min={0}
                    max={100}
                    label="Engine Load"
                    unit="%"
                    severity={data.mainEngine.load > 90 ? 'warning' : 'normal'}
                  />
                </div>
                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 flex justify-center">
                  <CircularGauge
                    value={data.mainEngine.power}
                    min={0}
                    max={9480}
                    label="Power Output"
                    unit="kW"
                  />
                </div>
                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 flex justify-center">
                  <CircularGauge
                    value={data.mainEngine.fuelConsumption}
                    min={0}
                    max={2000}
                    label="Fuel Flow"
                    unit="kg/h"
                  />
                </div>
              </div>
            </section>

            {/* Rolling Telemetry Charts */}
            <TelemetryTrends />

            {/* Cylinder Thermal Balance + Turbocharger */}
            <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 bg-[#0d1729] border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-medium text-slate-100 mb-4 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-sky-400" />
                  <span>Cylinder Exhaust Temperatures (0&ndash;600°C)</span>
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {data.mainEngine.cylinderTemps.map((temp, index) => {
                    const severity = getSeverityLevel('cylinderTemp', temp);
                    const pct = Math.min(100, Math.max(4, (temp / 600) * 100));
                    const barColor =
                      severity === 'critical'
                        ? '#fb7185'
                        : severity === 'warning'
                          ? '#f59e0b'
                          : severity === 'caution'
                            ? '#fbbf24'
                            : '#34d399';
                    return (
                      <div key={index} className="text-center">
                        <div className="text-[11px] text-slate-400 mb-1.5 font-mono">
                          CYL {index + 1}
                        </div>
                        <div className="h-32 w-full bg-[#091120] border border-slate-800 rounded-lg relative overflow-hidden">
                          <div
                            className="absolute bottom-0 left-0 right-0 transition-all duration-300 opacity-85"
                            style={{ height: `${pct}%`, backgroundColor: barColor }}
                          />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="font-mono font-semibold text-xs text-slate-50 tabular-nums drop-shadow">
                              {temp}°C
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-medium text-slate-100 mb-4 flex items-center gap-2">
                  <Wind className="w-4 h-4 text-sky-400" />
                  <span>Turbocharger &amp; Scavenge Air</span>
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center bg-[#091120] p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-slate-400">Exhaust Manifold</span>
                    <span
                      className={`font-mono font-medium tabular-nums ${
                        getSeverityLevel('exhaustTemp', data.mainEngine.exhaustTemp) !== 'normal'
                          ? 'text-amber-400'
                          : 'text-slate-100'
                      }`}
                    >
                      {data.mainEngine.exhaustTemp}°C
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-[#091120] p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-slate-400">Turbocharger Speed</span>
                    <span className="font-mono font-medium text-slate-100 tabular-nums">
                      {data.mainEngine.turboRPM.toLocaleString()} RPM
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-[#091120] p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-slate-400">Turbo Gas Temp</span>
                    <span className="font-mono font-medium text-slate-100 tabular-nums">
                      {data.mainEngine.turboTemp}°C
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-[#091120] p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-slate-400">Scavenge Pressure</span>
                    <span className="font-mono font-medium text-slate-100 tabular-nums">
                      {data.mainEngine.scavengeAirPressure.toFixed(2)} bar
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-[#091120] p-2.5 rounded-lg border border-slate-800/80">
                    <span className="text-slate-400">Scavenge Temp</span>
                    <span className="font-mono font-medium text-slate-100 tabular-nums">
                      {data.mainEngine.scavengeAirTemp}°C
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Cooling, Lubrication & IMO Environmental */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Cooling, Lubrication &amp; Emissions
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5">
                  <h3 className="text-sm font-medium text-slate-100 mb-3">Cooling System</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">HT Outlet</span>
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          getSeverityLevel('coolingWaterTemp', data.cooling.htOutletTemp) !==
                          'normal'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {data.cooling.htOutletTemp.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">HT Inlet</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.cooling.htInletTemp.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">LT Outlet</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.cooling.ltOutletTemp.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Flow Rate</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.cooling.flowRate.toFixed(1)} m³/h
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5">
                  <h3 className="text-sm font-medium text-slate-100 mb-3">Lube Oil System</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Pressure</span>
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          getSeverityLevel('lubeOilPressure', data.lubeOil.pressure) !==
                            'normal' && data.mainEngine.rpm > 5
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {data.lubeOil.pressure.toFixed(2)} bar
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Temperature</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.lubeOil.temperature.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Oil Condition</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.lubeOil.condition}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Flow Rate</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.lubeOil.flowRate.toFixed(1)} L/min
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-slate-100 flex items-center gap-1.5">
                      <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Environmental</span>
                    </h3>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-medium uppercase tracking-wider border ${
                        data.environmental.fuelSulfurContent <= 0.1
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                      }`}
                    >
                      {data.environmental.fuelSulfurContent <= 0.1 ? 'ECA OK' : 'High Sulfur'}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">NOx</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.environmental.nox.toFixed(2)} g/kWh
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">SOx</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.environmental.sox.toFixed(2)} g/kWh
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Fuel Sulfur</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {data.environmental.fuelSulfurContent.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">EEOI</span>
                      <span className="font-mono text-sky-400 tabular-nums">
                        {data.environmental.eeoi.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Auxiliary Generators */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Auxiliary Generators (440V / 60Hz)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.auxiliary.generators.map(gen => (
                  <div
                    key={gen.id}
                    className="bg-[#0d1729] border border-slate-800 rounded-xl p-5"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-slate-100">Generator {gen.id}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium uppercase border ${
                          gen.running
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                            : 'bg-slate-800/80 text-slate-400 border-slate-700/60'
                        }`}
                      >
                        {gen.running ? 'Running' : 'Stopped'}
                      </span>
                    </div>
                    {gen.running ? (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-baseline">
                          <span className="text-slate-400">Load</span>
                          <span className="text-lg font-semibold font-mono text-slate-100 tabular-nums">
                            {gen.load.toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Output</span>
                          <span className="font-mono text-slate-200 tabular-nums">
                            {gen.power} kW &middot; {gen.frequency.toFixed(1)} Hz
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Run Hours</span>
                          <span className="font-mono tabular-nums">
                            {gen.runningHours.toFixed(1)} h
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 py-4 text-center">Offline</div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Active Alarms */}
            {data.alarms.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Alarms ({data.alarms.length})
                  </h2>
                </div>

                <div className="bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800">
                  {data.alarms.map(alarm => (
                    <div
                      key={alarm.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium uppercase border ${
                              alarm.severity === 'critical'
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                : alarm.severity === 'warning'
                                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                  : 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                            }`}
                          >
                            {alarm.severity}
                          </span>
                          <span className="text-xs text-slate-400">{alarm.system}</span>
                          <span className="text-xs font-mono text-slate-500 tabular-nums">
                            {alarm.timestamp > 0 ? format(new Date(alarm.timestamp), 'HH:mm:ss') : '--:--:--'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-100">{alarm.message}</p>
                      </div>
                      {alarm.acknowledged ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Ack</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => acknowledgeAlarm(alarm.id)}
                          className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium shrink-0 transition-colors"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>

        {/* Controls & Fault Injection Drawer */}
        {showControls && (
          <>
            <div
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setShowControls(false)}
            />

            <aside className="fixed lg:relative right-0 top-0 h-full w-full sm:w-96 lg:w-80 bg-[#0a1322] border-l border-slate-800 p-5 overflow-y-auto z-50 lg:z-auto space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-sky-400" />
                  <h3 className="text-sm font-semibold text-slate-100">Simulation Controls</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowControls(false)}
                  className="text-slate-400 hover:text-slate-100 text-lg"
                >
                  ×
                </button>
              </div>

              {/* Operating Mode */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Operating Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { mode: 'normal', label: 'Normal', desc: 'Standard sea' },
                      { mode: 'maneuvering', label: 'Maneuvering', desc: 'Harbor/Port' },
                      { mode: 'efficiency', label: 'Efficiency', desc: 'Eco 75 RPM' },
                      { mode: 'fault', label: 'Fault', desc: 'Degraded mode' },
                    ] as const
                  ).map(({ mode, label, desc }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setMode(mode)}
                      className={`px-3 py-2 rounded-lg text-left border transition-colors ${
                        operatingMode === mode
                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                          : 'bg-[#0d1729] hover:bg-slate-800/70 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-medium">{label}</div>
                      <div className="text-[11px] text-slate-400">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fault Injection */}
              <FaultInjectionPanel />

              {/* Parameter Tampering */}
              <div className="border-t border-slate-800 pt-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Parameter Overrides
                  </span>
                  {hasOverrides && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/25 font-medium">
                      ACTIVE
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Engine RPM</span>
                    <span className="font-mono text-sky-400 tabular-nums">{overrideValues.rpm}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="127"
                    value={overrideValues.rpm}
                    onChange={e => {
                      const rpm = Number(e.target.value);
                      setOverrideValues(prev => ({ ...prev, rpm }));
                      setOverride({ rpm });
                    }}
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Cylinder Temp</span>
                    <span
                      className={`font-mono tabular-nums ${
                        getSeverityLevel('cylinderTemp', overrideValues.cylinderTemp) !== 'normal'
                          ? 'text-rose-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {overrideValues.cylinderTemp}°C
                    </span>
                  </div>
                  <input
                    type="range"
                    min="300"
                    max="600"
                    value={overrideValues.cylinderTemp}
                    onChange={e => {
                      const cylinderTemp = Number(e.target.value);
                      setOverrideValues(prev => ({ ...prev, cylinderTemp }));
                      setOverride({ cylinderTemp });
                    }}
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Lube Oil Pressure</span>
                    <span
                      className={`font-mono tabular-nums ${
                        getSeverityLevel('lubeOilPressure', overrideValues.lubeOilPressure) !==
                        'normal'
                          ? 'text-rose-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {overrideValues.lubeOilPressure.toFixed(1)} bar
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="5.0"
                    step="0.1"
                    value={overrideValues.lubeOilPressure}
                    onChange={e => {
                      const lubeOilPressure = Number(e.target.value);
                      setOverrideValues(prev => ({ ...prev, lubeOilPressure }));
                      setOverride({ lubeOilPressure });
                    }}
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Cooling Water Temp</span>
                    <span
                      className={`font-mono tabular-nums ${
                        getSeverityLevel('coolingWaterTemp', overrideValues.coolingWaterTemp) !==
                        'normal'
                          ? 'text-amber-400'
                          : 'text-sky-400'
                      }`}
                    >
                      {overrideValues.coolingWaterTemp}°C
                    </span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="105"
                    value={overrideValues.coolingWaterTemp}
                    onChange={e => {
                      const coolingWaterTemp = Number(e.target.value);
                      setOverrideValues(prev => ({ ...prev, coolingWaterTemp }));
                      setOverride({ coolingWaterTemp });
                    }}
                    className="w-full accent-sky-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearOverrides();
                    setOverrideValues({
                      rpm: 85,
                      cylinderTemp: 420,
                      lubeOilPressure: 2.7,
                      coolingWaterTemp: 80,
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors"
                >
                  Reset Overrides
                </button>
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
