'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Gauge,
  BookOpen,
  TrendingUp,
  Wind,
  AlertTriangle,
  Grid3x3,
  Zap,
  Play,
  Sliders,
} from 'lucide-react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { SCENARIO_METADATA } from '@/lib/simulation/scenarios';
import { ScenarioId } from '@/types/simulation';
import SafetyDisclaimer from '@/components/SafetyDisclaimer';

export default function Home() {
  const router = useRouter();
  const { vesselData, systemState, blackoutActive, loadScenario } = useGlobalSystem();

  const runningGens = vesselData.auxiliary.generators.filter(g => g.running);
  const totalBusKW = runningGens.reduce((sum, g) => sum + g.power, 0);
  const activeAlarmCount = vesselData.alarms.filter(a => !a.acknowledged).length;

  const handleQuickLaunch = (scenarioId: ScenarioId) => {
    loadScenario(scenarioId);
    router.push(scenarioId === 'sea-passage' ? '/dashboard' : '/control');
  };

  const modules = [
    {
      href: '/dashboard',
      title: 'Monitoring Dashboard',
      subtitle: 'Gauges, Trends & Faults',
      description:
        'Monitor propulsion dials, 3-minute telemetry charts, cylinder thermal balance, IMO compliance, and fault injection.',
      icon: TrendingUp,
    },
    {
      href: '/control',
      title: 'Engine Control Room',
      subtitle: 'Interactive Mimic & Telegraph',
      description:
        'Operate pumps, turning gear, generators, and propulsion from the live piping schematic with guided training sequences.',
      icon: Sliders,
    },
    {
      href: '/auxiliary',
      title: 'Auxiliary & Switchboard',
      subtitle: '440V Bus & Load Sharing',
      description:
        'Manage diesel generators, tie-breakers, kW bus utilization, starting air compressor, and service pumps.',
      icon: Zap,
    },
    {
      href: '/alarms',
      title: 'Alarm Management',
      subtitle: 'Active, History & ECR Log',
      description:
        'Acknowledge active alarms, silence the alarm horn, audit historical trips, and inspect chronological ECR events.',
      icon: AlertTriangle,
    },
    {
      href: '/split-view',
      title: 'Split View Console',
      subtitle: '4-Quadrant Overview',
      description:
        'Combine equipment controls, active alarms, piping mimic, and propulsion dials in a single consolidated screen.',
      icon: Grid3x3,
    },
    {
      href: '/manual',
      title: 'Operations Manual',
      subtitle: 'Specs, Thresholds & Glossary',
      description:
        'Review the MAN B&W 6S50ME-C diagram, live-synced safety thresholds, interlock rules, and troubleshooting.',
      icon: BookOpen,
    },
  ];

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero */}
        <section className="max-w-2xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#0d1729] border border-slate-800 text-[11px] font-medium uppercase tracking-wider text-sky-400">
            MAN B&amp;W 6S50ME-C &middot; 9,480 kW @ 127 RPM
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Marine Engine Room Simulator
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Practice cold-ship startups, 440V electrical load-sharing, safety interlocks, and
            emergency blackout recovery with real-time guided coaching.
          </p>
        </section>

        {/* Live Vessel Plant Overview & Quick-Launch Scenarios */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-glow" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Vessel Plant Overview
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Main Engine:{' '}
              <span className="font-mono font-medium text-slate-200">
                {systemState.mainEngine.status.toUpperCase()}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Main Engine Speed</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-50 mt-1">
                {vesselData.mainEngine.rpm.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">RPM</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Propulsion Power</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-slate-50 mt-1">
                {vesselData.mainEngine.power}{' '}
                <span className="text-xs font-normal text-slate-400">kW</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">440V Switchboard</div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  blackoutActive || runningGens.length === 0 ? 'text-rose-400' : 'text-slate-50'
                }`}
              >
                {blackoutActive || runningGens.length === 0 ? 'DEAD BUS' : `${totalBusKW} kW`}
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Unacked Alarms</div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  activeAlarmCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {activeAlarmCount}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick-Launch Training Scenarios
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SCENARIO_METADATA.map(scenario => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => handleQuickLaunch(scenario.id)}
                  className="text-left p-3.5 rounded-lg bg-[#091120] hover:bg-slate-800/70 border border-slate-800 hover:border-sky-500/40 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-100 group-hover:text-sky-400 transition-colors">
                      {scenario.label}
                    </span>
                    <Play className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{scenario.description}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Console Modules */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Console Workspaces
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map(mod => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="bg-[#0d1729] border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition-colors group"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-sky-500/10 border border-sky-500/20 rounded-lg flex items-center justify-center">
                      <Icon className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-slate-100 group-hover:text-sky-400 transition-colors">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-slate-400">{mod.subtitle}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{mod.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Guided Training Summary */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-medium text-slate-100">
              Guided Training Copilot &amp; Quick Guide
            </h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
            The Scenario Quick Guide tracks your live plant state and explains each step before you
            act. Inside the Control Room, launch the docked Training Copilot for auto-verified
            procedures.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200 mb-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                <span>Main Engine Startup</span>
              </div>
              <p className="text-xs text-slate-400">10-step guided cold-to-service verification</p>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200 mb-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                <span>Safe Shutdown</span>
              </div>
              <p className="text-xs text-slate-400">Cool-down, post-lubrication &amp; turning gear</p>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200 mb-1">
                <Gauge className="w-3.5 h-3.5 text-sky-400" />
                <span>Blackout Recovery</span>
              </div>
              <p className="text-xs text-slate-400">Restore main switchboard &amp; propulsion</p>
            </div>
          </div>
        </section>

        <SafetyDisclaimer />
      </main>
    </div>
  );
}
