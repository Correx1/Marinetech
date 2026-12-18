'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import EquipmentControl from '@/components/controls/EquipmentControl';
import MainEngineMimic from '@/components/mimic/MainEngineMimic';
import CircularGauge from '@/components/gauges/CircularGauge';
import { getSeverityLevel } from '@/lib/thresholds';
import { Activity, AlertTriangle, CheckCircle2, Gauge, Wind, X } from 'lucide-react';
import { format } from 'date-fns';

function ControlRoomPanel() {
  const {
    systemState,
    startEquipment,
    stopEquipment,
    toggleAutoMode,
    toggleLocalControl,
    resetEquipmentFault,
  } = useGlobalSystem();

  const items = [
    systemState.mainEngine,
    systemState.lubeOilPump,
    systemState.htCoolingPump,
    systemState.ltCoolingPump,
    systemState.fuelOilPump,
    systemState.startingAirCompressor,
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map(eq => (
        <EquipmentControl
          key={eq.id}
          equipment={eq}
          onStart={() => startEquipment(eq.id)}
          onStop={() => stopEquipment(eq.id)}
          onToggleAuto={() => toggleAutoMode(eq.id)}
          onToggleLocal={() => toggleLocalControl(eq.id)}
          onResetFault={() => resetEquipmentFault(eq.id)}
          showDetails={false}
        />
      ))}
    </div>
  );
}

function AlarmsPanel() {
  const { data, acknowledgeAlarm, acknowledgeAllAlarms } = useRealtimeData();

  if (data.alarms.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 py-12">
        <div className="text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400/50" />
          <p className="text-xs">No active alarms</p>
        </div>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-800">
      {data.alarms.some(a => !a.acknowledged) && (
        <div className="px-3 py-2 flex justify-end bg-[#091120]">
          <button
            type="button"
            onClick={acknowledgeAllAlarms}
            className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium"
          >
            Acknowledge All
          </button>
        </div>
      )}
      {data.alarms.map(alarm => (
        <div key={alarm.id} className="p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase border ${
                  alarm.severity === 'critical'
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : alarm.severity === 'warning'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                }`}
              >
                {alarm.severity}
              </span>
              <span className="text-[11px] text-slate-400">{alarm.system}</span>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {format(new Date(alarm.timestamp), 'HH:mm:ss')}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-100">{alarm.message}</p>
          </div>
          {alarm.acknowledged ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <button
              type="button"
              onClick={() => acknowledgeAlarm(alarm.id)}
              className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium rounded shrink-0"
            >
              Ack
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function MimicPanel() {
  const { systemState, vesselData } = useGlobalSystem();
  return (
    <MainEngineMimic
      systemState={systemState}
      lubeOilPressure={vesselData.lubeOil.pressure}
      coolingWaterTemp={vesselData.cooling.htOutletTemp}
      fuelPressure={systemState.fuelOilPump.pressure || 0}
    />
  );
}

function OverviewPanel() {
  const { data } = useRealtimeData();

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#091120] border border-slate-800 rounded-lg p-3 flex justify-center">
          <CircularGauge
            value={data.mainEngine.rpm}
            min={0}
            max={127}
            label="RPM"
            unit="RPM"
            severity={getSeverityLevel('rpm', data.mainEngine.rpm)}
            size={116}
          />
        </div>
        <div className="bg-[#091120] border border-slate-800 rounded-lg p-3 flex justify-center">
          <CircularGauge
            value={data.mainEngine.power}
            min={0}
            max={9480}
            label="Power"
            unit="kW"
            size={116}
          />
        </div>
      </div>

      <div className="bg-[#091120] border border-slate-800 rounded-lg p-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-2 text-slate-400">
          Cylinder Temperatures
        </h3>
        <div className="grid grid-cols-6 gap-2">
          {data.mainEngine.cylinderTemps.map((temp, index) => {
            const severity = getSeverityLevel('cylinderTemp', temp);
            const pct = Math.min(100, Math.max(6, (temp / 600) * 100));
            const color =
              severity === 'critical'
                ? '#fb7185'
                : severity === 'warning'
                  ? '#f59e0b'
                  : severity === 'caution'
                    ? '#fbbf24'
                    : '#34d399';
            return (
              <div key={index} className="text-center">
                <div className="text-[10px] font-mono text-slate-400 mb-1">C{index + 1}</div>
                <div className="h-14 w-full bg-slate-900 border border-slate-800 rounded relative overflow-hidden">
                  <div
                    className="absolute bottom-0 left-0 right-0 transition-all duration-300 opacity-85"
                    style={{ height: `${pct}%`, backgroundColor: color }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono font-semibold text-[11px] text-slate-50 tabular-nums">
                      {temp}°
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-[#091120] border border-slate-800 rounded-lg p-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider mb-2 text-slate-400">
          Key Telemetry
        </h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Lube Oil</span>
            <span className="font-mono font-medium text-slate-200 tabular-nums">
              {data.lubeOil.pressure.toFixed(2)} bar
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">HT Water</span>
            <span className="font-mono font-medium text-slate-200 tabular-nums">
              {data.cooling.htOutletTemp.toFixed(1)}°C
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Fuel Flow</span>
            <span className="font-mono font-medium text-slate-200 tabular-nums">
              {data.mainEngine.fuelConsumption.toFixed(0)} kg/h
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Load</span>
            <span className="font-mono font-medium text-slate-200 tabular-nums">
              {data.mainEngine.load.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SplitView() {
  const { data } = useRealtimeData();
  const [activeMobileSlide, setActiveMobileSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const criticalAlarms = data.alarms.filter(a => a.severity === 'critical' && !a.acknowledged);
  const warningAlarms = data.alarms.filter(a => a.severity === 'warning' && !a.acknowledged);

  const panels = [
    {
      id: 'control',
      title: 'Control Room',
      dot: 'bg-sky-400',
      icon: Gauge,
      content: <ControlRoomPanel />,
      padBody: true,
    },
    {
      id: 'alarms',
      title: 'Alarms & Warnings',
      dot: criticalAlarms.length > 0 ? 'bg-rose-400' : 'bg-emerald-400',
      icon: AlertTriangle,
      content: <AlarmsPanel />,
      padBody: false,
    },
    {
      id: 'mimic',
      title: 'Main Engine Mimic',
      dot: 'bg-emerald-400',
      icon: Activity,
      content: <MimicPanel />,
      padBody: true,
    },
    {
      id: 'overview',
      title: 'Telemetry Overview',
      dot: 'bg-sky-400',
      icon: Wind,
      content: <OverviewPanel />,
      padBody: true,
    },
  ];

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeMobileSlide) {
      setActiveMobileSlide(idx);
    }
  };

  const scrollToSlide = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
    setActiveMobileSlide(idx);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] bg-[#070d18] overflow-hidden flex flex-col">
      {/* Sub-bar */}
      <div className="px-4 py-2 bg-[#0a1220] border-b border-slate-800 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          4-Quadrant ECR Split View
        </span>
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0d1729] hover:bg-slate-800 border border-slate-700 rounded-md text-xs text-slate-300 font-medium transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit Split View</span>
        </Link>
      </div>

      {/* Mobile View */}
      <div className="lg:hidden flex-1 relative overflow-hidden p-3 pb-9">
        <div
          ref={carouselRef}
          onScroll={handleScroll}
          className="flex gap-3 h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
        >
          {panels.map((panel, idx) => {
            const Icon = panel.icon;
            return (
              <div
                key={panel.id}
                className="min-w-full snap-center bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="bg-[#0a1322] border-b border-slate-800 px-4 py-2.5 flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${panel.dot}`} />
                  <Icon className="w-3.5 h-3.5 text-slate-400" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    {panel.title}
                  </h2>
                  <span className="ml-auto font-mono text-xs text-slate-500">
                    {idx + 1}/{panels.length}
                  </span>
                </div>
                <div className={`flex-1 overflow-y-auto ${panel.padBody ? 'p-3' : ''}`}>
                  {panel.content}
                </div>
              </div>
            );
          })}
        </div>

        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-2">
          {panels.map((panel, idx) => (
            <button
              key={panel.id}
              type="button"
              aria-label={`Show ${panel.title}`}
              onClick={() => scrollToSlide(idx)}
              className={`h-1.5 rounded-full transition-all ${
                activeMobileSlide === idx ? 'w-6 bg-sky-400' : 'w-2 bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Desktop 2x2 Grid */}
      <div className="hidden lg:grid grid-cols-2 grid-rows-2 flex-1 gap-3 p-3 overflow-hidden">
        {panels.map(panel => {
          const Icon = panel.icon;
          return (
            <div
              key={panel.id}
              className="bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="bg-[#0a1322] border-b border-slate-800 px-4 py-2.5 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${panel.dot}`} />
                <Icon className="w-3.5 h-3.5 text-slate-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  {panel.title}
                </h2>
                {panel.id === 'alarms' && (
                  <div className="ml-auto flex gap-2">
                    {criticalAlarms.length > 0 && (
                      <span className="px-2 py-0.5 bg-rose-500/15 text-rose-400 border border-rose-500/25 text-[11px] font-mono rounded">
                        {criticalAlarms.length} Crit
                      </span>
                    )}
                    {warningAlarms.length > 0 && (
                      <span className="px-2 py-0.5 bg-amber-500/15 text-amber-400 border border-amber-500/25 text-[11px] font-mono rounded">
                        {warningAlarms.length} Warn
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className={`flex-1 overflow-y-auto ${panel.padBody ? 'p-3' : ''}`}>
                {panel.content}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
