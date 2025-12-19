'use client';

import { OperationalSequence } from '@/types/equipment';
import { CheckCircle2, Circle, AlertCircle, Info, X } from 'lucide-react';

interface SequenceGuideProps {
  sequence: OperationalSequence;
  onStepComplete: (stepId: number) => void;
  onClose: () => void;
}

export default function SequenceGuide({
  sequence,
  onStepComplete,
  onClose,
}: SequenceGuideProps) {
  const currentStep = sequence.steps[sequence.currentStep];
  const progress = ((sequence.currentStep + 1) / sequence.steps.length) * 100;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#0f1f3a] border-2 border-cyan-500 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-cyan-500/10 border-b border-cyan-500/30 p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-cyan-400">{sequence.name}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <p className="text-sm text-gray-400">{sequence.description}</p>
          
          {/* Progress Bar */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Step {sequence.currentStep + 1} of {sequence.steps.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-cyan-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Current Step */}
        <div className="flex-1 overflow-y-auto p-6">
          {currentStep && (
            <div className="space-y-4">
              {/* Step Header */}
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-cyan-500 flex items-center justify-center text-white font-bold">
                  {sequence.currentStep + 1}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">{currentStep.title}</h3>
                  <p className="text-gray-300">{currentStep.description}</p>
                </div>
              </div>

              {/* Action Required */}
              <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Info className="w-5 h-5 text-cyan-400" />
                  <span className="font-semibold text-cyan-400">Action Required:</span>
                </div>
                <p className="text-white">{currentStep.action}</p>
              </div>

              {/* Educational Note */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-blue-400 block mb-1">Why is this important?</span>
                    <p className="text-gray-300 text-sm">{currentStep.educationalNote}</p>
                  </div>
                </div>
              </div>

              {/* Consequences */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-amber-400 block mb-1">Consequences if skipped:</span>
                    <p className="text-gray-300 text-sm">{currentStep.consequences}</p>
                  </div>
                </div>
              </div>

              {/* Complete Step Button */}
              <button
                onClick={() => onStepComplete(currentStep.id)}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                {currentStep.required ? 'Complete This Step' : 'Continue'}
              </button>
            </div>
          )}

          {sequence.completed && (
            <div className="text-center py-8">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-green-500 mb-2">Sequence Complete!</h3>
              <p className="text-gray-400">You have successfully completed all steps.</p>
            </div>
          )}
        </div>

        {/* Steps Overview Sidebar */}
        <div className="border-t border-[#1e3a5f] bg-[#0a1628] p-4">
          <h4 className="text-sm font-semibold text-gray-400 mb-3">All Steps:</h4>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {sequence.steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex items-center gap-2 p-2 rounded text-xs ${
                  step.completed
                    ? 'bg-green-500/20 text-green-400'
                    : index === sequence.currentStep
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500'
                    : 'bg-gray-700/50 text-gray-500'
                }`}
              >
                {step.completed ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : index === sequence.currentStep ? (
                  <Circle className="w-4 h-4 flex-shrink-0 fill-current" />
                ) : (
                  <Circle className="w-4 h-4 flex-shrink-0" />
                )}
                <span className="truncate">{step.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
