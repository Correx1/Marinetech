'use client';

import { useState } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { OperationalSequence } from '@/types/equipment';
import { MAIN_ENGINE_STARTUP_SEQUENCE } from '@/lib/sequences';
import EquipmentControl from '@/components/controls/EquipmentControl';
import MainEngineMimic from '@/components/mimic/MainEngineMimic';
import SequenceGuide from '@/components/training/SequenceGuide';
import { Activity, Gauge, BookOpen, AlertTriangle, PlayCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function ControlPanel() {
  const { systemState, vesselData, startEquipment, stopEquipment } = useGlobalSystem();
  const { data, connected } = useRealtimeData();
  const [activeSequence, setActiveSequence] = useState<OperationalSequence | null>(null);
  const [interlockWarnings, setInterlockWarnings] = useState<any[]>([]);
  const [showMimic, setShowMimic] = useState(true);

  const displayData = data || vesselData;

  // Custom start handler to capture interlocks
  const handleStartEquipment = async (equipmentId: string) => {
    try {
      // Use ACTUAL equipment state pressure, not vessel data!
      const actualLubeOilPressure = systemState.lubeOilPump.pressure || 0;
      const actualStartingAirPressure = systemState.startingAirCompressor.pressure || 0;

      const response = await fetch('/api/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          equipmentId,
          lubeOilPressure: actualLubeOilPressure,
          startingAirPressure: actualStartingAirPressure,
        }),
      });
      const result = await response.json();

      if (result.success) {
        // Use global context notification
        await startEquipment(equipmentId);
      } else {
        // Capture interlocks for display
        if (result.interlocks) {
          setInterlockWarnings(result.interlocks);
        }
        // Still show toast
        await startEquipment(equipmentId);
      }
    } catch (error) {
      console.error('Failed to start equipment:', error);
    }
  };

  const handleStopEquipment = async (equipmentId: string) => {
    setInterlockWarnings([]); // Clear warnings when stopping
    await stopEquipment(equipmentId);
  };

  const handleStartSequence = () => {
    const sequence = { ...MAIN_ENGINE_STARTUP_SEQUENCE, active: true };
    setActiveSequence(sequence);
  };

  const handleStepComplete = (stepId: number) => {
    if (!activeSequence) return;

    const updatedSteps = activeSequence.steps.map(step =>
      step.id === stepId ? { ...step, completed: true } : step
    );

    const currentStepIndex = activeSequence.steps.findIndex(s => s.id === stepId);
    const nextStep = currentStepIndex + 1;

    const updatedSequence = {
      ...activeSequence,
      steps: updatedSteps,
      currentStep: nextStep < activeSequence.steps.length ? nextStep : activeSequence.steps.length - 1,
      completed: nextStep >= activeSequence.steps.length,
    };

    setActiveSequence(updatedSequence);
  };

  const handleCloseSequence = () => {
    setActiveSequence(null);
  };

  if (!displayData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Connecting to vessel systems...</p>
        </div>
      </div>
    );
  }

  const criticalAlarms = displayData.alarms.filter(a => a.severity === 'critical' && !a.acknowledged);

  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100">
      {/* Header */}
      <header className="bg-[#0f1f3a] border-b border-[#1e3a5f] px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cyan-400">MV MARINETECH - ENGINE CONTROL SYSTEM</h1>
            <p className="text-sm text-gray-400">CORR-Style Marine Simulator & Training Platform</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-sm text-gray-400">System Time</div>
              <div className="font-mono">{format(new Date(), 'HH:mm:ss')}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'} ${connected ? 'pulse-glow' : ''}`}></div>
              <span className="text-sm">{connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            {criticalAlarms.length > 0 && (
              <div className="flex items-center gap-2 bg-red-500/20 border border-red-500 px-3 py-1 rounded pulse-glow">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-red-500 font-bold">{criticalAlarms.length} CRITICAL</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-[#0f1f3a] border-b border-[#1e3a5f] px-6">
        <div className="flex gap-4">
          <button
            onClick={() => setShowMimic(true)}
            className={`px-4 py-3 font-semibold transition-colors ${
              showMimic
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4 inline mr-2" />
            System Mimic
          </button>
          <button
            onClick={() => setShowMimic(false)}
            className={`px-4 py-3 font-semibold transition-colors ${
              !showMimic
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Gauge className="w-4 h-4 inline mr-2" />
            Equipment Controls
          </button>
        </div>
      </div>

      <div className="p-6">
        {/* Interlock Warnings */}
        {interlockWarnings.length > 0 && (
          <div className="mb-6 bg-red-500/10 border-2 border-red-500 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h3 className="text-lg font-bold text-red-500">SAFETY INTERLOCKS ACTIVE</h3>
            </div>
            <div className="space-y-2">
              {interlockWarnings.map((interlock, index) => (
                <div key={index} className="bg-red-500/20 rounded p-3">
                  <div className="font-semibold text-red-400">{interlock.condition}</div>
                  <div className="text-sm text-gray-300">{interlock.reason}</div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setInterlockWarnings([])}
              className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
            >
              Acknowledge
            </button>
          </div>
        )}

        {/* Training Mode Button */}
        <div className="mb-6 bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-blue-400" />
              <div>
                <h3 className="font-bold text-blue-400">Training Mode</h3>
                <p className="text-sm text-gray-400">Learn proper startup procedures with step-by-step guidance</p>
              </div>
            </div>
            <button
              onClick={handleStartSequence}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
            >
              <PlayCircle className="w-5 h-5" />
              Start Main Engine Startup Tutorial
            </button>
          </div>
        </div>

        {/* Main Content */}
        {showMimic ? (
          <MainEngineMimic
            systemState={systemState}
            lubeOilPressure={displayData.lubeOil.pressure}
            coolingWaterTemp={displayData.cooling.htOutletTemp}
            fuelPressure={6.5}
          />
        ) : (
          <div className="space-y-6">
            {/* Main Engine Section */}
            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Activity className="w-6 h-6 text-cyan-400" />
                Main Engine System
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <EquipmentControl
                  equipment={systemState.mainEngine}
                  onStart={() => handleStartEquipment('main-engine')}
                  onStop={() => handleStopEquipment('main-engine')}
                />
                <EquipmentControl
                  equipment={systemState.lubeOilPump}
                  onStart={() => handleStartEquipment('lube-oil-pump')}
                  onStop={() => handleStopEquipment('lube-oil-pump')}
                />
                <EquipmentControl
                  equipment={systemState.htCoolingPump}
                  onStart={() => handleStartEquipment('ht-cooling-pump')}
                  onStop={() => handleStopEquipment('ht-cooling-pump')}
                />
                <EquipmentControl
                  equipment={systemState.ltCoolingPump}
                  onStart={() => handleStartEquipment('lt-cooling-pump')}
                  onStop={() => handleStopEquipment('lt-cooling-pump')}
                />
                <EquipmentControl
                  equipment={systemState.fuelOilPump}
                  onStart={() => handleStartEquipment('fuel-oil-pump')}
                  onStop={() => handleStopEquipment('fuel-oil-pump')}
                />
                <EquipmentControl
                  equipment={systemState.startingAirCompressor}
                  onStart={() => handleStartEquipment('starting-air-compressor')}
                  onStop={() => handleStopEquipment('starting-air-compressor')}
                />
              </div>
            </section>

            {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Engine Room Control Panel</h1>
        <p className="text-gray-400">Monitor and control all vessel equipment</p>
      </div>

      {/* Safety Disclaimer */}
      <div className="bg-amber-500/10 border-l-4 border-amber-500 p-4 mb-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-amber-400 mb-1">⚠️ SIMULATOR LIMITATIONS - EDUCATIONAL USE ONLY</h3>
            <p className="text-sm text-gray-300">
              This is a <strong>simplified simulator</strong> for educational purposes. Real marine engines have additional 
              safety systems, procedures, and considerations not represented here. <strong>Always refer to actual equipment 
              manuals and follow company procedures on real vessels.</strong> Do not rely solely on simulator training.
            </p>
          </div>
        </div>
      </div>

            {/* Generators */}
            <section>
              <h2 className="text-xl font-bold mb-4">Diesel Generators</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {systemState.generators.map((gen) => (
                  <EquipmentControl
                    key={gen.id}
                    equipment={gen}
                    onStart={() => handleStartEquipment(gen.id)}
                    onStop={() => handleStopEquipment(gen.id)}
                  />
                ))}
              </div>
            </section>

            {/* Auxiliary Pumps */}
            <section>
              <h2 className="text-xl font-bold mb-4">Auxiliary Pumps</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <EquipmentControl
                  equipment={systemState.fuelTransferPump}
                  onStart={() => handleStartEquipment('fuel-transfer-pump')}
                  onStop={() => handleStopEquipment('fuel-transfer-pump')}
                />
                <EquipmentControl
                  equipment={systemState.ballastPump}
                  onStart={() => handleStartEquipment('ballast-pump')}
                  onStop={() => handleStopEquipment('ballast-pump')}
                />
                <EquipmentControl
                  equipment={systemState.firePump}
                  onStart={() => handleStartEquipment('fire-pump')}
                  onStop={() => handleStopEquipment('fire-pump')}
                />
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Sequence Guide Overlay */}
      {activeSequence && activeSequence.active && (
        <SequenceGuide
          sequence={activeSequence}
          onStepComplete={handleStepComplete}
          onClose={handleCloseSequence}
        />
      )}
    </div>
  );
}
