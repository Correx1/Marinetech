'use client';

import { useCallback, useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { Interlock, OperationalSequence } from '@/types/equipment';
import { ALL_SEQUENCES } from '@/lib/sequences';
import EquipmentControl from '@/components/controls/EquipmentControl';
import EngineOrderTelegraph from '@/components/controls/EngineOrderTelegraph';
import MainEngineMimic from '@/components/mimic/MainEngineMimic';
import SequenceGuide from '@/components/training/SequenceGuide';
import SafetyDisclaimer from '@/components/SafetyDisclaimer';
import {
  Activity,
  Gauge,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ScrollText,
} from 'lucide-react';
import { format } from 'date-fns';

export default function ControlPanel() {
  const {
    systemState,
    vesselData,
    interlocks,
    eventLog,
    startEquipment,
    stopEquipment,
    toggleAutoMode,
    toggleLocalControl,
    resetEquipmentFault,
  } = useGlobalSystem();

  const [activeSequence, setActiveSequence] = useState<OperationalSequence | null>(null);
  const [interlockWarnings, setInterlockWarnings] = useState<Interlock[]>([]);
  const [showMimic, setShowMimic] = useState(true);

  const handleStartEquipment = useCallback(
    async (equipmentId: string) => {
      const result = await startEquipment(equipmentId);
      if (!result.success && result.interlocks) {
        setInterlockWarnings(result.interlocks);
      } else if (result.success) {
        setInterlockWarnings([]);
      }
    },
    [startEquipment]
  );

  const handleStopEquipment = useCallback(
    async (equipmentId: string) => {
      setInterlockWarnings([]);
      await stopEquipment(equipmentId);
    },
    [stopEquipment]
  );

  const handleMimicEquipmentClick = useCallback(
    (equipmentId: string) => {
      const lookup: Record<string, string> = {
        'main-engine': systemState.mainEngine.status,
        'lube-oil-pump': systemState.lubeOilPump.status,
        'lube-oil-standby-pump': systemState.lubeOilStandbyPump.status,
        'ht-cooling-pump': systemState.htCoolingPump.status,
        'lt-cooling-pump': systemState.ltCoolingPump.status,
        'fuel-oil-pump': systemState.fuelOilPump.status,
        'starting-air-compressor': systemState.startingAirCompressor.status,
        'turning-gear': systemState.turningGear.status,
      };
      const status = lookup[equipmentId] || 'stopped';
      if (status === 'running' || status === 'starting') {
        void handleStopEquipment(equipmentId);
      } else {
        void handleStartEquipment(equipmentId);
      }
    },
    [systemState, handleStartEquipment, handleStopEquipment]
  );

  const launchSequence = useCallback((sequenceId: string) => {
    const template = ALL_SEQUENCES.find(s => s.id === sequenceId) || ALL_SEQUENCES[0];
    setActiveSequence({
      ...template,
      steps: template.steps.map(step => ({ ...step, completed: false })),
      currentStep: 0,
      completed: false,
      active: true,
    });
  }, []);

  const handleStepComplete = useCallback((stepId: number) => {
    setActiveSequence(prev => {
      if (!prev) return null;
      const updatedSteps = prev.steps.map(step =>
        step.id === stepId ? { ...step, completed: true } : step
      );
      const currentStepIndex = prev.steps.findIndex(s => s.id === stepId);
      const nextStep = currentStepIndex + 1;
      return {
        ...prev,
        steps: updatedSteps,
        currentStep: nextStep < prev.steps.length ? nextStep : prev.steps.length - 1,
        completed: nextStep >= prev.steps.length,
      };
    });
  }, []);

  const handleCloseSequence = useCallback(() => {
    setActiveSequence(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Engine Control Room
            </h1>
            <div className="flex bg-[#0d1729] p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setShowMimic(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  showMimic
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Interactive Mimic</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMimic(false)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  !showMimic
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>Equipment Controls</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 mr-1">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Copilot:</span>
            </span>
            <button
              type="button"
              onClick={() => launchSequence('main-engine-startup')}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg transition-colors"
            >
              Startup
            </button>
            <button
              type="button"
              onClick={() => launchSequence('main-engine-shutdown')}
              className="px-3 py-1.5 bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium rounded-lg transition-colors"
            >
              Shutdown
            </button>
            <button
              type="button"
              onClick={() => launchSequence('emergency-blackout-recovery')}
              className="px-3 py-1.5 bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium rounded-lg transition-colors"
            >
              Blackout Drill
            </button>
          </div>
        </div>

        {/* Interlock Failure Banner */}
        {interlockWarnings.length > 0 && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <h3 className="text-sm font-medium text-rose-300">
                  Main Engine Start Blocked &mdash; Active Interlocks
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInterlockWarnings([])}
                className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-medium rounded-md"
              >
                Dismiss
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {interlockWarnings.map((interlock, index) => (
                <div
                  key={index}
                  className="bg-[#091120] border border-rose-500/25 rounded-lg p-2.5 text-xs"
                >
                  <div className="font-medium text-rose-300">{interlock.condition}</div>
                  <div className="text-slate-400 mt-0.5">{interlock.reason}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pre-Start Interlocks Strip */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Main Engine Pre-Start Interlocks
            </h2>
            <span
              className={`text-[11px] font-medium px-2.5 py-0.5 rounded-md border ${
                interlocks.some(i => i.active)
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
              }`}
            >
              {interlocks.some(i => i.active)
                ? `${interlocks.filter(i => i.active).length} Blocking`
                : 'All Clear'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {interlocks.map(interlock => (
              <div
                key={interlock.id}
                className="p-2.5 rounded-lg bg-[#091120] border border-slate-800 text-xs"
              >
                <div className="flex items-center gap-1.5 font-medium text-slate-200 mb-1">
                  {interlock.active ? (
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{interlock.condition}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">{interlock.reason}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Engine Order Telegraph */}
        <EngineOrderTelegraph />

        {/* Main Workspace */}
        {showMimic ? (
          <MainEngineMimic
            systemState={systemState}
            lubeOilPressure={vesselData.lubeOil.pressure}
            coolingWaterTemp={vesselData.cooling.htOutletTemp}
            fuelPressure={systemState.fuelOilPump.pressure || 0}
            onEquipmentClick={handleMimicEquipmentClick}
          />
        ) : (
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Main Engine &amp; Essential Support
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <EquipmentControl
                  equipment={systemState.mainEngine}
                  onStart={() => handleStartEquipment('main-engine')}
                  onStop={() => handleStopEquipment('main-engine')}
                  onToggleAuto={() => toggleAutoMode('main-engine')}
                  onToggleLocal={() => toggleLocalControl('main-engine')}
                  onResetFault={() => resetEquipmentFault('main-engine')}
                />
                <EquipmentControl
                  equipment={systemState.lubeOilPump}
                  onStart={() => handleStartEquipment('lube-oil-pump')}
                  onStop={() => handleStopEquipment('lube-oil-pump')}
                  onToggleAuto={() => toggleAutoMode('lube-oil-pump')}
                  onToggleLocal={() => toggleLocalControl('lube-oil-pump')}
                  onResetFault={() => resetEquipmentFault('lube-oil-pump')}
                />
                <EquipmentControl
                  equipment={systemState.lubeOilStandbyPump}
                  onStart={() => handleStartEquipment('lube-oil-standby-pump')}
                  onStop={() => handleStopEquipment('lube-oil-standby-pump')}
                  onToggleAuto={() => toggleAutoMode('lube-oil-standby-pump')}
                  onToggleLocal={() => toggleLocalControl('lube-oil-standby-pump')}
                  onResetFault={() => resetEquipmentFault('lube-oil-standby-pump')}
                />
                <EquipmentControl
                  equipment={systemState.htCoolingPump}
                  onStart={() => handleStartEquipment('ht-cooling-pump')}
                  onStop={() => handleStopEquipment('ht-cooling-pump')}
                  onToggleAuto={() => toggleAutoMode('ht-cooling-pump')}
                  onToggleLocal={() => toggleLocalControl('ht-cooling-pump')}
                  onResetFault={() => resetEquipmentFault('ht-cooling-pump')}
                />
                <EquipmentControl
                  equipment={systemState.ltCoolingPump}
                  onStart={() => handleStartEquipment('lt-cooling-pump')}
                  onStop={() => handleStopEquipment('lt-cooling-pump')}
                  onToggleAuto={() => toggleAutoMode('lt-cooling-pump')}
                  onToggleLocal={() => toggleLocalControl('lt-cooling-pump')}
                  onResetFault={() => resetEquipmentFault('lt-cooling-pump')}
                />
                <EquipmentControl
                  equipment={systemState.fuelOilPump}
                  onStart={() => handleStartEquipment('fuel-oil-pump')}
                  onStop={() => handleStopEquipment('fuel-oil-pump')}
                  onToggleAuto={() => toggleAutoMode('fuel-oil-pump')}
                  onToggleLocal={() => toggleLocalControl('fuel-oil-pump')}
                  onResetFault={() => resetEquipmentFault('fuel-oil-pump')}
                />
                <EquipmentControl
                  equipment={systemState.startingAirCompressor}
                  onStart={() => handleStartEquipment('starting-air-compressor')}
                  onStop={() => handleStopEquipment('starting-air-compressor')}
                  onToggleAuto={() => toggleAutoMode('starting-air-compressor')}
                  onToggleLocal={() => toggleLocalControl('starting-air-compressor')}
                  onResetFault={() => resetEquipmentFault('starting-air-compressor')}
                />
                <EquipmentControl
                  equipment={systemState.turningGear}
                  onStart={() => handleStartEquipment('turning-gear')}
                  onStop={() => handleStopEquipment('turning-gear')}
                  onToggleLocal={() => toggleLocalControl('turning-gear')}
                  onResetFault={() => resetEquipmentFault('turning-gear')}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Diesel Generators
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {systemState.generators.map(gen => (
                  <EquipmentControl
                    key={gen.id}
                    equipment={gen}
                    onStart={() => handleStartEquipment(gen.id)}
                    onStop={() => handleStopEquipment(gen.id)}
                    onToggleAuto={() => toggleAutoMode(gen.id)}
                    onToggleLocal={() => toggleLocalControl(gen.id)}
                    onResetFault={() => resetEquipmentFault(gen.id)}
                  />
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Auxiliary Service Pumps
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <EquipmentControl
                  equipment={systemState.fuelTransferPump}
                  onStart={() => handleStartEquipment('fuel-transfer-pump')}
                  onStop={() => handleStopEquipment('fuel-transfer-pump')}
                  onToggleAuto={() => toggleAutoMode('fuel-transfer-pump')}
                  onToggleLocal={() => toggleLocalControl('fuel-transfer-pump')}
                  onResetFault={() => resetEquipmentFault('fuel-transfer-pump')}
                />
                <EquipmentControl
                  equipment={systemState.ballastPump}
                  onStart={() => handleStartEquipment('ballast-pump')}
                  onStop={() => handleStopEquipment('ballast-pump')}
                  onToggleAuto={() => toggleAutoMode('ballast-pump')}
                  onToggleLocal={() => toggleLocalControl('ballast-pump')}
                  onResetFault={() => resetEquipmentFault('ballast-pump')}
                />
                <EquipmentControl
                  equipment={systemState.firePump}
                  onStart={() => handleStartEquipment('fire-pump')}
                  onStop={() => handleStopEquipment('fire-pump')}
                  onToggleAuto={() => toggleAutoMode('fire-pump')}
                  onToggleLocal={() => toggleLocalControl('fire-pump')}
                  onResetFault={() => resetEquipmentFault('fire-pump')}
                />
              </div>
            </section>
          </div>
        )}

        {/* ECR Event Logbook */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-sky-400" />
              <span>ECR Event Logbook</span>
            </h2>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {eventLog.length} entries
            </span>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
            {eventLog.slice(0, 15).map(entry => (
              <div
                key={entry.id}
                className="flex items-start gap-2.5 px-3 py-2 rounded-lg bg-[#091120] border border-slate-800/80"
              >
                <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                  {format(new Date(entry.timestamp), 'HH:mm:ss')}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 uppercase ${
                    entry.level === 'critical'
                      ? 'bg-rose-500/15 text-rose-400'
                      : entry.level === 'warning'
                        ? 'bg-amber-500/15 text-amber-400'
                        : entry.level === 'success'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-sky-500/15 text-sky-300'
                  }`}
                >
                  {entry.system}
                </span>
                <span className="text-slate-300">{entry.message}</span>
              </div>
            ))}
          </div>
        </section>

        <SafetyDisclaimer />
      </div>

      {activeSequence && activeSequence.active && (
        <SequenceGuide
          sequence={activeSequence}
          onStepComplete={handleStepComplete}
          onSelectSequence={launchSequence}
          onClose={handleCloseSequence}
        />
      )}
    </div>
  );
}
