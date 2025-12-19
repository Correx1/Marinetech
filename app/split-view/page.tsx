'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { useState, useEffect } from 'react';
import { SystemState } from '@/types/equipment';
import { INITIAL_SYSTEM_STATE } from '@/lib/equipmentManager';
import EquipmentControl from '@/components/controls/EquipmentControl';
import MainEngineMimic from '@/components/mimic/MainEngineMimic';
import CircularGauge from '@/components/gauges/CircularGauge';
import { getSeverityLevel } from '@/lib/thresholds';
import { Activity, AlertTriangle, Gauge, Wind, X } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

export default function SplitView() {
  const { systemState, vesselData, startEquipment, stopEquipment } = useGlobalSystem();
  const { data } = useRealtimeData();
  const [localSystemState, setLocalSystemState] = useState<SystemState>(INITIAL_SYSTEM_STATE);

  useEffect(() => {
    setLocalSystemState(systemState);
  }, [systemState]);

  const displayData = data || vesselData;

  if (!displayData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading split view...</p>
        </div>
      </div>
    );
  }

  const criticalAlarms = displayData.alarms.filter(a => a.severity === 'critical' && !a.acknowledged);
  const warningAlarms = displayData.alarms.filter(a => a.severity === 'warning' && !a.acknowledged);

  return (
    <div className="h-screen bg-[#0a1628] overflow-hidden">
      {/* Exit Split View Button */}
      <div className="absolute top-20 right-4 z-50">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-3 md:px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500 rounded-lg transition-colors text-sm md:text-base"
        >
          <X className="w-4 h-4 text-red-500" />
          <span className="text-red-500 font-semibold hidden sm:inline">Exit Split View</span>
        </Link>
      </div>

      {/* Mobile: Horizontal Scroll Carousel | Desktop: 2x2 Grid */}
      <div className="h-full pt-20 pb-4">
        {/* Mobile View - Horizontal Scroll */}
        <div className="lg:hidden h-full px-2">
          <div className="flex gap-4 h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide">
            {/* Panel 1: Control Room */}
            <div className="min-w-full snap-center bg-[#0f1f3a] border-2 border-cyan-500/30 rounded-lg overflow-hidden flex flex-col">
              <div className="bg-cyan-500/10 border-b border-cyan-500/30 px-4 py-3 flex items-center gap-2">
                <Gauge className="w-5 h-5 text-cyan-400" />
                <h2 className="font-bold text-cyan-400">CONTROL ROOM</h2>
                <span className="ml-auto text-xs text-gray-400">1/4</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-2 gap-3">
                  <EquipmentControl
                    equipment={localSystemState.mainEngine}
                    onStart={() => startEquipment('main-engine')}
                    onStop={() => stopEquipment('main-engine')}
                    showDetails={false}
                  />
                  <EquipmentControl
                    equipment={localSystemState.lubeOilPump}
                    onStart={() => startEquipment('lube-oil-pump')}
                    onStop={() => stopEquipment('lube-oil-pump')}
                    showDetails={false}
                  />
                  <EquipmentControl
                    equipment={localSystemState.htCoolingPump}
                    onStart={() => startEquipment('ht-cooling-pump')}
                    onStop={() => stopEquipment('ht-cooling-pump')}
                    showDetails={false}
                  />
                  <EquipmentControl
                    equipment={localSystemState.ltCoolingPump}
                    onStart={() => startEquipment('lt-cooling-pump')}
                    onStop={() => stopEquipment('lt-cooling-pump')}
                    showDetails={false}
                  />
                  <EquipmentControl
                    equipment={localSystemState.fuelOilPump}
                    onStart={() => startEquipment('fuel-oil-pump')}
                    onStop={() => stopEquipment('fuel-oil-pump')}
                    showDetails={false}
                  />
                  <EquipmentControl
                    equipment={localSystemState.startingAirCompressor}
                    onStart={() => startEquipment('starting-air-compressor')}
                    onStop={() => stopEquipment('starting-air-compressor')}
                    showDetails={false}
                  />
                </div>
              </div>
            </div>

            {/* Panel 2: Alarms & Warnings */}
            <div className="min-w-full snap-center bg-[#0f1f3a] border-2 border-red-500/30 rounded-lg overflow-hidden flex flex-col">
              <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <h2 className="font-bold text-red-500">ALARMS</h2>
                <div className="ml-auto flex gap-2 items-center">
                  {criticalAlarms.length > 0 && (
                    <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded">
                      {criticalAlarms.length}
                    </span>
                  )}
                  <span className="text-xs text-gray-400">2/4</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {displayData.alarms.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    <div className="text-center">
                      <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-30" />
                      <p>No active alarms</p>
                    </div>
                  </div>
                ) : (
                  displayData.alarms.map((alarm) => (
                    <div
                      key={alarm.id}
                      className={`p-3 border-b border-[#1e3a5f] ${
                        alarm.severity === 'critical' ? 'bg-red-500/10 border-l-4 border-l-red-500' :
                        alarm.severity === 'warning' ? 'bg-amber-500/10 border-l-4 border-l-amber-500' :
                        'bg-yellow-500/10 border-l-4 border-l-yellow-500'
                      } ${alarm.severity === 'critical' && !alarm.acknowledged ? 'pulse-glow' : ''}`}
                    >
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
                      <p className="text-sm font-semibold">{alarm.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {format(new Date(alarm.timestamp), 'HH:mm:ss')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Panel 3: Main Engine */}
            <div className="min-w-full snap-center bg-[#0f1f3a] border-2 border-green-500/30 rounded-lg overflow-hidden flex flex-col">
              <div className="bg-green-500/10 border-b border-green-500/30 px-4 py-3 flex items-center gap-2">
                <Activity className="w-5 h-5 text-green-400" />
                <h2 className="font-bold text-green-400">MAIN ENGINE</h2>
                <span className="ml-auto text-xs text-gray-400">3/4</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <MainEngineMimic
                  systemState={localSystemState}
                  lubeOilPressure={displayData.lubeOil.pressure}
                  coolingWaterTemp={displayData.cooling.htOutletTemp}
                  fuelPressure={6.5}
                />
              </div>
            </div>

            {/* Panel 4: Dashboard Overview */}
            <div className="min-w-full snap-center bg-[#0f1f3a] border-2 border-blue-500/30 rounded-lg overflow-hidden flex flex-col">
              <div className="bg-blue-500/10 border-b border-blue-500/30 px-4 py-3 flex items-center gap-2">
                <Wind className="w-5 h-5 text-blue-400" />
                <h2 className="font-bold text-blue-400">DASHBOARD</h2>
                <span className="ml-auto text-xs text-gray-400">4/4</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-[#0a1628] rounded-lg p-3">
                    <CircularGauge
                      value={displayData.mainEngine.rpm}
                      min={0}
                      max={127}
                      label="RPM"
                      unit="RPM"
                      severity={getSeverityLevel('rpm', displayData.mainEngine.rpm)}
                      size={120}
                    />
                  </div>
                  <div className="bg-[#0a1628] rounded-lg p-3">
                    <CircularGauge
                      value={displayData.mainEngine.power}
                      min={0}
                      max={9480}
                      label="Power"
                      unit="kW"
                      size={120}
                    />
                  </div>
                </div>

                {/* Cylinder Temps */}
                <div className="bg-[#0a1628] rounded-lg p-3 mb-4">
                  <h3 className="text-sm font-semibold mb-2 text-gray-400">Cylinder Temperatures</h3>
                  <div className="grid grid-cols-6 gap-2">
                    {displayData.mainEngine.cylinderTemps.map((temp, index) => {
                      const severity = getSeverityLevel('cylinderTemp', temp);
                      return (
                        <div key={index} className="text-center">
                          <div className="text-xs text-gray-400 mb-1">C{index + 1}</div>
                          <div 
                            className="h-16 w-full bg-gray-800 rounded relative overflow-hidden"
                            style={{
                              background: `linear-gradient(to top, ${
                                severity === 'critical' ? '#ef4444' : 
                                severity === 'warning' ? '#f97316' : 
                                severity === 'caution' ? '#fbbf24' : '#22c55e'
                              } ${((temp - 300) / 300) * 100}%, #1e293b 0%)`,
                            }}
                          >
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="font-bold text-xs text-white">{temp}°C</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Parameters */}
                <div className="bg-[#0a1628] rounded-lg p-3">
                  <h3 className="text-sm font-semibold mb-2 text-gray-400">Key Parameters</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Lube Oil Pressure</span>
                      <span className={`font-bold ${getSeverityLevel('lubeOilPressure', displayData.lubeOil.pressure) !== 'normal' ? 'text-red-500' : 'text-green-500'}`}>
                        {displayData.lubeOil.pressure.toFixed(2)} bar
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Cooling Water</span>
                      <span className={`font-bold ${getSeverityLevel('coolingWaterTemp', displayData.cooling.htOutletTemp) !== 'normal' ? 'text-amber-500' : 'text-green-500'}`}>
                        {displayData.cooling.htOutletTemp.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Fuel Consumption</span>
                      <span className="font-semibold text-cyan-400">{displayData.mainEngine.fuelConsumption.toFixed(0)} kg/h</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Engine Load</span>
                      <span className="font-semibold text-cyan-400">{displayData.mainEngine.load.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-2">
            <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
            <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
            <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
            <div className="w-2 h-2 bg-gray-600 rounded-full"></div>
          </div>
        </div>

        {/* Desktop View - 2x2 Grid */}
        <div className="hidden lg:grid grid-cols-2 grid-rows-2 h-full gap-2 px-2">
        {/* Panel 1: Control Room */}
        <div className="bg-[#0f1f3a] border-2 border-cyan-500/30 rounded-lg overflow-hidden flex flex-col">
          <div className="bg-cyan-500/10 border-b border-cyan-500/30 px-4 py-2 flex items-center gap-2">
            <Gauge className="w-5 h-5 text-cyan-400" />
            <h2 className="font-bold text-cyan-400">CONTROL ROOM</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-3">
              <EquipmentControl
                equipment={localSystemState.mainEngine}
                onStart={() => startEquipment('main-engine')}
                onStop={() => stopEquipment('main-engine')}
                showDetails={false}
              />
              <EquipmentControl
                equipment={localSystemState.lubeOilPump}
                onStart={() => startEquipment('lube-oil-pump')}
                onStop={() => stopEquipment('lube-oil-pump')}
                showDetails={false}
              />
              <EquipmentControl
                equipment={localSystemState.htCoolingPump}
                onStart={() => startEquipment('ht-cooling-pump')}
                onStop={() => stopEquipment('ht-cooling-pump')}
                showDetails={false}
              />
              <EquipmentControl
                equipment={localSystemState.ltCoolingPump}
                onStart={() => startEquipment('lt-cooling-pump')}
                onStop={() => stopEquipment('lt-cooling-pump')}
                showDetails={false}
              />
              <EquipmentControl
                equipment={localSystemState.fuelOilPump}
                onStart={() => startEquipment('fuel-oil-pump')}
                onStop={() => stopEquipment('fuel-oil-pump')}
                showDetails={false}
              />
              <EquipmentControl
                equipment={localSystemState.startingAirCompressor}
                onStart={() => startEquipment('starting-air-compressor')}
                onStop={() => stopEquipment('starting-air-compressor')}
                showDetails={false}
              />
            </div>
          </div>
        </div>

        {/* Panel 2: Alarms & Warnings */}
        <div className="bg-[#0f1f3a] border-2 border-red-500/30 rounded-lg overflow-hidden flex flex-col">
          <div className="bg-red-500/10 border-b border-red-500/30 px-4 py-2 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <h2 className="font-bold text-red-500">ALARMS & WARNINGS</h2>
            <div className="ml-auto flex gap-2">
              {criticalAlarms.length > 0 && (
                <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded">
                  {criticalAlarms.length} CRITICAL
                </span>
              )}
              {warningAlarms.length > 0 && (
                <span className="px-2 py-1 bg-amber-500 text-white text-xs font-bold rounded">
                  {warningAlarms.length} WARNING
                </span>
              )}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {displayData.alarms.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-400">
                <div className="text-center">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No active alarms</p>
                </div>
              </div>
            ) : (
              displayData.alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className={`p-3 border-b border-[#1e3a5f] ${
                    alarm.severity === 'critical' ? 'bg-red-500/10 border-l-4 border-l-red-500' :
                    alarm.severity === 'warning' ? 'bg-amber-500/10 border-l-4 border-l-amber-500' :
                    'bg-yellow-500/10 border-l-4 border-l-yellow-500'
                  } ${alarm.severity === 'critical' && !alarm.acknowledged ? 'pulse-glow' : ''}`}
                >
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
                  <p className="text-sm font-semibold">{alarm.message}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {format(new Date(alarm.timestamp), 'HH:mm:ss')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel 3: Main Engine */}
        <div className="bg-[#0f1f3a] border-2 border-green-500/30 rounded-lg overflow-hidden flex flex-col">
          <div className="bg-green-500/10 border-b border-green-500/30 px-4 py-2 flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-400" />
            <h2 className="font-bold text-green-400">MAIN ENGINE</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <MainEngineMimic
              systemState={localSystemState}
              lubeOilPressure={displayData.lubeOil.pressure}
              coolingWaterTemp={displayData.cooling.htOutletTemp}
              fuelPressure={6.5}
            />
          </div>
        </div>

        {/* Panel 4: Dashboard Overview */}
        <div className="bg-[#0f1f3a] border-2 border-blue-500/30 rounded-lg overflow-hidden flex flex-col">
          <div className="bg-blue-500/10 border-b border-blue-500/30 px-4 py-2 flex items-center gap-2">
            <Wind className="w-5 h-5 text-blue-400" />
            <h2 className="font-bold text-blue-400">DASHBOARD OVERVIEW</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-[#0a1628] rounded-lg p-3">
                <CircularGauge
                  value={displayData.mainEngine.rpm}
                  min={0}
                  max={127}
                  label="RPM"
                  unit="RPM"
                  severity={getSeverityLevel('rpm', displayData.mainEngine.rpm)}
                  size={120}
                />
              </div>
              <div className="bg-[#0a1628] rounded-lg p-3">
                <CircularGauge
                  value={displayData.mainEngine.power}
                  min={0}
                  max={9480}
                  label="Power"
                  unit="kW"
                  size={120}
                />
              </div>
            </div>

            {/* Cylinder Temps */}
            <div className="bg-[#0a1628] rounded-lg p-3 mb-4">
              <h3 className="text-sm font-semibold mb-2 text-gray-400">Cylinder Temperatures</h3>
              <div className="grid grid-cols-6 gap-2">
                {displayData.mainEngine.cylinderTemps.map((temp, index) => {
                  const severity = getSeverityLevel('cylinderTemp', temp);
                  return (
                    <div key={index} className="text-center">
                      <div className="text-xs text-gray-400 mb-1">C{index + 1}</div>
                      <div 
                        className="h-16 w-full bg-gray-800 rounded relative overflow-hidden"
                        style={{
                          background: `linear-gradient(to top, ${
                            severity === 'critical' ? '#ef4444' : 
                            severity === 'warning' ? '#f97316' : 
                            severity === 'caution' ? '#fbbf24' : '#22c55e'
                          } ${((temp - 300) / 300) * 100}%, #1e293b 0%)`,
                        }}
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="font-bold text-xs text-white">{temp}°C</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Key Parameters */}
            <div className="bg-[#0a1628] rounded-lg p-3">
              <h3 className="text-sm font-semibold mb-2 text-gray-400">Key Parameters</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Lube Oil Pressure</span>
                  <span className={`font-bold ${getSeverityLevel('lubeOilPressure', displayData.lubeOil.pressure) !== 'normal' ? 'text-red-500' : 'text-green-500'}`}>
                    {displayData.lubeOil.pressure.toFixed(2)} bar
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Cooling Water</span>
                  <span className={`font-bold ${getSeverityLevel('coolingWaterTemp', displayData.cooling.htOutletTemp) !== 'normal' ? 'text-amber-500' : 'text-green-500'}`}>
                    {displayData.cooling.htOutletTemp.toFixed(1)}°C
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Fuel Consumption</span>
                  <span className="font-semibold text-cyan-400">{displayData.mainEngine.fuelConsumption.toFixed(0)} kg/h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Engine Load</span>
                  <span className="font-semibold text-cyan-400">{displayData.mainEngine.load.toFixed(0)}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
