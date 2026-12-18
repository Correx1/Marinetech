'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { format } from 'date-fns';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BellOff,
  CheckCircle2,
  ChevronDown,
  Circle,
  Lightbulb,
  X,
} from 'lucide-react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';

interface TopBarDropdownsProps {
  alertsOpen: boolean;
  onSetAlertsOpen: (open: boolean) => void;
}

export default function TopBarDropdowns({
  alertsOpen,
  onSetAlertsOpen,
}: TopBarDropdownsProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const {
    quickGuide,
    guideVisible,
    toggleGuideVisible,
    lastBlockedTip,
    dismissBlockedTip,
    vesselData,
    eventLog,
    hornSilenced,
    acknowledgeAlarm,
    acknowledgeAllAlarms,
    silenceHorn,
  } = useGlobalSystem();

  const unackedCount = vesselData.alarms.filter(a => !a.acknowledged).length;
  const hasCritical = vesselData.alarms.some(a => a.severity === 'critical' && !a.acknowledged);
  const totalNotifications = unackedCount + (lastBlockedTip ? 1 : 0);

  const doneSteps = quickGuide.steps.filter(s => s.done).length;
  const totalSteps = quickGuide.steps.length;
  const progressPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  // Close on outside click or Escape key
  useEffect(() => {
    if (!guideVisible && !alertsOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onSetAlertsOpen(false);
        if (guideVisible) toggleGuideVisible();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSetAlertsOpen(false);
        if (guideVisible) toggleGuideVisible();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [guideVisible, alertsOpen, toggleGuideVisible, onSetAlertsOpen]);

  const handleToggleGuide = () => {
    onSetAlertsOpen(false);
    toggleGuideVisible();
  };

  const handleToggleAlerts = () => {
    if (guideVisible) toggleGuideVisible();
    onSetAlertsOpen(!alertsOpen);
  };

  const closeAll = () => {
    onSetAlertsOpen(false);
    if (guideVisible) toggleGuideVisible();
  };

  const guideStatusDot =
    quickGuide.status === 'critical'
      ? 'bg-rose-400'
      : quickGuide.status === 'warning'
        ? 'bg-amber-400'
        : quickGuide.status === 'complete'
          ? 'bg-emerald-400'
          : 'bg-sky-400';

  const guideStatusText =
    quickGuide.status === 'critical'
      ? 'text-rose-400'
      : quickGuide.status === 'warning'
        ? 'text-amber-400'
        : quickGuide.status === 'complete'
          ? 'text-emerald-400'
          : 'text-sky-400';

  const showRouteButton =
    Boolean(quickGuide.targetRoute) && pathname !== quickGuide.targetRoute;

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5 shrink-0">
      {/* 1. Guide Dropdown Pill */}
      <button
        type="button"
        onClick={handleToggleGuide}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            guideVisible
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              : 'bg-[#0d1729] border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700'
          }`}
          aria-expanded={guideVisible}
          aria-label="Toggle Quick Guide dropdown"
          title="Scenario Quick Guide & Checklist"
        >
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${guideStatusDot}`} />
          <Lightbulb className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="hidden sm:inline">Guide</span>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {doneSteps}/{totalSteps}
          </span>
          <ChevronDown
            className={`w-3 h-3 text-slate-400 transition-transform ${guideVisible ? 'rotate-180' : ''}`}
          />
        </button>

        {/* 2. Notifications & Alerts Dropdown Pill */}
        <button
          type="button"
          onClick={handleToggleAlerts}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            alertsOpen
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              : hasCritical
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 pulse-glow'
                : totalNotifications > 0
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  : 'bg-[#0d1729] border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-700'
          }`}
          aria-expanded={alertsOpen}
          aria-label="Toggle Notifications and Alarms dropdown"
          title="Notifications, Blocked Action Tips & Alarms"
        >
          {hasCritical ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Bell className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="hidden sm:inline">Alerts</span>
          {totalNotifications > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] font-semibold tabular-nums ${
                hasCritical
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-500/25 text-amber-200'
              }`}
            >
              {totalNotifications}
            </span>
          )}
        </button>

        {/* GUIDE DROPDOWN CARD */}
        {guideVisible && (
          <div className="absolute right-0 top-full mt-2 w-[400px] max-w-[calc(100vw-1.5rem)] z-50 bg-[#0b1424] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
            {/* Header Strip */}
            <div className="px-4 py-2.5 bg-[#091120] border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${guideStatusDot}`} />
                <span className={`text-[11px] font-semibold uppercase tracking-wider truncate ${guideStatusText}`}>
                  {quickGuide.scenarioLabel} &middot; {quickGuide.badge}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {quickGuide.progressText && (
                  <span className="px-2 py-0.5 rounded bg-[#0d1729] border border-slate-800 font-mono text-[11px] tabular-nums text-slate-300">
                    {quickGuide.progressText}
                  </span>
                )}
                <button
                  type="button"
                  onClick={closeAll}
                  className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors"
                  aria-label="Close guide"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-3">
              {/* Step Title & Slim Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100 leading-snug">
                    {quickGuide.title}
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {progressPct}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      quickGuide.status === 'complete' ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Next Action & Why */}
              <div className="bg-[#070d18] border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
                <p className="text-slate-100 leading-relaxed">
                  <span className="font-semibold text-sky-400 mr-1.5">Next:</span>
                  {quickGuide.action}
                </p>
                <p className="text-slate-400 leading-relaxed">
                  <span className="font-medium text-slate-300 mr-1">Why:</span>
                  {quickGuide.why}
                </p>
              </div>

              {showRouteButton && quickGuide.targetRoute && (
                <Link
                  href={quickGuide.targetRoute}
                  onClick={closeAll}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-medium transition-colors"
                >
                  <span>Go to {quickGuide.targetRouteLabel || 'Console'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}

              {/* Straight Vertical Checklist */}
              <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                {quickGuide.steps.map((step, index) => (
                  <div
                    key={step.id}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
                      step.done
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : step.current
                          ? 'bg-sky-500/10 border-sky-500/30 text-sky-200 font-medium'
                          : 'bg-[#091120] border-slate-800/80 text-slate-500'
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
                    <span className="leading-snug">
                      {index + 1}. {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS & ALARMS DROPDOWN CARD */}
        {alertsOpen && (
          <div className="absolute right-0 top-full mt-2 w-[400px] max-w-[calc(100vw-1.5rem)] z-50 bg-[#0b1424] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
            {/* Header Strip */}
            <div className="px-4 py-2.5 bg-[#091120] border-b border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-100">
                Notifications &amp; Alarms
              </span>
              <div className="flex items-center gap-1.5">
                {!hornSilenced && unackedCount > 0 && (
                  <button
                    type="button"
                    onClick={silenceHorn}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-medium"
                  >
                    <BellOff className="w-3 h-3" />
                    <span>Silence</span>
                  </button>
                )}
                {unackedCount > 0 && (
                  <button
                    type="button"
                    onClick={acknowledgeAllAlarms}
                    className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium"
                  >
                    Ack All
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeAll}
                  className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors"
                  aria-label="Close notifications"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              {/* Blocked Action Coach */}
              {lastBlockedTip && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{lastBlockedTip.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={dismissBlockedTip}
                      className="text-slate-400 hover:text-slate-200 shrink-0"
                      aria-label="Dismiss tip"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{lastBlockedTip.why}</p>
                  <p className="text-sky-300 font-medium leading-relaxed">
                    Fix: {lastBlockedTip.fix}
                  </p>
                </div>
              )}

              {/* Active Alarms */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Active Alarms ({vesselData.alarms.length})
                </div>
                {vesselData.alarms.length === 0 ? (
                  <div className="bg-[#070d18] border border-slate-800 rounded-lg p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>All systems normal &mdash; no active alarms</span>
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-800 bg-[#070d18] border border-slate-800 rounded-lg">
                    {vesselData.alarms.map(alarm => (
                      <div key={alarm.id} className="p-2.5 flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-medium uppercase border ${
                                alarm.severity === 'critical'
                                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              }`}
                            >
                              {alarm.severity}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">{alarm.system}</span>
                          </div>
                          <p className="text-xs font-medium text-slate-100 leading-snug">
                            {alarm.message}
                          </p>
                        </div>
                        {alarm.acknowledged ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <button
                            type="button"
                            onClick={() => acknowledgeAlarm(alarm.id)}
                            className="px-2 py-1 bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-medium rounded shrink-0"
                          >
                            Ack
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent ECR Events */}
              {eventLog.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent ECR Events
                  </div>
                  <div className="space-y-1">
                    {eventLog.slice(0, 4).map(entry => (
                      <div
                        key={entry.id}
                        className="px-2.5 py-1.5 rounded-md bg-[#070d18] border border-slate-800/80 text-[11px] flex items-start gap-2"
                      >
                        <span className="font-mono text-slate-500 tabular-nums shrink-0">
                          {entry.timestamp > 0 ? format(new Date(entry.timestamp), 'HH:mm:ss') : '--:--:--'}
                        </span>
                        <span className="text-slate-300 leading-snug line-clamp-2">{entry.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href="/alarms"
                onClick={closeAll}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-sky-400 transition-colors"
              >
                <span>Open Full Alarm Console</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
  );
}

interface BlockedActionToastProps {
  alertsOpen: boolean;
  onOpenDetails: () => void;
}

export function BlockedActionToast({ alertsOpen, onOpenDetails }: BlockedActionToastProps) {
  const { lastBlockedTip, dismissBlockedTip } = useGlobalSystem();

  if (!lastBlockedTip || alertsOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl">
      <div className="bg-[#0d1729]/95 backdrop-blur border border-amber-500/45 rounded-xl px-4 py-3 shadow-2xl flex items-start justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-amber-300 leading-snug">
              {lastBlockedTip.title}
            </div>
            <div className="text-slate-200 leading-relaxed">{lastBlockedTip.fix}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDetails}
            className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-[11px] font-medium whitespace-nowrap transition-colors"
          >
            Details
          </button>
          <button
            type="button"
            onClick={dismissBlockedTip}
            className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors"
            aria-label="Dismiss blocked tip"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
