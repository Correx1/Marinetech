'use client';

import { useRealtimeData } from '@/hooks/useRealtimeData';
import { useState } from 'react';
import { Activity, Gauge, Droplets, Wind, AlertTriangle, Settings2 } from 'lucide-react';
import CircularGauge from '@/components/gauges/CircularGauge';
import { getSeverityLevel } from '@/lib/thresholds';
import { format } from 'date-fns';

export default function Dashboard() {
  const { data, connected, setMode, setOverride, clearOverrides } = useRealtimeData();
  const [showControls, setShowControls] = useState(true);
  const [activeMode, setActiveMode] = useState<'normal' | 'maneuvering' | 'efficiency' | 'fault'>('normal');
  const [overrideValues, setOverrideValues] = useState({
    rpm: 85,
    cylinderTemp: 420,
    lubeOilPressure: 3.8,
    coolingWaterTemp: 80,
  });

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Connecting to vessel systems...</p>
        </div>
      </div>
    );
  }

  const criticalAlarms = data.alarms.filter(a => a.severity === 'critical' && !a.acknowledged);
  const warningAlarms = data.alarms.filter(a => a.severity === 'warning' && !a.acknowledged);

  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100">
      {/* Header */}
      <header className="bg-[#0f1f3a] border-b border-[#1e3a5f] px-4 md:px-6 py-3 md:py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-0">
          <div>
            <h1 className="text-lg md:text-2xl font-bold text-cyan-400">MV MARINETECH - MONITORING DASHBOARD</h1>
            <p className="text-xs md:text-sm text-gray-400">Real-time Vessel Health Monitoring System</p>
          </div>
          <div className="flex items-center gap-3 md:gap-6 flex-wrap">
            {/* Time - Hidden on mobile */}
            <div className="text-right hidden md:block">
              <div className="text-sm text-gray-400">System Time</div>
              <div className="font-mono">{format(new Date(), 'HH:mm:ss')}</div>
            </div>
            {/* Connection Status - Hidden on mobile */}
            <div className="hidden md:flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} ${connected ? 'pulse-glow' : ''}`}></div>
              <span className="text-sm">{connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            {/* Alarms - Always visible */}
            {criticalAlarms.length > 0 && (
              <div className="flex items-center gap-2 bg-red-500/20 border border-red-500 px-2 md:px-3 py-1 rounded pulse-glow">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-red-500 font-bold text-xs md:text-sm">{criticalAlarms.length} CRITICAL</span>
              </div>
            )}
            {warningAlarms.length > 0 && (
              <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-500 px-2 md:px-3 py-1 rounded">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span className="text-amber-500 font-bold text-xs md:text-sm">{warningAlarms.length} WARNING</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row">
        {/* Main Content */}
        <main className="flex-1 p-6">
          {/* Main Engine Section */}
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-6 h-6 text-cyan-400" />
              <h2 className="text-xl font-bold">Main Engine - MAN B&W 6S50ME-C</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <CircularGauge
                  value={data.mainEngine.rpm}
                  min={0}
                  max={127}
                  label="Engine RPM"
                  unit="RPM"
                  severity={getSeverityLevel('rpm', data.mainEngine.rpm)}
                />
              </div>
              
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <CircularGauge
                  value={data.mainEngine.load}
                  min={0}
                  max={100}
                  label="Engine Load"
                  unit="%"
                  severity={data.mainEngine.load > 90 ? 'warning' : 'normal'}
                />
              </div>
              
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <CircularGauge
                  value={data.mainEngine.power}
                  min={0}
                  max={9480}
                  label="Power Output"
                  unit="kW"
                />
              </div>
              
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <CircularGauge
                  value={data.mainEngine.fuelConsumption}
                  min={0}
                  max={2000}
                  label="Fuel Consumption"
                  unit="kg/h"
                />
              </div>
            </div>

            {/* Cylinder Temperatures */}
            <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Gauge className="w-5 h-5" />
                Cylinder Temperatures
              </h3>
              <div className="grid grid-cols-6 gap-4">
                {data.mainEngine.cylinderTemps.map((temp, index) => {
                  const severity = getSeverityLevel('cylinderTemp', temp);
                  return (
                    <div key={index} className="text-center">
                      <div className="text-xs text-gray-400 mb-2">CYL {index + 1}</div>
                      <div 
                        className="h-32 w-full bg-gray-800 rounded relative overflow-hidden"
                        style={{
                          background: `linear-gradient(to top, ${severity === 'critical' ? '#ef4444' : severity === 'warning' ? '#f97316' : severity === 'caution' ? '#fbbf24' : '#22c55e'} ${((temp - 300) / 300) * 100}%, #1e293b 0%)`,
                        }}
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className={`font-bold text-sm ${severity === 'normal' ? 'text-white' : 'text-white'}`}>
                            {temp}°C
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Auxiliary Systems */}
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Wind className="w-6 h-6 text-cyan-400" />
              <h2 className="text-xl font-bold">Auxiliary Systems</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Generators */}
              {data.auxiliary.generators.map((gen) => (
                <div key={gen.id} className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Generator {gen.id}</h3>
                    <div className={`px-2 py-1 rounded text-xs ${gen.running ? 'bg-green-500/20 text-green-500' : 'bg-gray-500/20 text-gray-500'}`}>
                      {gen.running ? 'RUNNING' : 'STOPPED'}
                    </div>
                  </div>
                  {gen.running && (
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs text-gray-400">Load</div>
                        <div className="text-2xl font-bold text-cyan-400">{gen.load.toFixed(1)}%</div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs text-gray-400">Power</div>
                          <div className="font-semibold">{gen.power} kW</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400">Frequency</div>
                          <div className="font-semibold">{gen.frequency.toFixed(1)} Hz</div>
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Running Hours</div>
                        <div className="font-mono text-sm">{gen.runningHours.toFixed(1)} hrs</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Cooling & Lube Oil */}
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Droplets className="w-6 h-6 text-cyan-400" />
              <h2 className="text-xl font-bold">Cooling & Lubrication</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <h3 className="font-semibold mb-4">Cooling System</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">HT Outlet</span>
                    <span className={`font-bold ${getSeverityLevel('coolingWaterTemp', data.cooling.htOutletTemp) !== 'normal' ? 'text-amber-500' : 'text-green-500'}`}>
                      {data.cooling.htOutletTemp.toFixed(1)}°C
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">HT Inlet</span>
                    <span className="font-semibold">{data.cooling.htInletTemp.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">LT Outlet</span>
                    <span className="font-semibold">{data.cooling.ltOutletTemp.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Flow Rate</span>
                    <span className="font-semibold">{data.cooling.flowRate.toFixed(1)} m³/h</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
                <h3 className="font-semibold mb-4">Lube Oil System</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Pressure</span>
                    <span className={`font-bold ${getSeverityLevel('lubeOilPressure', data.lubeOil.pressure) !== 'normal' ? 'text-red-500' : 'text-green-500'}`}>
                      {data.lubeOil.pressure.toFixed(2)} bar
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Temperature</span>
                    <span className="font-semibold">{data.lubeOil.temperature.toFixed(1)}°C</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Condition</span>
                    <span className="font-semibold">{data.lubeOil.condition}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Flow Rate</span>
                    <span className="font-semibold">{data.lubeOil.flowRate.toFixed(1)} L/min</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Alarms */}
          {data.alarms.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-6 h-6 text-red-500" />
                <h2 className="text-xl font-bold">Active Alarms</h2>
              </div>
              
              <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg overflow-hidden">
                <div className="max-h-96 overflow-y-auto">
                  {data.alarms.map((alarm) => (
                    <div
                      key={alarm.id}
                      className={`p-4 border-b border-[#1e3a5f] ${
                        alarm.severity === 'critical' ? 'bg-red-500/10 border-l-4 border-l-red-500' :
                        alarm.severity === 'warning' ? 'bg-amber-500/10 border-l-4 border-l-amber-500' :
                        'bg-yellow-500/10 border-l-4 border-l-yellow-500'
                      } ${alarm.severity === 'critical' && !alarm.acknowledged ? 'pulse-glow' : ''}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                              alarm.severity === 'critical' ? 'bg-red-500 text-white' :
                              alarm.severity === 'warning' ? 'bg-amber-500 text-white' :
                              'bg-yellow-500 text-black'
                            }`}>
                              {alarm.severity.toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-400">{alarm.system}</span>
                          </div>
                          <p className="font-semibold">{alarm.message}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {format(new Date(alarm.timestamp), 'HH:mm:ss')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Interactive Controls Sidebar */}
        {showControls && (
          <>
            {/* Overlay for mobile */}
            <div 
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setShowControls(false)}
            ></div>
            
            {/* Sidebar - Drawer on mobile, fixed sidebar on desktop */}
            <aside className="fixed lg:relative right-0 top-0 h-full w-full sm:w-96 lg:w-80 bg-[#0f1f3a] border-l border-[#1e3a5f] p-4 md:p-6 overflow-y-auto z-50 lg:z-auto">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-cyan-400" />
                  <h3 className="font-bold">Parameter Controls</h3>
                </div>
                <button
                  onClick={() => setShowControls(false)}
                  className="text-gray-400 hover:text-white text-2xl lg:text-xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-6">
              {/* Scenario Selector */}
              <div>
                <label className="block text-sm font-semibold mb-2">Operating Mode</label>
                <p className="text-xs text-gray-400 mb-3">Simulate different operational scenarios</p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { mode: 'normal', label: 'Normal', desc: 'Standard operation' },
                    { mode: 'maneuvering', label: 'Maneuvering', desc: 'Harbor/Port' },
                    { mode: 'efficiency', label: 'Efficiency', desc: 'Eco mode' },
                    { mode: 'fault', label: 'Fault', desc: 'Simulate faults' },
                  ] as const).map(({ mode, label, desc }) => (
                    <button
                      key={mode}
                      onClick={() => {
                        setActiveMode(mode);
                        setMode(mode);
                      }}
                      className={`px-3 py-3 rounded text-sm transition-all ${
                        activeMode === mode
                          ? 'bg-cyan-500 text-white border-2 border-cyan-400 shadow-lg'
                          : 'bg-[#1e3a5f] hover:bg-cyan-500/20 border border-cyan-500/30 text-gray-300'
                      }`}
                    >
                      <div className="font-semibold">{label}</div>
                      <div className="text-[10px] opacity-80">{desc}</div>
                    </button>
                  ))}
                </div>
                {activeMode !== 'normal' && (
                  <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded text-xs text-blue-400">
                    <strong>Active:</strong> {activeMode.charAt(0).toUpperCase() + activeMode.slice(1)} mode
                  </div>
                )}
              </div>

              {/* RPM Control */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Engine RPM: <span className="text-cyan-400">{overrideValues.rpm}</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="127"
                  value={overrideValues.rpm}
                  onChange={(e) => {
                    const rpm = Number(e.target.value);
                    setOverrideValues(prev => ({ ...prev, rpm }));
                    setOverride({ rpm });
                  }}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0</span>
                  <span>127 RPM</span>
                </div>
              </div>

              {/* Cylinder Temperature Control */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Cylinder Temp: <span className={`${getSeverityLevel('cylinderTemp', overrideValues.cylinderTemp) !== 'normal' ? 'text-red-500' : 'text-cyan-400'}`}>
                    {overrideValues.cylinderTemp}°C
                  </span>
                </label>
                <input
                  type="range"
                  min="300"
                  max="600"
                  value={overrideValues.cylinderTemp}
                  onChange={(e) => {
                    const cylinderTemp = Number(e.target.value);
                    setOverrideValues(prev => ({ ...prev, cylinderTemp }));
                    setOverride({ cylinderTemp });
                  }}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-green-500">300°C</span>
                  <span className="text-yellow-500">450°C</span>
                  <span className="text-red-500">600°C</span>
                </div>
              </div>

              {/* Lube Oil Pressure Control */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Lube Oil Pressure: <span className={`${getSeverityLevel('lubeOilPressure', overrideValues.lubeOilPressure) !== 'normal' ? 'text-red-500' : 'text-cyan-400'}`}>
                    {overrideValues.lubeOilPressure.toFixed(1)} bar
                  </span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="6"
                  step="0.1"
                  value={overrideValues.lubeOilPressure}
                  onChange={(e) => {
                    const lubeOilPressure = Number(e.target.value);
                    setOverrideValues(prev => ({ ...prev, lubeOilPressure }));
                    setOverride({ lubeOilPressure });
                  }}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-red-500">2.0</span>
                  <span className="text-green-500">3.8</span>
                  <span className="text-green-500">6.0 bar</span>
                </div>
              </div>

              {/* Cooling Water Temperature Control */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Cooling Water Temp: <span className={`${getSeverityLevel('coolingWaterTemp', overrideValues.coolingWaterTemp) !== 'normal' ? 'text-amber-500' : 'text-cyan-400'}`}>
                    {overrideValues.coolingWaterTemp}°C
                  </span>
                </label>
                <input
                  type="range"
                  min="60"
                  max="95"
                  value={overrideValues.coolingWaterTemp}
                  onChange={(e) => {
                    const coolingWaterTemp = Number(e.target.value);
                    setOverrideValues(prev => ({ ...prev, coolingWaterTemp }));
                    setOverride({ coolingWaterTemp });
                  }}
                  className="w-full"
                />
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-green-500">60°C</span>
                  <span className="text-yellow-500">85°C</span>
                  <span className="text-red-500">95°C</span>
                </div>
              </div>

              {/* Reset Button */}
              <button
                onClick={() => {
                  clearOverrides();
                  setOverrideValues({
                    rpm: 85,
                    cylinderTemp: 420,
                    lubeOilPressure: 3.8,
                    coolingWaterTemp: 80,
                  });
                }}
                className="w-full px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white font-semibold rounded transition-colors"
              >
                Reset to Normal
              </button>

              <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded">
                <p className="text-xs text-amber-400">
                  <strong>Training Mode:</strong> These controls simulate parameter changes for educational purposes. 
                  Adjust sliders to see how the system responds to different conditions and trigger alarms.
                </p>
              </div>
            </div>
          </aside>
          </>
        )}

        {!showControls && (
          <button
            onClick={() => setShowControls(true)}
            className="fixed right-4 top-24 p-3 bg-cyan-500 hover:bg-cyan-600 rounded-full shadow-lg transition-colors"
          >
            <Settings2 className="w-5 h-5 text-white" />
          </button>
        )}
      </div>
    </div>
  );
}
