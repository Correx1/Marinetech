'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Gauge, Wind, AlertTriangle, BookOpen, Grid3x3, Volume2, VolumeX, Power, Menu, X } from 'lucide-react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function TopNavigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { vesselData, connected, soundEnabled, toggleSound, systemState, stopEquipment } = useGlobalSystem();

  const criticalAlarms = vesselData?.alarms.filter(
    a => a.severity === 'critical' && !a.acknowledged
  ).length || 0;

  const warningAlarms = vesselData?.alarms.filter(
    a => a.severity === 'warning' && !a.acknowledged
  ).length || 0;

  // Count running equipment
  const runningEquipment = [
    systemState.mainEngine.status === 'running' ? 'Main Engine' : null,
    systemState.lubeOilPump.status === 'running' ? 'Lube Oil Pump' : null,
    systemState.htCoolingPump.status === 'running' ? 'HT Cooling Pump' : null,
    systemState.ltCoolingPump.status === 'running' ? 'LT Cooling Pump' : null,
    systemState.fuelOilPump.status === 'running' ? 'Fuel Oil Pump' : null,
    systemState.startingAirCompressor.status === 'running' ? 'Starting Air Compressor' : null,
    ...systemState.generators.filter(g => g.status === 'running').map(g => g.name),
    systemState.fuelTransferPump.status === 'running' ? 'Fuel Transfer Pump' : null,
    systemState.ballastPump.status === 'running' ? 'Ballast Pump' : null,
    systemState.firePump.status === 'running' ? 'Fire Pump' : null,
  ].filter(Boolean);

  const hasRunningEquipment = runningEquipment.length > 0;

  // Emergency shutdown - stop all running equipment
  const handleEmergencyShutdown = async () => {
    if (!hasRunningEquipment) return;
    const confirmed = window.confirm(
      `⚠️ EMERGENCY SHUTDOWN\n\n` +
      `This will stop ${runningEquipment.length} running equipment:\n` +
      runningEquipment.map(e => `• ${e}`).join('\n') +
      `\n\nAre you sure?`
    );
    
    if (!confirmed) return;

    toast.error('🚨 EMERGENCY SHUTDOWN - Stopping all equipment...', { 
      duration: 3000,
      icon: '🚨'
    });

    const equipmentIds = [
      'main-engine',
      'lube-oil-pump',
      'ht-cooling-pump',
      'lt-cooling-pump',
      'fuel-oil-pump',
      'starting-air-compressor',
      'fuel-transfer-pump',
      'ballast-pump',
      'fire-pump',
      'generator-1',
      'generator-2',
      'generator-3',
    ];

    for (const id of equipmentIds) {
      try {
        await stopEquipment(id);
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Failed to stop ${id}:`, error);
      }
    }

    toast.success('✅ Emergency shutdown complete - All equipment stopped', {
      duration: 5000
    });
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: Activity },
    { href: '/dashboard', label: 'Dashboard', icon: Gauge },
    { href: '/control', label: 'Control Room', icon: Activity },
    { href: '/auxiliary', label: 'Auxiliary', icon: Wind },
    { href: '/alarms', label: 'Alarms', icon: AlertTriangle },
    { href: '/manual', label: 'Manual', icon: BookOpen },
  ];

  return (
    <nav className="bg-[#0f1f3a] border-b border-[#1e3a5f] sticky top-0 z-50">
      <div className="px-4 md:px-6">
        {/* Main Navigation Bar */}
        <div className="flex items-center justify-between h-16 md:h-auto md:py-3">
          {/* Logo */}
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-8 h-8 md:w-10 md:h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 md:w-6 md:h-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-sm md:text-lg font-bold text-cyan-400">MV MARINETECH</h1>
              <p className="text-xs text-gray-400 hidden sm:block">CORR Simulator</p>
            </div>
          </div>

          {/* Desktop Navigation Links - Hidden on mobile */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'text-gray-400 hover:text-white hover:bg-[#1e3a5f]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-2 md:gap-3">
            {/* Emergency Stop - Always visible but smaller on mobile */}
            <button
              onClick={handleEmergencyShutdown}
              disabled={!hasRunningEquipment}
              className={`flex items-center gap-1.5 md:gap-2 px-2 md:px-4 py-2 rounded-lg font-bold transition-all text-xs md:text-sm ${
                hasRunningEquipment
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/50 pulse-glow'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed opacity-50'
              }`}
              title={hasRunningEquipment ? `Emergency stop ${runningEquipment.length} equipment` : 'No equipment running'}
            >
              <Power className="w-3.5 h-3.5 md:w-4 md:h-4" />
              <span className="hidden sm:inline">EMERGENCY</span>
              {hasRunningEquipment && (
                <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded">{runningEquipment.length}</span>
              )}
            </button>

            {/* Alarm Indicators - Condensed on mobile */}
            {criticalAlarms > 0 && (
              <div className="flex items-center gap-1 md:gap-2 bg-red-500/20 border border-red-500 px-1.5 md:px-2 py-1 rounded">
                <AlertTriangle className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-500" />
                <span className="text-red-500 font-bold text-xs md:text-sm">{criticalAlarms}</span>
              </div>
            )}

            {/* Mobile Menu Button - Only on mobile/tablet */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 hover:bg-[#1e3a5f] rounded-lg transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 md:w-6 md:h-6 text-cyan-400" />
              ) : (
                <Menu className="w-5 h-5 md:w-6 md:h-6 text-cyan-400" />
              )}
            </button>

            {/* Desktop-only controls */}
            <div className="hidden lg:flex items-center gap-3">
              {/* Split View */}
              <Link
                href="/split-view"
                className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg transition-colors"
                title="Split Screen View"
              >
                <Grid3x3 className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-blue-400 font-medium">Split View</span>
              </Link>

              {/* Sound Toggle */}
              <button
                onClick={toggleSound}
                className="p-2 hover:bg-[#1e3a5f] rounded-lg transition-colors"
                title={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
              >
                {soundEnabled ? (
                  <Volume2 className="w-5 h-5 text-cyan-400" />
                ) : (
                  <VolumeX className="w-5 h-5 text-gray-500" />
                )}
              </button>

              {warningAlarms > 0 && (
                <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-500 px-2 py-1 rounded">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-amber-500 font-bold text-sm">{warningAlarms}</span>
                </div>
              )}

              {/* Connection Status */}
              <div className="flex items-center gap-2 px-3 py-1 bg-[#1e3a5f] rounded-lg">
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 pulse-glow' : 'bg-red-500'}`}></div>
                <span className="text-xs text-gray-400">{connected ? 'ONLINE' : 'OFFLINE'}</span>
              </div>

              {/* Time */}
              <div className="text-right">
                <div className="text-xs text-gray-400">TIME</div>
                <div className="font-mono text-sm text-white">{format(new Date(), 'HH:mm:ss')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Menu - Collapsible */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#1e3a5f] py-4 space-y-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : 'text-gray-400 hover:text-white hover:bg-[#1e3a5f]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-base font-medium">{link.label}</span>
                </Link>
              );
            })}
            
            {/* Mobile-only controls */}
            <div className="pt-4 border-t border-[#1e3a5f] space-y-3">
              <Link
                href="/split-view"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg transition-colors"
              >
                <Grid3x3 className="w-5 h-5 text-blue-400" />
                <span className="text-base text-blue-400 font-medium">Split View</span>
              </Link>

              <button
                onClick={() => {
                  toggleSound();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#1e3a5f] rounded-lg transition-colors"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-5 h-5 text-cyan-400" />
                    <span className="text-base text-gray-300">Sound: ON</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-5 h-5 text-gray-500" />
                    <span className="text-base text-gray-300">Sound: OFF</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between px-4 py-3 bg-[#1e3a5f] rounded-lg">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500 pulse-glow' : 'bg-red-500'}`}></div>
                  <span className="text-sm text-gray-400">{connected ? 'ONLINE' : 'OFFLINE'}</span>
                </div>
                <div className="font-mono text-sm text-white">{format(new Date(), 'HH:mm:ss')}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
