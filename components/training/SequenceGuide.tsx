'use client';

import { useEffect, useState } from 'react';
import { OperationalSequence } from '@/types/equipment';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { ALL_SEQUENCES, verifyStepCondition } from '@/lib/sequences';
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  X,
  Minimize2,
  Maximize2,
  Radio,
  Clock,
} from 'lucide-react';

interface SequenceGuideProps {
  sequence: OperationalSequence;
  onStepComplete: (stepId: number) => void;
  onSelectSequence?: (sequenceId: string) => void;
  onClose: () => void;
}

export default function SequenceGuide({
  sequence,
  onStepComplete,
  onSelectSequence,
  onClose,
}: SequenceGuideProps) {
  const { systemState, vesselData } = useGlobalSystem();
  const [minimized, setMinimized] = useState(false);

  const currentStep = sequence.steps[sequence.currentStep];
  const liveCondition = currentStep
    ? verifyStepCondition(sequence.id, currentStep.id, systemState, vesselData)
    : null;

  useEffect(() => {
    if (!currentStep || sequence.completed || liveCondition !== true || currentStep.completed) {
      return;
    }
    const timer = setTimeout(() => {
      onStepComplete(currentStep.id);
    }, 650);
    return () => clearTimeout(timer);
  }, [currentStep, liveCondition, sequence.completed, onStepComplete]);

  const completedCount = sequence.steps.filter(s => s.completed).length;
  const progress = (completedCount / sequence.steps.length) * 100;

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-40 bg-[#0d1729] border border-slate-700 rounded-xl shadow-2xl p-3 w-80">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400 truncate">
              {sequence.name}
            </div>
            <div className="text-xs text-slate-300 truncate mt-0.5">
              Step {sequence.currentStep + 1}/{sequence.steps.length}:{' '}
              {currentStep?.title || 'Complete'}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(false)}
              className="p-1.5 hover:bg-slate-800 rounded text-sky-400"
              title="Expand Training Copilot"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-100"
              title="Close Copilot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <aside className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-md bg-[#0d1729] border border-slate-700 rounded-xl shadow-2xl flex flex-col max-h-[82vh] overflow-hidden">
      <div className="bg-[#091120] border-b border-slate-800 p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Radio className="w-4 h-4 text-sky-400 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-sky-400 truncate">
              Training Copilot
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="p-1 text-slate-400 hover:text-slate-100 rounded hover:bg-slate-800"
              title="Minimize"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-100 rounded hover:bg-slate-800"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {onSelectSequence && (
          <select
            aria-label="Training sequence selector"
            value={sequence.id}
            onChange={e => onSelectSequence(e.target.value)}
            className="w-full mb-2.5 bg-[#0d1729] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
          >
            {ALL_SEQUENCES.map(seq => (
              <option key={seq.id} value={seq.id}>
                {seq.name}
              </option>
            ))}
          </select>
        )}

        <div>
          <div className="flex justify-between text-[11px] text-slate-400 mb-1">
            <span>
              Step {sequence.currentStep + 1} of {sequence.steps.length}
            </span>
            <span className="font-mono tabular-nums">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5">
            <div
              className="bg-sky-400 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {!sequence.completed && currentStep ? (
          <>
            <div className="flex items-start gap-2.5">
              <div className="shrink-0 w-6 h-6 rounded-full bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-300 text-xs font-mono font-semibold">
                {sequence.currentStep + 1}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-slate-100">{currentStep.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{currentStep.description}</p>
              </div>
            </div>

            {liveCondition !== null && (
              <div
                className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                  liveCondition
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                }`}
              >
                {liveCondition ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Verified by telemetry — advancing...</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Waiting for plant condition</span>
                  </>
                )}
              </div>
            )}

            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                Action Required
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

            <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 mb-0.5">
                    Risk If Skipped
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {currentStep.consequences}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStepComplete(currentStep.id)}
              className="w-full bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{liveCondition === null ? 'Complete & Next Step' : 'Mark Step Done'}</span>
            </button>
          </>
        ) : (
          <div className="text-center py-6">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-base font-semibold text-slate-100 mb-1">Sequence Complete</h3>
            <p className="text-xs text-slate-400 mb-4">
              All steps in {sequence.name} have been completed.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg"
            >
              Close Copilot
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 bg-[#091120] p-2.5 max-h-28 overflow-y-auto">
        <div className="grid grid-cols-2 gap-1.5">
          {sequence.steps.map((step, index) => (
            <div
              key={step.id}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-[11px] ${
                step.completed
                  ? 'bg-emerald-500/10 text-emerald-300'
                  : index === sequence.currentStep
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                    : 'bg-slate-900 text-slate-500'
              }`}
            >
              {step.completed ? (
                <CheckCircle2 className="w-3 h-3 shrink-0" />
              ) : (
                <Circle className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">{step.title}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
