'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Wind,
  BookOpen,
  Grid3x3,
  Volume2,
  VolumeX,
  Power,
  Menu,
  X,
  Play,
  Pause,
  FastForward,
  BellOff,
  GraduationCap,
  Lightbulb,
} from 'lucide-react';
import { EDUCATION_CARD_LIST } from '@/lib/simulation/educationCards';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { useClock } from '@/hooks/useClock';
import { SCENARIO_METADATA } from '@/lib/simulation/scenarios';
import { ScenarioId, SimSpeed } from '@/types/simulation';
import TopBarDropdowns, { BlockedActionToast } from '@/components/layout/TopBarDropdowns';

const SPEED_OPTIONS: SimSpeed[] = [1, 2, 5, 10];

export default function TopNavigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [estopModalOpen, setEstopModalOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const clock = useClock();

  const {
    currentScenario,
    guideVisible,
    toggleGuideVisible,
    vesselData,
    connected,
    paused,
    simSpeed,
    soundEnabled,
    hornSilenced,
    toggleSound,
    silenceHorn,
    systemState,
    emergencyStop,
    togglePaused,
    setSimSpeed,
    loadScenario,
    activeEducationCard,
    masteredQuizIds,
    openEducationCard,
  } = useGlobalSystem();

  const unackedCount = vesselData.alarms.filter(a => !a.acknowledged).length;
  const showSilenceButton = !hornSilenced && unackedCount > 0;

  const runningEquipment = [
    systemState.mainEngine.status === 'running' ? 'Main Engine' : null,
    systemState.lubeOilPump.status === 'running' ? 'Lube Oil Pump' : null,
    systemState.lubeOilStandbyPump.status === 'running' ? 'Lube Oil Standby Pump' : null,
    systemState.htCoolingPump.status === 'running' ? 'HT Cooling Pump' : null,
    systemState.ltCoolingPump.status === 'running' ? 'LT Cooling Pump' : null,
    systemState.fuelOilPump.status === 'running' ? 'Fuel Oil Pump' : null,
    systemState.startingAirCompressor.status === 'running' ? 'Starting Air Compressor' : null,
    systemState.turningGear.status === 'running' ? 'Turning Gear' : null,
    ...systemState.generators.filter(g => g.status === 'running').map(g => g.name),
    systemState.fuelTransferPump.status === 'running' ? 'Fuel Transfer Pump' : null,
    systemState.hfoPurifier.status === 'running' ? 'HFO Purifier' : null,
    systemState.ballastPump.status === 'running' ? 'Ballast Pump' : null,
    systemState.firePump.status === 'running' ? 'Fire Pump' : null,
  ].filter(Boolean) as string[];

  const hasRunningEquipment = runningEquipment.length > 0;

  const handleConfirmEmergencyStop = () => {
    emergencyStop();
    setEstopModalOpen(false);
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(simSpeed);
    const nextSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSimSpeed(nextSpeed);
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: Activity },
    { href: '/control', label: 'Main Engine', icon: Activity },
    { href: '/auxiliary', label: 'Auxiliary', icon: Wind },
    { href: '/split-view', label: 'Split View', icon: Grid3x3 },
    { href: '/manual', label: 'Manual', icon: BookOpen },
  ];

  const statusDot = !connected
    ? 'bg-rose-400'
    : paused
      ? 'bg-amber-400'
      : 'bg-emerald-400 pulse-glow';

  return (
    <>
      <nav className="bg-[#0a1220]/95 backdrop-blur border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Brand + Primary Nav */}
            <div className="flex items-center gap-3 xl:gap-5 min-w-0">
              <Link href="/" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
                <div className="w-8 h-8 bg-sky-500/10 border border-sky-500/25 rounded-lg flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4 text-sky-400" />
                </div>
                <div className="leading-none">
                  <div className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
                    MV MARINETECH
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 hidden xl:block whitespace-nowrap">
                    6S50ME-C Simulator
                  </div>
                </div>
              </Link>

              <div className="hidden lg:flex items-center gap-1">
                {navLinks.map(link => {
                  const Icon = link.icon;
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Guide & Notifications Dropdown Cards */}
              <TopBarDropdowns alertsOpen={alertsOpen} onSetAlertsOpen={setAlertsOpen} />

              {/* Unified Simulation Pill */}
              <div className="hidden lg:flex items-center bg-[#0d1729] border border-slate-800 rounded-lg overflow-hidden shrink-0">
                <div className="flex items-center gap-1.5 px-2.5 border-r border-slate-800">
                  <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                  <select
                    aria-label="Scenario preset"
                    value={currentScenario}
                    onChange={e => loadScenario(e.target.value as ScenarioId)}
                    className="bg-transparent text-xs font-medium text-slate-200 py-1.5 pr-1 focus:outline-none cursor-pointer"
                    title="Switch training scenario"
                  >
                    {SCENARIO_METADATA.map(s => (
                      <option key={s.id} value={s.id} className="bg-[#0d1729] text-slate-100">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={togglePaused}
                  className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-sky-400 transition-colors"
                  title={paused ? 'Resume simulation' : 'Pause simulation'}
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={handleCycleSpeed}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs font-mono font-medium tabular-nums text-sky-400 hover:bg-slate-800 border-l border-slate-800 transition-colors"
                  title="Cycle simulation speed (1x / 2x / 5x / 10x)"
                >
                  <FastForward className="w-3 h-3" />
                  <span>{simSpeed}x</span>
                </button>
              </div>

              {/* Quiet Audio, Learning & Horn Controls */}
              <div className="hidden lg:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEducationCard()}
                  className="relative p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
                  title={`Chief Engineer Troubleshooting & Debrief (${masteredQuizIds.length}/${EDUCATION_CARD_LIST.length} mastered)`}
                  aria-label="Open Troubleshooting and Education Cards"
                >
                  <GraduationCap
                    className={`w-4 h-4 ${
                      activeEducationCard ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  {activeEducationCard && (
                    <span
                      className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full pulse-glow ${
                        activeEducationCard.phase === 'active'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleSound}
                  className="relative p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
                  title={soundEnabled ? 'Mute engine room audio' : 'Enable engine room audio'}
                  aria-label="Toggle audio"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-sky-400" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                  {soundEnabled && !paused && hasRunningEquipment && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  )}
                </button>

                {showSilenceButton && (
                  <button
                    type="button"
                    onClick={silenceHorn}
                    className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 hover:bg-amber-500/25 transition-colors"
                    title="Silence alarm horn"
                    aria-label="Silence alarm horn"
                  >
                    <BellOff className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Restrained E-Stop */}
              <button
                type="button"
                onClick={() => hasRunningEquipment && setEstopModalOpen(true)}
                disabled={!hasRunningEquipment}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  hasRunningEquipment
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-300'
                    : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                }`}
                title={
                  hasRunningEquipment
                    ? `Emergency stop ${runningEquipment.length} active unit(s)`
                    : 'No machinery running'
                }
              >
                <Power className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">E-Stop</span>
                {hasRunningEquipment && (
                  <span className="font-mono text-[11px] tabular-nums text-rose-200">
                    {runningEquipment.length}
                  </span>
                )}
              </button>

              {/* UTC / Sim Clock */}
              <div className="hidden 2xl:block font-mono text-xs tabular-nums text-slate-400 pl-1 whitespace-nowrap shrink-0">
                {clock}
              </div>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(prev => !prev)}
                className="lg:hidden p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-800 py-3 space-y-1.5">
              {navLinks.map(link => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-500/15 text-sky-400 border border-sky-500/25'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{link.label}</span>
                    </span>
                  </Link>
                );
              })}

              <div className="pt-3 mt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Scenario preset mobile"
                    value={currentScenario}
                    onChange={e => {
                      loadScenario(e.target.value as ScenarioId);
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 bg-[#0d1729] text-xs text-slate-200 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    {SCENARIO_METADATA.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={togglePaused}
                    className="p-2 bg-[#0d1729] border border-slate-800 rounded-lg text-slate-200"
                  >
                    {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleCycleSpeed}
                    className="px-3 py-2 bg-[#0d1729] border border-slate-800 rounded-lg text-xs font-mono text-sky-400"
                  >
                    {simSpeed}x
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleGuideVisible();
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-[#0d1729] border border-slate-800 rounded-lg text-xs text-slate-200"
                  >
                    <Lightbulb className="w-4 h-4 text-sky-400" />
                    <span>Guide: {guideVisible ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleSound();
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-[#0d1729] border border-slate-800 rounded-lg text-xs text-slate-200"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-sky-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-500" />
                    )}
                    <span>Audio: {soundEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Viewport-Fixed Blocked Action Toast (outside backdrop-blur nav) */}
      <BlockedActionToast
        alertsOpen={alertsOpen}
        onOpenDetails={() => {
          if (guideVisible) toggleGuideVisible();
          setAlertsOpen(true);
        }}
      />

      {/* Emergency Stop Confirmation Modal */}
      {estopModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0d1729] border border-rose-500/40 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <Power className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-100">Emergency Shutdown</h2>
                <p className="text-xs text-slate-400">
                  Immediate hard trip of all running machinery
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 mb-3">
              This will immediately halt {runningEquipment.length} active unit(s) without cool-down:
            </p>

            <ul className="bg-[#091120] border border-slate-800 rounded-lg p-3 mb-5 max-h-40 overflow-y-auto space-y-1.5 text-xs text-slate-300">
              {runningEquipment.map(name => (
                <li key={name} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  <span>{name}</span>
                </li>
              ))}
            </ul>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEstopModalOpen(false)}
                className="flex-1 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmEmergencyStop}
                className="flex-1 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors"
              >
                Execute Stop
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
