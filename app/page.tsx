'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Play } from 'lucide-react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { SCENARIO_METADATA } from '@/lib/simulation/scenarios';
import { ScenarioId } from '@/types/simulation';
import SafetyDisclaimer from '@/components/SafetyDisclaimer';

export default function Home() {
  const router = useRouter();
  const { vesselData, blackoutActive, loadScenario } = useGlobalSystem();

  const runningGens = vesselData.auxiliary.generators.filter(g => g.running);
  const totalBusKW = runningGens.reduce((sum, g) => sum + g.power, 0);
  const activeAlarmCount = vesselData.alarms.filter(a => !a.acknowledged).length;

  const handleQuickLaunch = (scenarioId: ScenarioId) => {
    loadScenario(scenarioId);
    router.push(scenarioId === 'emergency-blackout' ? '/auxiliary' : '/control');
  };

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Clean Hero */}
        <section className="text-center space-y-4">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#0d1729] border border-slate-800 text-[11px] font-medium uppercase tracking-wider text-sky-400">
            MAN B&amp;W 6S50ME-C
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            MV MARINETECH Simulator
          </h1>
          <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Interactive 3D marine engine room trainer for propulsion startups, 440V load sharing,
            safety interlocks, and emergency blackout recovery.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/control"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium transition-colors"
            >
              <span>Enter 3D Engine Room</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auxiliary"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-200 text-sm font-medium transition-colors"
            >
              <span>Auxiliary Switchboard</span>
            </Link>
          </div>
        </section>

        {/* Live Vessel Status Bar */}
        <section className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Main Engine</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-50 mt-0.5">
                {vesselData.mainEngine.rpm.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">RPM</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Propulsion Power</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-50 mt-0.5">
                {vesselData.mainEngine.power}{' '}
                <span className="text-xs font-normal text-slate-400">kW</span>
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">440V Bus</div>
              <div
                className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
                  blackoutActive || runningGens.length === 0 ? 'text-rose-400' : 'text-slate-50'
                }`}
              >
                {blackoutActive || runningGens.length === 0 ? 'DEAD BUS' : `${totalBusKW} kW`}
              </div>
            </div>
            <div className="bg-[#091120] border border-slate-800 rounded-lg p-3.5">
              <div className="text-xs text-slate-400">Active Alarms</div>
              <div
                className={`text-xl font-semibold font-mono tabular-nums mt-0.5 ${
                  activeAlarmCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {activeAlarmCount}
              </div>
            </div>
          </div>
        </section>

        {/* Start a Training Scenario */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Start a Training Scenario
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SCENARIO_METADATA.map(scenario => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleQuickLaunch(scenario.id)}
                className="text-left p-4 rounded-xl bg-[#0d1729] hover:bg-slate-800/60 border border-slate-800 hover:border-sky-500/40 transition-colors group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-100 group-hover:text-sky-400 transition-colors">
                    {scenario.label}
                  </span>
                  <Play className="w-3.5 h-3.5 text-sky-400" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{scenario.description}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Compact Quick Links Footer Strip */}
        <section className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs">
          <Link
            href="/dashboard"
            className="px-3.5 py-2 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
          >
            Full Dashboard
          </Link>
          <Link
            href="/alarms"
            className="px-3.5 py-2 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
          >
            Alarm Log
          </Link>
          <Link
            href="/split-view"
            className="px-3.5 py-2 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
          >
            4-Quadrant Split View
          </Link>
          <Link
            href="/manual"
            className="px-3.5 py-2 rounded-lg bg-[#0d1729] hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
          >
            Operations Manual
          </Link>
        </section>

        <SafetyDisclaimer />
      </main>
    </div>
  );
}
