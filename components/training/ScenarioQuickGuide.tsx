'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import {
  Lightbulb,
  ArrowRight,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  X,
  AlertTriangle,
} from 'lucide-react';

export default function ScenarioQuickGuide() {
  const pathname = usePathname();
  const { quickGuide, guideVisible, toggleGuideVisible, lastBlockedTip, dismissBlockedTip } =
    useGlobalSystem();
  const [stepsExpanded, setStepsExpanded] = useState(false);

  if (!guideVisible || pathname === '/manual' || pathname === '/split-view') {
    return null;
  }

  const leftBorder =
    quickGuide.status === 'critical'
      ? 'border-l-rose-400'
      : quickGuide.status === 'warning'
        ? 'border-l-amber-400'
        : quickGuide.status === 'complete'
          ? 'border-l-emerald-400'
          : 'border-l-sky-400';

  const eyebrowColor =
    quickGuide.status === 'critical'
      ? 'text-rose-400'
      : quickGuide.status === 'warning'
        ? 'text-amber-400'
        : quickGuide.status === 'complete'
          ? 'text-emerald-400'
          : 'text-sky-400';

  const showRouteButton =
    Boolean(quickGuide.targetRoute) && pathname !== quickGuide.targetRoute;

  const doneSteps = quickGuide.steps.filter(s => s.done).length;

  return (
    <div className="bg-[#070d18] border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
        <div
          className={`bg-[#0b1424] border border-slate-800 border-l-2 ${leftBorder} rounded-lg px-4 py-2.5`}
        >
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <Lightbulb className={`w-3.5 h-3.5 shrink-0 ${eyebrowColor}`} />
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${eyebrowColor}`}>
                {quickGuide.scenarioLabel} &middot; {quickGuide.badge}
              </span>
              <span className="text-slate-600 hidden sm:inline">|</span>
              <h2 className="text-sm font-medium text-slate-100 truncate">{quickGuide.title}</h2>
              {quickGuide.progressText && (
                <span className="px-2 py-0.5 rounded bg-[#070d18] border border-slate-800 font-mono text-[11px] tabular-nums text-slate-300">
                  {quickGuide.progressText}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showRouteButton && quickGuide.targetRoute && (
                <Link
                  href={quickGuide.targetRoute}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-medium transition-colors"
                >
                  <span>{quickGuide.targetRouteLabel || 'Open'}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setStepsExpanded(prev => !prev)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800/70 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-300 transition-colors"
              >
                <span className="font-mono tabular-nums">
                  {doneSteps}/{quickGuide.steps.length}
                </span>
                <span>Steps</span>
                {stepsExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleGuideVisible}
                className="p-1 text-slate-500 hover:text-slate-200 rounded transition-colors"
                title="Hide Quick Guide"
                aria-label="Hide Quick Guide"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Action & Why Row */}
          <div className="mt-1.5 flex flex-col lg:flex-row lg:items-baseline gap-1 lg:gap-4 text-xs leading-relaxed">
            <p className="text-slate-200">
              <span className="font-semibold text-sky-400 mr-1.5">Next:</span>
              {quickGuide.action}
            </p>
            <p className="text-slate-400">
              <span className="font-medium text-slate-300 mr-1">Why:</span>
              {quickGuide.why}
            </p>
          </div>

          {/* Blocked Action Tip */}
          {lastBlockedTip && (
            <div className="mt-2 bg-amber-500/10 border border-amber-500/25 rounded-md px-3 py-2 flex items-start justify-between gap-3 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-slate-200 leading-relaxed">
                  <strong className="text-amber-300 font-medium">{lastBlockedTip.title}:</strong>{' '}
                  {lastBlockedTip.why}{' '}
                  <span className="text-sky-300 font-medium">Fix: {lastBlockedTip.fix}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={dismissBlockedTip}
                className="text-slate-400 hover:text-slate-200 shrink-0"
                aria-label="Dismiss blocked action tip"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Expandable Checklist */}
          {stepsExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {quickGuide.steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs ${
                    step.done
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : step.current
                        ? 'bg-sky-500/10 border-sky-500/30 text-sky-200 font-medium'
                        : 'bg-[#091120] border-slate-800 text-slate-500'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        step.current ? 'text-sky-400' : 'text-slate-600'
                      }`}
                    />
                  )}
                  <span className="truncate">
                    {index + 1}. {step.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
