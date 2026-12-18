'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { OperationalSequence } from '@/types/equipment';
import { ALL_SEQUENCES, verifyStepCondition } from '@/lib/sequences';
import { getSeverityLevel } from '@/lib/thresholds';
import EquipmentControl from '@/components/controls/EquipmentControl';
import CircularGauge from '@/components/gauges/CircularGauge';
import TwoStrokeCrossSection from '@/components/mimic/TwoStrokeCrossSection';
import TelemetryTrends from '@/components/charts/TelemetryTrends';
import FaultInjectionPanel from '@/components/controls/FaultInjectionPanel';
import ConditionsAndDrillsPanel from '@/components/controls/ConditionsAndDrillsPanel';
import {
  Sliders,
  Activity,
  AlertOctagon,
  Bell,
  BookOpen,
  X,
  ArrowUpRight,
  BellOff,
  CheckCircle2,
  Circle,
  Clock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { format } from 'date-fns';

export type DrawerTab = 'controls' | 'telemetry' | 'faults' | 'alarms' | 'copilot';

interface EngineRoomDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  selectedCylinder: number;
  onSelectCylinder: (index: number) => void;
  defaultGroup?: 'main' | 'auxiliary';
}

const TABS: { id: DrawerTab; label: string; icon: typeof Sliders }[] = [
  { id: 'controls', label: 'Controls', icon: Sliders },
  { id: 'telemetry', label: 'Telemetry', icon: Activity },
  { id: 'faults', label: 'Faults', icon: AlertOctagon },
  { id: 'alarms', label: 'Alarms', icon: Bell },
  { id: 'copilot', label: 'Copilot', icon: BookOpen },
];

export default function EngineRoomDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  selectedCylinder,
  onSelectCylinder,
  defaultGroup = 'main',
}: EngineRoomDrawerProps) {
  const {
    systemState,
    vesselData,
    operatingMode,
    overrides,
    activeFaults,
    operations,
    paused,
    soundEnabled,
    volume,
    toggleSound,
    setVolume,
    eventLog,
    hornSilenced,
    startEquipment,
    stopEquipment,
    toggleAutoMode,
    toggleLocalControl,
    resetEquipmentFault,
    setMode,
    setOverride,
    clearOverrides,
    acknowledgeAlarm,
    acknowledgeAllAlarms,
    silenceHorn,
  } = useGlobalSystem();

  const [equipGroup, setEquipGroup] = useState<'main' | 'auxiliary'>(defaultGroup);
  const [overrideValues, setOverrideValues] = useState({
    rpm: 85,
    cylinderTemp: 420,
    lubeOilPressure: 2.7,
    coolingWaterTemp: 80,
  });

  const [sequence, setSequence] = useState<OperationalSequence>(() => ({
    ...ALL_SEQUENCES[0],
    steps: ALL_SEQUENCES[0].steps.map(s => ({ ...s, completed: false })),
    currentStep: 0,
    completed: false,
    active: true,
  }));

  const currentStep = sequence.steps[sequence.currentStep];
  const liveStepVerified = currentStep
    ? verifyStepCondition(sequence.id, currentStep.id, systemState, vesselData)
    : null;

  const completeStep = useCallback((stepId: number) => {
    setSequence(prev => {
      const updatedSteps = prev.steps.map(step =>
        step.id === stepId ? { ...step, completed: true } : step
      );
      const idx = prev.steps.findIndex(s => s.id === stepId);
      const nextIdx = idx + 1;
      return {
        ...prev,
        steps: updatedSteps,
        currentStep: nextIdx < prev.steps.length ? nextIdx : prev.steps.length - 1,
        completed: nextIdx >= prev.steps.length,
      };
    });
  }, []);

  useEffect(() => {
    if (
      !open ||
      activeTab !== 'copilot' ||
      !currentStep ||
      sequence.completed ||
      liveStepVerified !== true ||
      currentStep.completed
    ) {
      return;
    }
    const timer = setTimeout(() => {
      completeStep(currentStep.id);
    }, 650);
    return () => clearTimeout(timer);
  }, [open, activeTab, currentStep, sequence.completed, liveStepVerified, completeStep]);

  const selectSequence = (seqId: string) => {
    const found = ALL_SEQUENCES.find(s => s.id === seqId) || ALL_SEQUENCES[0];
    setSequence({
      ...found,
      steps: found.steps.map(s => ({ ...s, completed: false })),
      currentStep: 0,
      completed: false,
      active: true,
    });
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unackedCount = vesselData.alarms.filter(a => !a.acknowledged).length;
  const hasOverrides = Object.keys(overrides).length > 0;

  const mainEquipList = [
    systemState.mainEngine,
    systemState.lubeOilPump,
    systemState.lubeOilStandbyPump,
    systemState.htCoolingPump,
    systemState.ltCoolingPump,
    systemState.fuelOilPump,
    systemState.turningGear,
  ];

  const auxEquipList = [
    ...systemState.generators,
    systemState.startingAirCompressor,
    systemState.fuelTransferPump,
    systemState.hfoPurifier,
    systemState.ballastPump,
    systemState.firePump,
  ];

  const activeEquipList = equipGroup === 'main' ? mainEquipList : auxEquipList;

  return (
    <>
      {/* Click-away scrim */}
      <div
        onClick={onClose}
        className="fixed inset-0 top-14 z-40 bg-black/40 backdrop-blur-[1px]"
        aria-hidden="true"
      />
      <aside className="fixed top-14 right-0 bottom-0 w-full sm:w-[460px] z-50 bg-[#0a1322] border-l border-slate-800 shadow-2xl flex flex-col">
      {/* Header + Tabs */}
      <div className="bg-[#091120] border-b border-slate-800 px-3 pt-3 pb-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            ECR Console Drawer
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1 bg-[#070d18] p-1 rounded-lg border border-slate-800">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md text-[10px] font-medium transition-colors relative ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'alarms' && unackedCount > 0 && (
                  <span className="absolute top-0.5 right-1 px-1 rounded-full bg-rose-500 text-white text-[9px] font-mono">
                    {unackedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. CONTROLS TAB */}
        {activeTab === 'controls' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1 bg-[#091120] p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setEquipGroup('main')}
                className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                  equipGroup === 'main'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Main Engine &amp; Pumps
              </button>
              <button
                type="button"
                onClick={() => setEquipGroup('auxiliary')}
                className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                  equipGroup === 'auxiliary'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Generators &amp; Aux
              </button>
            </div>

            <div className="space-y-3">
              {activeEquipList.map(eq => (
                <EquipmentControl
                  key={eq.id}
                  equipment={eq}
                  onStart={() => void startEquipment(eq.id)}
                  onStop={() => void stopEquipment(eq.id)}
                  onToggleAuto={() => toggleAutoMode(eq.id)}
                  onToggleLocal={() => toggleLocalControl(eq.id)}
                  onResetFault={() => resetEquipmentFault(eq.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* 2. TELEMETRY TAB */}
        {activeTab === 'telemetry' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Gauges &amp; Cycle
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                <span>Open Full Dashboard</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 flex justify-center">
                <CircularGauge
                  value={vesselData.mainEngine.rpm}
                  min={0}
                  max={127}
                  label="RPM"
                  unit="RPM"
                  severity={getSeverityLevel('rpm', vesselData.mainEngine.rpm)}
                  size={108}
                />
              </div>
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 flex justify-center">
                <CircularGauge
                  value={vesselData.mainEngine.load}
                  min={0}
                  max={100}
                  label="Load"
                  unit="%"
                  severity={vesselData.mainEngine.load > 90 ? 'warning' : 'normal'}
                  size={108}
                />
              </div>
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 flex justify-center">
                <CircularGauge
                  value={vesselData.mainEngine.power}
                  min={0}
                  max={9480}
                  label="Power"
                  unit="kW"
                  size={108}
                />
              </div>
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 flex justify-center">
                <CircularGauge
                  value={vesselData.mainEngine.fuelConsumption}
                  min={0}
                  max={2000}
                  label="Fuel Flow"
                  unit="kg/h"
                  size={108}
                />
              </div>
            </div>

            <TwoStrokeCrossSection
              selectedCylinder={selectedCylinder}
              onSelectCylinder={onSelectCylinder}
            />

            <TelemetryTrends />
          </div>
        )}

        {/* 3. CONDITIONS, DRILLS, FAULTS & OVERRIDES TAB */}
        {activeTab === 'faults' && (
          <div className="space-y-5">
            <ConditionsAndDrillsPanel />

            <div className="border-t border-slate-800 pt-4 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Operating Mode
              </span>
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

            <FaultInjectionPanel />

            <div className="border-t border-slate-800 pt-4 space-y-3">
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
                  <span className="font-mono text-sky-400 tabular-nums">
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
                  <span className="font-mono text-sky-400 tabular-nums">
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
                  <span className="font-mono text-sky-400 tabular-nums">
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
          </div>
        )}

        {/* 4. ALARMS & EVENT LOG TAB */}
        {activeTab === 'alarms' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                {!hornSilenced && vesselData.alarms.length > 0 && (
                  <button
                    type="button"
                    onClick={silenceHorn}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-medium"
                  >
                    <BellOff className="w-3 h-3" />
                    <span>Silence</span>
                  </button>
                )}
                {unackedCount > 0 && (
                  <button
                    type="button"
                    onClick={acknowledgeAllAlarms}
                    className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium"
                  >
                    Ack All
                  </button>
                )}
              </div>
              <Link
                href="/alarms"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                <span>Full Alarm Log</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800">
              {vesselData.alarms.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">No active alarms</div>
              ) : (
                vesselData.alarms.map(alarm => (
                  <div key={alarm.id} className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase border ${
                            alarm.severity === 'critical'
                              ? 'bg-rose-500/15 text-rose-400 border-rose-500/25'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                          }`}
                        >
                          {alarm.severity}
                        </span>
                        <span className="text-[11px] text-slate-400">{alarm.system}</span>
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
                ))
              )}
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recent ECR Events
              </span>
              <div className="space-y-1.5">
                {eventLog.slice(0, 12).map(entry => (
                  <div
                    key={entry.id}
                    className="px-3 py-2 rounded-lg bg-[#0d1729] border border-slate-800 text-xs flex items-start gap-2"
                  >
                    <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                      {entry.timestamp > 0 ? format(new Date(entry.timestamp), 'HH:mm:ss') : '--:--:--'}
                    </span>
                    <span className="text-slate-300 leading-snug">{entry.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. TRAINING COPILOT TAB */}
        {activeTab === 'copilot' && (
          <div className="space-y-4">
            <select
              aria-label="Training procedure"
              value={sequence.id}
              onChange={e => selectSequence(e.target.value)}
              className="w-full bg-[#0d1729] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            >
              {ALL_SEQUENCES.map(seq => (
                <option key={seq.id} value={seq.id}>
                  {seq.name}
                </option>
              ))}
            </select>

            {!sequence.completed && currentStep ? (
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Step {sequence.currentStep + 1} of {sequence.steps.length}
                  </span>
                  <span className="font-mono tabular-nums">
                    {Math.round(
                      (sequence.steps.filter(s => s.completed).length / sequence.steps.length) * 100
                    )}
                    %
                  </span>
                </div>
                <h3 className="text-sm font-medium text-slate-100">{currentStep.title}</h3>
                <p className="text-xs text-slate-400">{currentStep.description}</p>

                {liveStepVerified !== null && (
                  <div
                    className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                      liveStepVerified
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                    }`}
                  >
                    {liveStepVerified ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Verified by telemetry &mdash; advancing...</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Waiting for condition on 3D schematic</span>
                      </>
                    )}
                  </div>
                )}

                <div className="bg-[#091120] border border-slate-800 rounded-lg p-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Action
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{currentStep.action}</p>
                </div>

                <div className="bg-[#091120] border border-slate-800 rounded-lg p-3 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Why This Matters
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {currentStep.educationalNote}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => completeStep(currentStep.id)}
                  className="w-full py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  {liveStepVerified === null ? 'Complete & Next Step' : 'Mark Step Done'}
                </button>
              </div>
            ) : (
              <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-6 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-medium text-slate-100">Procedure Complete</div>
                <button
                  type="button"
                  onClick={() => selectSequence(sequence.id)}
                  className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg"
                >
                  Restart Procedure
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              {sequence.steps.map((step, i) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
                    step.completed
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : i === sequence.currentStep
                        ? 'bg-sky-500/10 border-sky-500/30 text-sky-200'
                        : 'bg-[#0d1729] border-slate-800 text-slate-500'
                  }`}
                >
                  {step.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {i + 1}. {step.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Engine Room Continuous Audio Footer */}
      {(() => {
        const audioTags: string[] = [];
        if (soundEnabled && !paused && volume > 0) {
          if (vesselData.mainEngine.rpm > 0.5 || systemState.mainEngine.status === 'running') {
            audioTags.push(`ME ${vesselData.mainEngine.rpm.toFixed(0)} RPM`);
          }
          if (vesselData.mainEngine.turboRPM > 50) {
            audioTags.push('TC Whine');
          }
          if (
            systemState.generators.some(g => g.status === 'running' || g.status === 'starting')
          ) {
            audioTags.push('Gen Diesel');
          }
          if (
            [
              systemState.lubeOilPump,
              systemState.lubeOilStandbyPump,
              systemState.fuelOilPump,
              systemState.fuelTransferPump,
            ].some(p => p.status === 'running' || p.status === 'starting')
          ) {
            audioTags.push('Oil Pumps');
          }
          if (
            [systemState.htCoolingPump, systemState.ltCoolingPump, systemState.ballastPump].some(
              p => p.status === 'running' || p.status === 'starting'
            )
          ) {
            audioTags.push('Water Pumps');
          }
          if (
            systemState.hfoPurifier.status === 'running' ||
            (systemState.hfoPurifier.speed || 0) > 80
          ) {
            audioTags.push('HFO Purifier');
          }
          if (systemState.turningGear.status === 'running') {
            audioTags.push('Turning Gear');
          }
          if (
            systemState.startingAirCompressor.status === 'running' ||
            systemState.startingAirCompressor.status === 'starting'
          ) {
            audioTags.push('Air Comp');
          }
          if (systemState.firePump.status === 'running') {
            audioTags.push('Fire Pump');
          }
          if (systemState.mainEngine.status === 'starting' || operations.blowThroughRemainingSec > 0) {
            audioTags.push('Air Blast');
          }
          if (operations.scavengeCo2RemainingSec > 0) {
            audioTags.push('CO₂ Flood');
          }
          if (vesselData.cooling.htOutletTemp > 90) {
            audioTags.push('Steam Hiss');
          }
          if (
            systemState.mainEngine.status === 'running' &&
            (systemState.fuelOilPump.pressure || 0) < 4.0
          ) {
            audioTags.push('Fuel Sputter');
          }
          if (
            vesselData.mainEngine.rpm > 5 &&
            (activeFaults['main-bearing-overheat'] || vesselData.lubeOil.pressure < 2.2)
          ) {
            audioTags.push('Bearing Whine');
          }
          if (activeFaults['exhaust-valve-leak'] && vesselData.mainEngine.rpm > 10) {
            audioTags.push('Valve Blow-By');
          }
          if (activeFaults['scavenge-air-fire'] && operations.scavengeCo2RemainingSec <= 0) {
            audioTags.push('Scavenge Fire');
          }
          if (activeFaults['turbocharger-surge'] && vesselData.mainEngine.load > 48) {
            audioTags.push('TC Surge');
          }
          if (activeFaults['cyl-3-injector-fault'] && vesselData.mainEngine.rpm > 10) {
            audioTags.push('Cyl #3 Knock');
          }
          if (!hornSilenced && vesselData.alarms.some(a => !a.acknowledged)) {
            audioTags.push('Alarm Horn');
          }
        }
        return (
          <div className="border-t border-slate-800 bg-[#091120] px-4 py-2.5 space-y-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSound}
                className="p-1.5 rounded-lg bg-[#0d1729] border border-slate-800 hover:border-slate-700 text-slate-300"
                title={soundEnabled ? 'Mute continuous audio' : 'Enable continuous audio'}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundEnabled ? volume : 0}
                onChange={e => setVolume(Number(e.target.value))}
                aria-label="Engine room audio volume"
                className="flex-1 accent-sky-400"
              />
              <span className="font-mono text-[11px] tabular-nums text-slate-400 w-9 text-right">
                {soundEnabled ? `${Math.round(volume * 100)}%` : 'MUTE'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {audioTags.length === 0 ? (
                <span className="text-[10px] font-mono text-slate-500">
                  Audio: {soundEnabled ? (paused ? 'Paused' : 'Quiet') : 'Muted'}
                </span>
              ) : (
                audioTags.map(tag => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/25 text-[10px] font-mono text-sky-300"
                  >
                    {tag}
                  </span>
                ))
              )}
            </div>
          </div>
        );
      })()}
    </aside>
    </>
  );
}
