'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { ISO_14726_LEGEND, ISO_14726_SYSTEMS, Iso14726SystemId } from '@/lib/iso14726';
import { getSeverityLevel } from '@/lib/thresholds';

interface MainEngine3DProps {
  onEquipmentClick?: (equipmentId: string) => void;
  onSelectCylinder?: (index: number) => void;
  selectedCylinder?: number;
}

const CYLINDER_BORES = [
  { id: 0, x: 664, headY: 306, boreY: 416 },
  { id: 1, x: 716, headY: 284, boreY: 394 },
  { id: 2, x: 768, headY: 262, boreY: 372 },
  { id: 3, x: 820, headY: 240, boreY: 350 },
  { id: 4, x: 870, headY: 218, boreY: 330 },
  { id: 5, x: 920, headY: 196, boreY: 308 },
];

// Real MAN B&W 6-cylinder firing order: 1-5-3-6-2-4
const CYL_PHASES_DEG = [0, 240, 120, 300, 60, 180];

type CalloutStateMode = 'idle' | 'iso' | 'caution' | 'critical';

interface CalloutTheme {
  fill: string;
  stroke: string;
  leaderStroke: string;
  dot: string;
  titleColor: string;
  valueColor: string;
  subColor: string;
  badgeText: string;
  badgeColor: string;
  primaryHex: string;
  bandHex: string;
  pulse: boolean;
}

function getIsoCalloutTheme(
  isoId: Iso14726SystemId,
  mode: CalloutStateMode,
  badgeText: string,
  pulse = false
): CalloutTheme {
  const spec = ISO_14726_SYSTEMS[isoId];

  if (mode === 'critical') {
    return {
      fill: '#33101a',
      stroke: '#fb7185',
      leaderStroke: '#f43f5e',
      dot: '#fb7185',
      titleColor: '#fecdd3',
      valueColor: '#fff1f2',
      subColor: '#fda4af',
      badgeText,
      badgeColor: '#fda4af',
      primaryHex: spec.primaryHex,
      bandHex: spec.bandHex,
      pulse: true,
    };
  }

  if (mode === 'caution') {
    return {
      fill: '#2b1d08',
      stroke: '#f59e0b',
      leaderStroke: '#d97706',
      dot: '#fbbf24',
      titleColor: '#fde68a',
      valueColor: '#fffbeb',
      subColor: '#fcd34d',
      badgeText,
      badgeColor: '#fcd34d',
      primaryHex: spec.primaryHex,
      bandHex: spec.bandHex,
      pulse,
    };
  }

  if (mode === 'iso') {
    return {
      fill: spec.cardFill,
      stroke: spec.cardStroke,
      leaderStroke: spec.leaderStroke,
      dot: spec.dot,
      titleColor: spec.titleColor,
      valueColor: spec.valueColor,
      subColor: spec.subColor,
      badgeText,
      badgeColor: spec.badgeColor,
      primaryHex: spec.primaryHex,
      bandHex: spec.bandHex,
      pulse,
    };
  }

  return {
    fill: '#0b1424',
    stroke: '#1e293b',
    leaderStroke: '#334155',
    dot: '#64748b',
    titleColor: '#94a3b8',
    valueColor: '#e2e8f0',
    subColor: '#64748b',
    badgeText,
    badgeColor: '#64748b',
    primaryHex: spec.primaryHex,
    bandHex: spec.bandHex,
    pulse: false,
  };
}

function IsoPipeBadge({ x, y, primary, band }: { x: number; y: number; primary: string; band: string }) {
  return (
    <g>
      <rect x={x} y={y} width="18" height="10" rx="2" fill={primary} stroke="#070d18" strokeWidth="0.8" />
      <rect x={x + 6} y={y} width="6" height="10" fill={band} />
    </g>
  );
}

export default function MainEngine3D({
  onEquipmentClick,
  onSelectCylinder,
  selectedCylinder,
}: MainEngine3DProps) {
  const {
    systemState,
    vesselData,
    interlocks,
    activeFaults,
    operations,
    lubeOilLowDurationSec,
    overheatDurationSec,
    protectionStatus,
    startEquipment,
    stopEquipment,
  } = useGlobalSystem();

  const pistonRefs = useRef<(SVGGElement | null)[]>([]);
  const crossheadRefs = useRef<(SVGRectElement | null)[]>([]);
  const pistonRodRefs = useRef<(SVGLineElement | null)[]>([]);
  const rodRefs = useRef<(SVGLineElement | null)[]>([]);
  const crankPinRefs = useRef<(SVGCircleElement | null)[]>([]);
  const flashRefs = useRef<(SVGGElement | null)[]>([]);
  const fuelSprayRefs = useRef<(SVGPolygonElement | null)[]>([]);
  const scavengeSwirlRefs = useRef<(SVGGElement | null)[]>([]);
  const exhaustPuffRefs = useRef<(SVGCircleElement | null)[]>([]);
  const turboWheelRef = useRef<SVGGElement | null>(null);
  const flywheelRingRef = useRef<SVGCircleElement | null>(null);

  const liveRef = useRef({
    rpm: 0,
    turboRpm: 0,
    isRunning: false,
    isStarting: false,
    isBlowThrough: false,
    isTurning: false,
    isFueled: false,
    scavenge: 0,
  });

  useEffect(() => {
    liveRef.current = {
      rpm: vesselData.mainEngine.rpm,
      turboRpm: vesselData.mainEngine.turboRPM,
      isRunning: systemState.mainEngine.status === 'running',
      isStarting: systemState.mainEngine.status === 'starting',
      isBlowThrough: operations.blowThroughRemainingSec > 0,
      isTurning: systemState.turningGear.status === 'running',
      isFueled: systemState.fuelOilPump.status === 'running',
      scavenge: vesselData.mainEngine.scavengeAirPressure,
    };
  }, [
    vesselData.mainEngine.rpm,
    vesselData.mainEngine.turboRPM,
    vesselData.mainEngine.scavengeAirPressure,
    systemState.mainEngine.status,
    systemState.turningGear.status,
    systemState.fuelOilPump.status,
    operations.blowThroughRemainingSec,
  ]);

  useEffect(() => {
    let crankAngle = 0;
    let turboAngle = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const {
        rpm,
        turboRpm,
        isRunning,
        isStarting,
        isBlowThrough,
        isTurning,
        isFueled,
        scavenge,
      } = liveRef.current;

      const visualRpm =
        rpm > 0.5
          ? Math.min(60, Math.max(10, rpm * 0.55))
          : isStarting || isBlowThrough
            ? 14
            : isTurning
              ? 4
              : 0;
      crankAngle = (crankAngle + visualRpm * 6 * dt) % 360;

      const turboVisualSpeed =
        turboRpm > 50 ? Math.min(820, Math.max(110, turboRpm * 0.045)) : 0;
      turboAngle = (turboAngle + turboVisualSpeed * dt) % 360;

      CYLINDER_BORES.forEach((cyl, idx) => {
        const deg = (crankAngle + CYL_PHASES_DEG[idx]) % 360;
        const rad = (deg * Math.PI) / 180;
        const strokeOffset = (1 - Math.cos(rad)) * 10;

        pistonRefs.current[idx]?.setAttribute(
          'transform',
          `translate(0, ${strokeOffset.toFixed(2)})`
        );

        const pistonBottomY = cyl.boreY + 14 + strokeOffset;
        const crossheadY = cyl.boreY + 32 + strokeOffset;
        const crankX = cyl.x + Math.sin(rad) * 9;
        const crankY = cyl.boreY + 66 + (1 - Math.cos(rad)) * 7;

        const pRodEl = pistonRodRefs.current[idx];
        if (pRodEl) {
          pRodEl.setAttribute('y1', pistonBottomY.toFixed(2));
          pRodEl.setAttribute('y2', crossheadY.toFixed(2));
        }

        const chEl = crossheadRefs.current[idx];
        if (chEl) {
          chEl.setAttribute('y', (crossheadY - 3).toFixed(2));
        }

        const rodEl = rodRefs.current[idx];
        if (rodEl) {
          rodEl.setAttribute('y1', crossheadY.toFixed(2));
          rodEl.setAttribute('x2', crankX.toFixed(2));
          rodEl.setAttribute('y2', crankY.toFixed(2));
        }

        const cpEl = crankPinRefs.current[idx];
        if (cpEl) {
          cpEl.setAttribute('cx', crankX.toFixed(2));
          cpEl.setAttribute('cy', crankY.toFixed(2));
        }

        const firing = isRunning && isFueled && (deg >= 350 || deg <= 40);
        flashRefs.current[idx]?.setAttribute('opacity', firing ? '0.95' : '0');

        const injecting = isRunning && isFueled && (deg >= 350 || deg <= 24);
        fuelSprayRefs.current[idx]?.setAttribute('opacity', injecting ? '0.92' : '0');

        const scavenging = (isRunning || scavenge > 0.2) && deg >= 138 && deg <= 222;
        scavengeSwirlRefs.current[idx]?.setAttribute('opacity', scavenging ? '0.9' : '0');

        const exhausting = isRunning && deg >= 100 && deg <= 165;
        const puffEl = exhaustPuffRefs.current[idx];
        if (puffEl) {
          puffEl.setAttribute('opacity', exhausting ? '0.8' : '0');
          const rise = exhausting ? ((deg - 100) / 65) * 14 : 0;
          puffEl.setAttribute('cy', (cyl.headY - 10 - rise).toFixed(1));
        }
      });

      turboWheelRef.current?.setAttribute(
        'transform',
        `rotate(${turboAngle.toFixed(1)} 1058 212)`
      );

      if (flywheelRingRef.current) {
        flywheelRingRef.current.setAttribute(
          'stroke-dashoffset',
          (-crankAngle * 0.7).toFixed(1)
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggle = (equipmentId: string, status: string) => {
    if (onEquipmentClick) {
      onEquipmentClick(equipmentId);
      return;
    }
    if (status === 'running' || status === 'starting') {
      void stopEquipment(equipmentId);
    } else {
      void startEquipment(equipmentId);
    }
  };

  const handleCoolingClick = () => {
    if (systemState.htCoolingPump.status !== 'running') {
      handleToggle('ht-cooling-pump', systemState.htCoolingPump.status);
    } else if (systemState.ltCoolingPump.status !== 'running') {
      handleToggle('lt-cooling-pump', systemState.ltCoolingPump.status);
    } else {
      handleToggle('ht-cooling-pump', systemState.htCoolingPump.status);
    }
  };

  const isEngineRunning = systemState.mainEngine.status === 'running';
  const isEngineStarting = systemState.mainEngine.status === 'starting';
  const isBlowThrough = operations.blowThroughRemainingSec > 0;
  const isEngineFault =
    systemState.mainEngine.status === 'fault' || protectionStatus === 'shutdown';
  const isTurningGear = systemState.turningGear.status === 'running';
  const isHtCooling = systemState.htCoolingPump.status === 'running';
  const isLtCooling = systemState.ltCoolingPump.status === 'running';
  const isCoolingBoth = isHtCooling && isLtCooling;
  const isFuelRunning = systemState.fuelOilPump.status === 'running';
  const isMainLube = systemState.lubeOilPump.status === 'running';
  const isStbyLube = systemState.lubeOilStandbyPump.status === 'running';
  const isLubeRunning = isMainLube || isStbyLube;

  const lubePressure = vesselData.lubeOil.pressure;
  const fuelPressure = systemState.fuelOilPump.pressure || 0;
  const htTemp = vesselData.cooling.htOutletTemp;
  const airPressure = systemState.startingAirCompressor.pressure || 0;
  const exhaustTemp = vesselData.mainEngine.exhaustTemp;
  const turboRPM = vesselData.mainEngine.turboRPM;
  const scavengePressure = vesselData.mainEngine.scavengeAirPressure;
  const scavengeTemp = vesselData.mainEngine.scavengeAirTemp;

  const coolingHot = htTemp > 88 || (isEngineRunning && !isHtCooling);
  const bearingOverheat = activeFaults['main-bearing-overheat'];
  const lubeDanger = (isEngineRunning && lubePressure < 2.2) || bearingOverheat;
  const scavengeFire = activeFaults['scavenge-air-fire'] || scavengeTemp > 90;
  const co2Dumping = operations.scavengeCo2RemainingSec > 0;
  const turboSurging =
    isEngineRunning && activeFaults['turbocharger-surge'] && vesselData.mainEngine.load > 48;
  const meStopped = !isEngineRunning && !isEngineStarting;

  const lockMap = Object.fromEntries(interlocks.map(i => [i.id, i]));
  const activeLockCodes: string[] = [];
  if (systemState.mainEngine.localControl) activeLockCodes.push('LOCAL');
  if (lockMap['me-lube-oil']?.active) activeLockCodes.push('LO');
  if (lockMap['me-cooling']?.active) activeLockCodes.push('COOL');
  if (lockMap['me-starting-air']?.active) activeLockCodes.push('AIR');
  if (lockMap['me-turning-gear']?.active) activeLockCodes.push('TG');
  if (lockMap['me-fuel']?.active) activeLockCodes.push('FUEL');

  const compRunning =
    systemState.startingAirCompressor.status === 'running' ||
    systemState.startingAirCompressor.status === 'starting';
  const airEtaSec = compRunning ? Math.max(1, Math.ceil((30 - airPressure) / 0.08)) : 0;
  const airFullAuto =
    airPressure >= 29.9 && systemState.startingAirCompressor.autoMode && !compRunning;
  const lubePressurizing = (isMainLube || isStbyLube) && lubePressure < 2.5;
  const fuelPressurizing = isFuelRunning && fuelPressure < 4.0;

  // ISO 14726 Marine Callout Themes
  const exhaustTheme = getIsoCalloutTheme(
    'exhaust-gas',
    exhaustTemp > 420 ? 'critical' : isEngineRunning ? 'iso' : 'idle',
    exhaustTemp > 420 ? 'HIGH' : isEngineRunning ? 'HOT GAS' : 'COLD',
    exhaustTemp > 420
  );

  const coolingTheme = getIsoCalloutTheme(
    'fresh-water',
    coolingHot || systemState.ltCoolingPump.status === 'fault'
      ? 'critical'
      : isCoolingBoth
        ? 'iso'
        : isHtCooling || isLtCooling || operations.jacketPreheatActive
          ? 'caution'
          : 'idle',
    coolingHot
      ? 'OVERHEAT'
      : systemState.ltCoolingPump.status === 'fault'
        ? 'LT TRIP'
        : isCoolingBoth
          ? 'BOTH ON'
          : operations.jacketPreheatActive
            ? 'PRE-HEAT'
            : isHtCooling || isLtCooling
              ? '1/2 ON'
              : 'OFF',
    coolingHot || systemState.ltCoolingPump.status === 'fault'
  );

  const lubeTheme = getIsoCalloutTheme(
    'lube-oil',
    systemState.lubeOilPump.status === 'fault' || lubeDanger
      ? 'critical'
      : lubePressurizing
        ? 'caution'
        : isMainLube
          ? 'iso'
          : 'idle',
    systemState.lubeOilPump.status === 'fault'
      ? 'FAULT'
      : lubeDanger
        ? 'LOW PRESS'
        : lubePressurizing
          ? 'RAMPING'
          : isMainLube
            ? 'RUN'
            : 'OFF',
    systemState.lubeOilPump.status === 'fault' || lubeDanger
  );

  const standbyLubeTheme = getIsoCalloutTheme(
    'lube-oil',
    systemState.lubeOilStandbyPump.status === 'fault'
      ? 'critical'
      : isStbyLube
        ? 'iso'
        : 'idle',
    isStbyLube ? 'ACTIVE' : systemState.lubeOilStandbyPump.autoMode ? 'AUTO' : 'OFF',
    isStbyLube
  );

  const turningGearTheme = getIsoCalloutTheme(
    'electrical',
    isTurningGear ? 'caution' : 'idle',
    isTurningGear ? 'ENGAGED' : 'CLEAR',
    isTurningGear
  );

  const turboTheme = getIsoCalloutTheme(
    'exhaust-gas',
    turboSurging ? 'caution' : turboRPM > 50 ? 'iso' : 'idle',
    turboSurging ? 'SURGE' : turboRPM > 50 ? 'BOOST' : 'IDLE',
    turboSurging
  );

  const fuelTheme = getIsoCalloutTheme(
    'fuel-oil',
    systemState.fuelOilPump.status === 'fault'
      ? 'critical'
      : fuelPressurizing
        ? 'caution'
        : isFuelRunning
          ? 'iso'
          : 'idle',
    systemState.fuelOilPump.status === 'fault'
      ? 'FAULT'
      : fuelPressurizing
        ? 'RAMPING'
        : isFuelRunning
          ? 'RUN'
          : 'OFF',
    systemState.fuelOilPump.status === 'fault'
  );

  const scavengeTheme = getIsoCalloutTheme(
    scavengeFire ? 'fire-fighting' : co2Dumping ? 'co2-system' : 'fresh-water',
    scavengeFire ? 'critical' : co2Dumping || scavengePressure > 0.15 ? 'iso' : 'idle',
    scavengeFire ? 'BOX FIRE' : co2Dumping ? 'CO₂ FLOOD' : scavengePressure > 0.15 ? 'PRESS' : 'AMBIENT',
    scavengeFire
  );

  const startingAirTheme = getIsoCalloutTheme(
    'starting-air',
    airPressure < 25 && !compRunning ? 'critical' : compRunning || isBlowThrough || airFullAuto ? 'iso' : 'idle',
    airPressure < 25 && !compRunning
      ? 'LOW LOCK'
      : isBlowThrough
        ? 'BLOW-THR'
        : compRunning
          ? `CHRG ~${airEtaSec}s`
          : airFullAuto
            ? 'FULL'
            : 'READY',
    airPressure < 25 && !compRunning
  );

  const mainEngineTheme = getIsoCalloutTheme(
    'electrical',
    isEngineFault
      ? 'critical'
      : isEngineStarting || isBlowThrough || protectionStatus === 'slowdown' || (meStopped && activeLockCodes.length > 0)
        ? 'caution'
        : isEngineRunning
          ? 'iso'
          : 'idle',
    isEngineFault
      ? 'TRIP'
      : protectionStatus === 'slowdown'
        ? 'SLOWDOWN'
        : isEngineStarting
          ? 'AIR START'
          : isBlowThrough
            ? 'BLOW-THR'
            : isEngineRunning
              ? 'RUN'
              : activeLockCodes.length > 0
                ? `LOCK (${activeLockCodes.length})`
                : 'READY',
    isEngineFault
  );

  const engineBadge = isEngineFault
    ? 'SHUTDOWN / TRIP'
    : protectionStatus === 'slowdown'
      ? `SLOWDOWN · ${vesselData.mainEngine.rpm.toFixed(1)} RPM`
      : isEngineStarting
        ? 'AIR CRANKING'
        : isBlowThrough
          ? `AIR BLOW-THROUGH (${operations.blowThroughRemainingSec.toFixed(1)}s)`
          : isEngineRunning
            ? `RUNNING · ${vesselData.mainEngine.rpm.toFixed(1)} RPM`
            : isTurningGear
              ? 'TURNING GEAR ENGAGED'
              : 'STOPPED';

  const tripCountdownSec =
    lubeOilLowDurationSec > 0
      ? Math.max(0, 4 - lubeOilLowDurationSec)
      : overheatDurationSec > 0
        ? Math.max(0, 6 - overheatDurationSec)
        : null;

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 sm:p-3 space-y-2">
      {/* Slim Top Cylinder Selector Strip + Auto-Trip Countdown & Engine State Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CYLINDER_BORES.map((cyl, idx) => {
            const temp = vesselData.mainEngine.cylinderTemps[idx] ?? 28;
            const sev = getSeverityLevel('cylinderTemp', temp);
            const selected = selectedCylinder === idx;
            const dot =
              sev === 'critical'
                ? 'bg-rose-400'
                : sev === 'warning'
                  ? 'bg-amber-400'
                  : sev === 'caution'
                    ? 'bg-yellow-400'
                    : 'bg-emerald-400';
            return (
              <button
                key={cyl.id}
                type="button"
                onClick={() => onSelectCylinder?.(idx)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-mono tabular-nums transition-colors ${
                  selected
                    ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                    : sev === 'critical'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                      : sev === 'warning'
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                        : 'bg-[#091120] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                <span>CYL {idx + 1}</span>
                <span className="text-slate-400">{temp}°C</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {tripCountdownSec !== null && (
            <span className="px-2.5 py-1 rounded-md bg-rose-500/20 border border-rose-500/50 text-rose-200 font-mono text-[11px] font-semibold tabular-nums fault-pulse">
              AUTO-TRIP IN {tripCountdownSec.toFixed(1)}s
            </span>
          )}
          <span
            className={`px-2.5 py-1 rounded-md border font-mono text-[11px] font-semibold tracking-wide ${
              isEngineFault
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                : isEngineRunning
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : isEngineStarting || isTurningGear || isBlowThrough
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-[#091120] border-slate-800 text-slate-400'
            }`}
          >
            {engineBadge}
          </span>
        </div>
      </div>

      {/* 16:9 Interactive 3D Blueprint Stage */}
      <div className="relative w-full aspect-video bg-[#091120] rounded-xl border border-slate-800 overflow-hidden">
        <Image
          src="/images/main-engine-3d.png"
          alt="MAN B&W 6S50ME-C 3D Engine Cutaway"
          fill
          sizes="(max-width: 1280px) 100vw, 1280px"
          className="object-contain select-none pointer-events-none"
          priority
        />

        <svg
          viewBox="0 0 1600 900"
          className="absolute inset-0 w-full h-full select-none"
          style={{ fontFamily: 'var(--font-geist-mono), monospace' }}
        >
          <defs>
            <filter id="glowCyan" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glowFire" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="hotHeadGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#f97316" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="warnHeadGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="combustionGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="1" />
              <stop offset="45%" stopColor="#fb923c" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="scavengeReceiverGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.12" />
              <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id="scavengeFireGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#f97316" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {/* 1. ISO 14726 Exhaust Manifold (Black/Grey + Hot Thermal Flow) */}
          <path
            d="M 555 278 L 948 156 L 1030 170"
            fill="none"
            stroke={exhaustTemp > 420 ? '#ef4444' : isEngineRunning ? '#fb923c' : '#1e293b'}
            strokeWidth={isEngineRunning ? '14' : '7'}
            strokeLinecap="round"
            opacity={isEngineRunning ? 0.3 : 0.14}
            filter={isEngineRunning ? 'url(#glowFire)' : undefined}
          />
          <path
            d="M 555 278 L 948 156 L 1030 170"
            fill="none"
            stroke={exhaustTemp > 420 ? '#f97316' : isEngineRunning ? '#94a3b8' : '#334155'}
            strokeWidth="6"
            strokeLinecap="round"
            opacity={isEngineRunning ? 0.92 : 0.25}
            className={isEngineRunning ? 'pipe-flow-fast' : ''}
          />

          {/* Exhaust Stack Heat Plume Waves */}
          {isEngineRunning && (
            <g filter="url(#glowFire)">
              <path
                d="M 1004 162 Q 996 140 1006 118 Q 1014 96 1004 78"
                fill="none"
                stroke="#fb923c"
                strokeWidth="3"
                strokeLinecap="round"
                className="heat-rise"
              />
              <path
                d="M 1020 158 Q 1030 135 1018 112 Q 1008 90 1020 72"
                fill="none"
                stroke="#fb7185"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="heat-rise-delayed"
              />
            </g>
          )}

          {/* 2. Turbocharger Volute Ring & Surge Shockwave */}
          <g opacity={turboRPM > 50 || turboSurging ? 0.95 : 0.25}>
            <circle
              cx="1058"
              cy="212"
              r="28"
              fill={turboSurging ? '#f59e0b2a' : turboRPM > 50 ? '#0ea5e922' : 'none'}
              stroke={turboSurging ? '#f59e0b' : '#38bdf8'}
              strokeWidth={turboSurging ? '3' : '2'}
              filter="url(#glowCyan)"
              className={turboSurging ? 'fault-pulse' : ''}
            />
            <g ref={turboWheelRef}>
              <line x1="1034" y1="212" x2="1082" y2="212" stroke="#bae6fd" strokeWidth="2.4" />
              <line x1="1058" y1="188" x2="1058" y2="236" stroke="#bae6fd" strokeWidth="2.4" />
              <line x1="1041" y1="195" x2="1075" y2="229" stroke="#38bdf8" strokeWidth="2" />
              <line x1="1075" y1="195" x2="1041" y2="229" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="1058" cy="212" r="5" fill="#e0f2fe" />
            </g>
            {turboSurging && (
              <g>
                <rect x="1024" y="162" width="68" height="16" rx="4" fill="#78350f" stroke="#fbbf24" strokeWidth="1.2" />
                <text x="1058" y="173" textAnchor="middle" fill="#fef3c7" fontSize="9.5" fontWeight="700">
                  TC SURGE
                </text>
              </g>
            )}
          </g>

          {/* 3. Scavenge Receiver Box: Normal Airflow vs SCAVENGE FIRE vs CO2 FLOOD */}
          {(isEngineRunning || scavengePressure > 0.15 || scavengeFire || co2Dumping) && (
            <polygon
              points="965,342 1038,312 1038,392 678,542 620,514"
              fill={
                scavengeFire && !co2Dumping
                  ? 'url(#scavengeFireGrad)'
                  : co2Dumping
                    ? '#e2e8f055'
                    : 'url(#scavengeReceiverGrad)'
              }
              stroke={
                scavengeFire && !co2Dumping ? '#ef4444' : co2Dumping ? '#f8fafc' : '#38bdf8'
              }
              strokeWidth={scavengeFire || co2Dumping ? '2.4' : '1.5'}
              opacity={scavengeFire || co2Dumping ? 0.92 : Math.min(0.85, 0.25 + scavengePressure * 0.2)}
              filter={scavengeFire && !co2Dumping ? 'url(#glowFire)' : 'url(#glowCyan)'}
              className={scavengeFire && !co2Dumping ? 'fault-pulse' : ''}
            />
          )}

          {scavengeFire && !co2Dumping && (
            <g>
              {[740, 825, 910].map((fx, i) => (
                <path
                  key={`scav-fire-${fx}`}
                  d={`M ${fx} ${470 - i * 35} Q ${fx - 10} ${442 - i * 35} ${fx + 6} ${415 - i * 35}`}
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className={i % 2 === 0 ? 'heat-rise' : 'heat-rise-delayed'}
                />
              ))}
              <rect x="772" y="420" width="120" height="20" rx="5" fill="#7f1d1d" stroke="#f87171" strokeWidth="1.5" />
              <text x="832" y="434" textAnchor="middle" fill="#fef2f2" fontSize="10.5" fontWeight="700">
                SCAVENGE FIRE
              </text>
            </g>
          )}

          {co2Dumping && (
            <g filter="url(#glowCyan)">
              <path
                d="M 1030 355 L 700 495"
                fill="none"
                stroke="#f8fafc"
                strokeWidth="7"
                strokeLinecap="round"
                className="air-blast"
              />
              <rect x="772" y="420" width="124" height="20" rx="5" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.5" />
              <text x="834" y="434" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700">
                CO₂ DISCHARGE
              </text>
            </g>
          )}

          <path
            d="M 1066 250 L 1018 352 L 664 405"
            fill="none"
            stroke={isEngineRunning || scavengePressure > 0.15 ? '#38bdf8' : '#1e293b'}
            strokeWidth="6.5"
            strokeLinecap="round"
            opacity={
              isEngineRunning || scavengePressure > 0.15
                ? Math.min(0.95, 0.4 + scavengePressure * 0.2)
                : 0.16
            }
            className={isEngineRunning || scavengePressure > 0.15 ? 'pipe-flow-fast' : ''}
          />

          {/* 4. ISO 14726 Fresh Water Cooling Jackets (Blue RAL 5015) + Pre-Heat Glow + Overheat Steam */}
          <path
            d="M 555 435 L 555 340 L 642 308 L 936 190"
            fill="none"
            stroke={
              coolingHot
                ? '#ef4444'
                : isHtCooling
                  ? ISO_14726_SYSTEMS['fresh-water'].pipeHex
                  : operations.jacketPreheatActive
                    ? '#f59e0b'
                    : '#1e293b'
            }
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={isHtCooling || coolingHot || operations.jacketPreheatActive ? 0.88 : 0.2}
            className={
              isHtCooling || operations.jacketPreheatActive
                ? 'pipe-flow-medium'
                : coolingHot
                  ? 'fault-pulse'
                  : ''
            }
          />
          {coolingHot && (
            <g>
              {[664, 768, 870].map((cx, i) => (
                <path
                  key={`steam-${cx}`}
                  d={`M ${cx} ${292 - i * 40} Q ${cx - 8} ${270 - i * 40} ${cx + 5} ${248 - i * 40}`}
                  fill="none"
                  stroke="#fda4af"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className={i % 2 === 0 ? 'heat-rise' : 'heat-rise-delayed'}
                />
              ))}
            </g>
          )}

          {/* 5. ISO 14726 Fuel Injection Rail (Brown / Yellow RAL 8001) */}
          <path
            d="M 642 365 L 975 225"
            fill="none"
            stroke={isFuelRunning ? ISO_14726_SYSTEMS['fuel-oil'].pipeHex : '#1e293b'}
            strokeWidth="4.8"
            strokeLinecap="round"
            opacity={isFuelRunning ? 0.92 : 0.2}
            className={isFuelRunning ? 'pipe-flow-medium' : ''}
          />

          {/* 6. ISO 14726 Lube Oil Header (Orange RAL 2003) + Standby Feed */}
          <path
            d="M 505 565 L 645 642 L 995 495"
            fill="none"
            stroke={
              lubeDanger
                ? '#ef4444'
                : isLubeRunning
                  ? ISO_14726_SYSTEMS['lube-oil'].pipeHex
                  : '#1e293b'
            }
            strokeWidth="6"
            strokeLinecap="round"
            opacity={isLubeRunning || lubeDanger ? 0.9 : 0.2}
            className={isLubeRunning ? 'pipe-flow-fast' : lubeDanger ? 'fault-pulse' : ''}
          />
          {isStbyLube && (
            <path
              d="M 480 622 L 548 590 L 645 642"
              fill="none"
              stroke={ISO_14726_SYSTEMS['lube-oil'].pipeHex}
              strokeWidth="5"
              strokeLinecap="round"
              className="pipe-flow-fast"
            />
          )}

          {/* 7. ISO 14726 HP Starting Air Blast (Grey / Red) during Start OR Air Blow-Through */}
          {(isEngineStarting || isBlowThrough) && (
            <path
              d="M 976 595 L 976 310 L 650 325"
              fill="none"
              stroke={ISO_14726_SYSTEMS['starting-air'].pipeHex}
              strokeWidth="5.5"
              strokeLinecap="round"
              className="air-blast"
              filter="url(#glowCyan)"
            />
          )}

          {/* 8. Flywheel & Turning Gear Rotation Ring */}
          <circle
            ref={flywheelRingRef}
            cx="590"
            cy="668"
            r="48"
            fill="none"
            stroke={
              isTurningGear ? '#fbbf24' : isEngineRunning ? '#34d399' : isBlowThrough ? '#cbd5e1' : '#334155'
            }
            strokeWidth={isTurningGear || isEngineRunning || isBlowThrough ? '3' : '1.5'}
            strokeDasharray="12 7"
            opacity={isTurningGear || isEngineRunning || isBlowThrough ? 0.92 : 0.25}
          />
          {isTurningGear && (
            <circle
              cx="545"
              cy="686"
              r="11"
              fill="#f59e0b33"
              stroke="#fbbf24"
              strokeWidth="2.2"
              className="pulse-glow"
            />
          )}

          {bearingOverheat && (
            <g className="fault-pulse">
              <rect
                x="735"
                y="560"
                width="136"
                height="18"
                rx="4"
                fill="#7f1d1d"
                stroke="#fb7185"
                strokeWidth="1.4"
              />
              <text
                x="803"
                y="573"
                textAnchor="middle"
                fill="#fff1f2"
                fontSize="9.5"
                fontWeight="700"
              >
                OMD BEARING HOT
              </text>
            </g>
          )}

          {/* 9. 6 Articulated Isometric Cylinders */}
          {CYLINDER_BORES.map((cyl, idx) => {
            const temp = vesselData.mainEngine.cylinderTemps[idx] ?? 28;
            const sev = getSeverityLevel('cylinderTemp', temp);
            const isHot = sev === 'critical' || sev === 'warning';
            return (
              <g
                key={cyl.id}
                onClick={() => onSelectCylinder?.(idx)}
                className="cursor-pointer"
              >
                {sev !== 'normal' && (
                  <g>
                    <circle
                      cx={cyl.x}
                      cy={cyl.headY}
                      r={sev === 'critical' ? 48 : 38}
                      fill={sev === 'critical' ? 'url(#hotHeadGrad)' : 'url(#warnHeadGrad)'}
                      className={sev === 'critical' ? 'fault-pulse' : 'pulse-glow'}
                    />
                    {isHot && (
                      <>
                        <path
                          d={`M ${cyl.x - 10} ${cyl.headY - 12} Q ${cyl.x - 15} ${cyl.headY - 26} ${cyl.x - 9} ${cyl.headY - 40}`}
                          fill="none"
                          stroke={sev === 'critical' ? '#fb7185' : '#fbbf24'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="heat-rise"
                        />
                        <path
                          d={`M ${cyl.x + 8} ${cyl.headY - 10} Q ${cyl.x + 14} ${cyl.headY - 24} ${cyl.x + 7} ${cyl.headY - 38}`}
                          fill="none"
                          stroke={sev === 'critical' ? '#fdba74' : '#fde047'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          className="heat-rise-delayed"
                        />
                        <rect
                          x={cyl.x - 32}
                          y={cyl.headY - 52}
                          width="64"
                          height="16"
                          rx="4"
                          fill={sev === 'critical' ? '#881337' : '#78350f'}
                          stroke={sev === 'critical' ? '#fb7185' : '#fbbf24'}
                          strokeWidth="1.2"
                        />
                        <text
                          x={cyl.x}
                          y={cyl.headY - 41}
                          textAnchor="middle"
                          fill="#fff1f2"
                          fontSize="9"
                          fontWeight="700"
                        >
                          HOT HEAD
                        </text>
                      </>
                    )}
                  </g>
                )}

                <circle
                  ref={el => {
                    exhaustPuffRefs.current[idx] = el;
                  }}
                  cx={cyl.x}
                  cy={cyl.headY - 10}
                  r="8"
                  fill="#fb923c"
                  opacity="0"
                />

                <rect
                  x={cyl.x - 17}
                  y={cyl.boreY - 14}
                  width="34"
                  height="78"
                  rx="4"
                  fill="#07101f"
                  opacity="0.78"
                />

                <circle
                  cx={cyl.x}
                  cy={cyl.boreY + 70}
                  r="6"
                  fill={lubeDanger ? '#fb718533' : isLubeRunning ? '#fb923c22' : 'none'}
                  stroke={
                    lubeDanger
                      ? '#fb7185'
                      : isLubeRunning
                        ? ISO_14726_SYSTEMS['lube-oil'].pipeHex
                        : '#334155'
                  }
                  strokeWidth={lubeDanger ? '2.2' : '1.4'}
                  opacity={lubeDanger || isLubeRunning ? 0.9 : 0.25}
                  className={lubeDanger ? 'fault-pulse' : ''}
                />

                <line
                  ref={el => {
                    rodRefs.current[idx] = el;
                  }}
                  x1={cyl.x}
                  y1={cyl.boreY + 32}
                  x2={cyl.x}
                  y2={cyl.boreY + 66}
                  stroke="#38bdf8"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.92"
                />

                <circle
                  ref={el => {
                    crankPinRefs.current[idx] = el;
                  }}
                  cx={cyl.x}
                  cy={cyl.boreY + 66}
                  r="4"
                  fill="#bae6fd"
                  stroke="#0284c7"
                  strokeWidth="1.2"
                />

                <line
                  ref={el => {
                    pistonRodRefs.current[idx] = el;
                  }}
                  x1={cyl.x}
                  y1={cyl.boreY + 14}
                  x2={cyl.x}
                  y2={cyl.boreY + 32}
                  stroke="#bae6fd"
                  strokeWidth="2.4"
                />

                <rect
                  ref={el => {
                    crossheadRefs.current[idx] = el;
                  }}
                  x={cyl.x - 5.5}
                  y={cyl.boreY + 29}
                  width="11"
                  height="6"
                  rx="1.5"
                  fill="#0ea5e9"
                  stroke="#e0f2fe"
                  strokeWidth="1"
                />

                <g
                  ref={el => {
                    pistonRefs.current[idx] = el;
                  }}
                >
                  <ellipse
                    cx={cyl.x}
                    cy={cyl.boreY}
                    rx="13.5"
                    ry="5.5"
                    fill="#1e5f8a"
                    stroke="#7dd3fc"
                    strokeWidth="1.8"
                  />
                  <rect
                    x={cyl.x - 13.5}
                    y={cyl.boreY}
                    width="27"
                    height="15"
                    fill="#0d2c4a"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={cyl.x - 13}
                    y1={cyl.boreY + 5}
                    x2={cyl.x + 13}
                    y2={cyl.boreY + 5}
                    stroke="#bae6fd"
                    strokeWidth="1"
                    opacity="0.75"
                  />
                  <line
                    x1={cyl.x - 13}
                    y1={cyl.boreY + 10}
                    x2={cyl.x + 13}
                    y2={cyl.boreY + 10}
                    stroke="#7dd3fc"
                    strokeWidth="1"
                    opacity="0.6"
                  />
                  <ellipse
                    cx={cyl.x}
                    cy={cyl.boreY + 15}
                    rx="13.5"
                    ry="5"
                    fill="#0b223a"
                    stroke="#7dd3fc"
                    strokeWidth="1.2"
                  />
                </g>

                <polygon
                  ref={el => {
                    fuelSprayRefs.current[idx] = el;
                  }}
                  points={`${cyl.x},${cyl.boreY - 22} ${cyl.x - 9},${cyl.boreY - 4} ${cyl.x + 9},${cyl.boreY - 4}`}
                  fill="#fde047"
                  opacity="0"
                />

                <g
                  ref={el => {
                    flashRefs.current[idx] = el;
                  }}
                  opacity="0"
                  filter="url(#glowFire)"
                >
                  <ellipse
                    cx={cyl.x}
                    cy={cyl.boreY - 9}
                    rx="14"
                    ry="8"
                    fill="url(#combustionGrad)"
                  />
                  <ellipse cx={cyl.x} cy={cyl.boreY - 9} rx="6.5" ry="3.5" fill="#fefce8" />
                </g>

                <g
                  ref={el => {
                    scavengeSwirlRefs.current[idx] = el;
                  }}
                  opacity="0"
                  filter="url(#glowCyan)"
                >
                  <path
                    d={`M ${cyl.x + 15} ${cyl.boreY + 30} Q ${cyl.x + 2} ${cyl.boreY + 18} ${cyl.x - 11} ${cyl.boreY + 5}`}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${cyl.x - 14} ${cyl.boreY + 28} Q ${cyl.x} ${cyl.boreY + 15} ${cyl.x + 11} ${cyl.boreY + 2}`}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            );
          })}

          {/* ==================== LEFT MARGIN ISO 14726 CALLOUTS ==================== */}
          {/* 1. Exhaust Manifold */}
          <polyline
            points="262,125 360,125 620,245"
            fill="none"
            stroke={exhaustTheme.leaderStroke}
            strokeWidth={isEngineRunning ? '2' : '1.4'}
          />
          <circle cx="620" cy="245" r="4" fill={exhaustTheme.dot} />
          <g className={exhaustTheme.pulse ? 'fault-pulse' : ''}>
            <rect
              x="24"
              y="90"
              width="238"
              height="68"
              rx="8"
              fill={exhaustTheme.fill}
              stroke={exhaustTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="111" r="3.5" fill={exhaustTheme.dot} />
            <IsoPipeBadge x={47} y={106} primary={exhaustTheme.primaryHex} band={exhaustTheme.bandHex} />
            <text x="71" y="115" fill={exhaustTheme.titleColor} fontSize="10" fontWeight="600">
              EXHAUST MANIFOLD
            </text>
            <text
              x="250"
              y="115"
              textAnchor="end"
              fill={exhaustTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {exhaustTheme.badgeText}
            </text>
            <text x="38" y="143" fill={exhaustTheme.valueColor} fontSize="17" fontWeight="700">
              {exhaustTemp}°C
            </text>
          </g>

          {/* 2. HT / LT Cooling */}
          <polyline
            points="262,255 370,255 555,388"
            fill="none"
            stroke={coolingTheme.leaderStroke}
            strokeWidth={isHtCooling || isLtCooling || operations.jacketPreheatActive ? '2' : '1.4'}
          />
          <circle cx="555" cy="388" r="4" fill={coolingTheme.dot} />
          <g
            onClick={handleCoolingClick}
            className={`cursor-pointer ${coolingTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="218"
              width="238"
              height="74"
              rx="8"
              fill={coolingTheme.fill}
              stroke={coolingTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="239" r="3.5" fill={coolingTheme.dot} />
            <IsoPipeBadge x={47} y={234} primary={coolingTheme.primaryHex} band={coolingTheme.bandHex} />
            <text x="71" y="243" fill={coolingTheme.titleColor} fontSize="10" fontWeight="600">
              HT / LT COOLING
            </text>
            <text
              x="250"
              y="243"
              textAnchor="end"
              fill={coolingTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {coolingTheme.badgeText}
            </text>
            <text x="38" y="266" fill={coolingTheme.valueColor} fontSize="16" fontWeight="700">
              {htTemp.toFixed(1)}°C
            </text>
            <text x="38" y="282" fill={coolingTheme.subColor} fontSize="10">
              {isHtCooling && !isLtCooling
                ? 'HT ON · CLICK FOR LT'
                : !isHtCooling && isLtCooling
                  ? 'LT ON · CLICK FOR HT'
                  : isCoolingBoth
                    ? 'HT RUN · LT RUN'
                    : meStopped
                      ? 'ME LOCK · CLICK TO START'
                      : `HT ${systemState.htCoolingPump.status.toUpperCase()} · LT ${systemState.ltCoolingPump.status.toUpperCase()}`}
            </text>
          </g>

          {/* 3. Lube Oil Pump */}
          <polyline
            points="262,395 360,395 505,565"
            fill="none"
            stroke={lubeTheme.leaderStroke}
            strokeWidth={isMainLube || lubeDanger ? '2' : '1.4'}
          />
          <circle cx="505" cy="565" r="4" fill={lubeTheme.dot} />
          <g
            onClick={() => handleToggle('lube-oil-pump', systemState.lubeOilPump.status)}
            className={`cursor-pointer ${lubeTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="358"
              width="238"
              height="74"
              rx="8"
              fill={lubeTheme.fill}
              stroke={lubeTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="379" r="3.5" fill={lubeTheme.dot} />
            <IsoPipeBadge x={47} y={374} primary={lubeTheme.primaryHex} band={lubeTheme.bandHex} />
            <text x="71" y="383" fill={lubeTheme.titleColor} fontSize="10" fontWeight="600">
              LUBE OIL PUMP
            </text>
            <text
              x="250"
              y="383"
              textAnchor="end"
              fill={lubeTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {lubeTheme.badgeText}
            </text>
            <text x="38" y="406" fill={lubeTheme.valueColor} fontSize="16" fontWeight="700">
              {lubePressure.toFixed(2)} bar
            </text>
            <text x="38" y="422" fill={lubeTheme.subColor} fontSize="10">
              {lubePressurizing
                ? 'BUILDING TO 2.5 BAR...'
                : meStopped && !isMainLube && !isStbyLube
                  ? 'ME LOCK · CLICK TO START'
                  : `${systemState.lubeOilPump.status.toUpperCase()} · CLICK TO TOGGLE`}
            </text>
          </g>

          {/* 4. LO Standby Pump */}
          <polyline
            points="262,535 350,535 505,590"
            fill="none"
            stroke={standbyLubeTheme.leaderStroke}
            strokeWidth={isStbyLube ? '2' : '1.4'}
          />
          <g
            onClick={() =>
              handleToggle('lube-oil-standby-pump', systemState.lubeOilStandbyPump.status)
            }
            className={`cursor-pointer ${standbyLubeTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="498"
              width="238"
              height="74"
              rx="8"
              fill={standbyLubeTheme.fill}
              stroke={standbyLubeTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="519" r="3.5" fill={standbyLubeTheme.dot} />
            <IsoPipeBadge
              x={47}
              y={514}
              primary={standbyLubeTheme.primaryHex}
              band={standbyLubeTheme.bandHex}
            />
            <text x="71" y="523" fill={standbyLubeTheme.titleColor} fontSize="10" fontWeight="600">
              LO STANDBY PUMP
            </text>
            <text
              x="250"
              y="523"
              textAnchor="end"
              fill={standbyLubeTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {standbyLubeTheme.badgeText}
            </text>
            <text x="38" y="546" fill={standbyLubeTheme.valueColor} fontSize="15" fontWeight="700">
              {systemState.lubeOilStandbyPump.status.toUpperCase()}
            </text>
            <text x="38" y="562" fill={standbyLubeTheme.subColor} fontSize="10">
              MODE: {systemState.lubeOilStandbyPump.autoMode ? 'AUTO BACKUP' : 'MANUAL'}
            </text>
          </g>

          {/* 5. Turning Gear */}
          <polyline
            points="262,680 420,680 590,668"
            fill="none"
            stroke={turningGearTheme.leaderStroke}
            strokeWidth={isTurningGear ? '2' : '1.4'}
          />
          <circle cx="590" cy="668" r="4" fill={turningGearTheme.dot} />
          <g
            onClick={() => handleToggle('turning-gear', systemState.turningGear.status)}
            className="cursor-pointer"
          >
            <rect
              x="24"
              y="644"
              width="238"
              height="74"
              rx="8"
              fill={turningGearTheme.fill}
              stroke={turningGearTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="665" r="3.5" fill={turningGearTheme.dot} />
            <text x="48" y="669" fill={turningGearTheme.titleColor} fontSize="10" fontWeight="600">
              TURNING GEAR
            </text>
            <text
              x="250"
              y="669"
              textAnchor="end"
              fill={turningGearTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {turningGearTheme.badgeText}
            </text>
            <text x="38" y="692" fill={turningGearTheme.valueColor} fontSize="15" fontWeight="700">
              {isTurningGear ? 'ENGAGED' : 'DISENGAGED'}
            </text>
            <text x="38" y="708" fill={turningGearTheme.subColor} fontSize="10">
              {isTurningGear ? 'ME LOCKED · CLICK TO CLEAR' : 'FLYWHEEL INTERLOCK'}
            </text>
          </g>

          {/* ==================== RIGHT MARGIN ISO 14726 CALLOUTS ==================== */}
          {/* 1. Turbocharger */}
          <polyline
            points="1338,125 1230,125 1058,212"
            fill="none"
            stroke={turboTheme.leaderStroke}
            strokeWidth={turboRPM > 50 || turboSurging ? '2' : '1.4'}
          />
          <circle cx="1058" cy="212" r="4" fill={turboTheme.dot} />
          <g className={turboTheme.pulse ? 'fault-pulse' : ''}>
            <rect
              x="1338"
              y="88"
              width="238"
              height="74"
              rx="8"
              fill={turboTheme.fill}
              stroke={turboTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1352" cy="109" r="3.5" fill={turboTheme.dot} />
            <IsoPipeBadge x={1361} y={104} primary={turboTheme.primaryHex} band={turboTheme.bandHex} />
            <text x="1385" y="113" fill={turboTheme.titleColor} fontSize="10" fontWeight="600">
              TURBOCHARGER
            </text>
            <text
              x="1564"
              y="113"
              textAnchor="end"
              fill={turboTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {turboTheme.badgeText}
            </text>
            <text x="1352" y="136" fill={turboTheme.valueColor} fontSize="16" fontWeight="700">
              {turboRPM.toLocaleString()} RPM
            </text>
            <text x="1352" y="152" fill={turboTheme.subColor} fontSize="10">
              GAS TEMP: {vesselData.mainEngine.turboTemp}°C
            </text>
          </g>

          {/* 2. Fuel Oil Pump (ISO Brown RAL 8001) */}
          <polyline
            points="1338,255 1200,255 940,245"
            fill="none"
            stroke={fuelTheme.leaderStroke}
            strokeWidth={isFuelRunning ? '2' : '1.4'}
          />
          <circle cx="940" cy="245" r="4" fill={fuelTheme.dot} />
          <g
            onClick={() => handleToggle('fuel-oil-pump', systemState.fuelOilPump.status)}
            className={`cursor-pointer ${fuelTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1338"
              y="218"
              width="238"
              height="74"
              rx="8"
              fill={fuelTheme.fill}
              stroke={fuelTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1352" cy="239" r="3.5" fill={fuelTheme.dot} />
            <IsoPipeBadge x={1361} y={234} primary={fuelTheme.primaryHex} band={fuelTheme.bandHex} />
            <text x="1385" y="243" fill={fuelTheme.titleColor} fontSize="10" fontWeight="600">
              FUEL OIL PUMP
            </text>
            <text
              x="1564"
              y="243"
              textAnchor="end"
              fill={fuelTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {fuelTheme.badgeText}
            </text>
            <text x="1352" y="266" fill={fuelTheme.valueColor} fontSize="16" fontWeight="700">
              {fuelPressure.toFixed(1)} bar
            </text>
            <text x="1352" y="282" fill={fuelTheme.subColor} fontSize="10">
              {fuelPressurizing
                ? 'BUILDING TO 4.0 BAR...'
                : meStopped && !isFuelRunning
                  ? 'ME LOCK · CLICK TO START'
                  : `${systemState.fuelOilPump.status.toUpperCase()} · CLICK TO TOGGLE`}
            </text>
          </g>

          {/* 3. Scavenge Air */}
          <polyline
            points="1338,395 1210,395 1015,370"
            fill="none"
            stroke={scavengeTheme.leaderStroke}
            strokeWidth={scavengePressure > 0.15 || scavengeFire || co2Dumping ? '2' : '1.4'}
          />
          <circle cx="1015" cy="370" r="4" fill={scavengeTheme.dot} />
          <g className={scavengeTheme.pulse ? 'fault-pulse' : ''}>
            <rect
              x="1338"
              y="358"
              width="238"
              height="74"
              rx="8"
              fill={scavengeTheme.fill}
              stroke={scavengeTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1352" cy="379" r="3.5" fill={scavengeTheme.dot} />
            <IsoPipeBadge
              x={1361}
              y={374}
              primary={scavengeTheme.primaryHex}
              band={scavengeTheme.bandHex}
            />
            <text x="1385" y="383" fill={scavengeTheme.titleColor} fontSize="10" fontWeight="600">
              SCAVENGE AIR
            </text>
            <text
              x="1564"
              y="383"
              textAnchor="end"
              fill={scavengeTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {scavengeTheme.badgeText}
            </text>
            <text x="1352" y="406" fill={scavengeTheme.valueColor} fontSize="16" fontWeight="700">
              {scavengePressure.toFixed(2)} bar
            </text>
            <text x="1352" y="422" fill={scavengeTheme.subColor} fontSize="10">
              RECEIVER TEMP: {scavengeTemp}°C
            </text>
          </g>

          {/* 4. Starting Air (ISO Grey / Red HP Air) */}
          <polyline
            points="1338,535 1210,535 976,595"
            fill="none"
            stroke={startingAirTheme.leaderStroke}
            strokeWidth={compRunning || isEngineStarting || isBlowThrough ? '2' : '1.4'}
          />
          <circle cx="976" cy="595" r="4" fill={startingAirTheme.dot} />
          <g
            onClick={() =>
              handleToggle('starting-air-compressor', systemState.startingAirCompressor.status)
            }
            className={`cursor-pointer ${startingAirTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1338"
              y="498"
              width="238"
              height="74"
              rx="8"
              fill={startingAirTheme.fill}
              stroke={startingAirTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1352" cy="519" r="3.5" fill={startingAirTheme.dot} />
            <IsoPipeBadge
              x={1361}
              y={514}
              primary={startingAirTheme.primaryHex}
              band={startingAirTheme.bandHex}
            />
            <text x="1385" y="523" fill={startingAirTheme.titleColor} fontSize="10" fontWeight="600">
              STARTING AIR
            </text>
            <text
              x="1564"
              y="523"
              textAnchor="end"
              fill={startingAirTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {startingAirTheme.badgeText}
            </text>
            <text x="1352" y="546" fill={startingAirTheme.valueColor} fontSize="16" fontWeight="700">
              {airPressure.toFixed(1)} bar
            </text>
            <text x="1352" y="562" fill={startingAirTheme.subColor} fontSize="10">
              {airPressure < 25 && !compRunning
                ? 'ME LOCK · CLICK TO CHARGE'
                : compRunning
                  ? `CHARGING -> 30 BAR (~${airEtaSec}s)`
                  : airFullAuto
                    ? 'AUTO STBY · 30 BAR FULL'
                    : 'AUTO STBY · CLICK TO TOP UP'}
            </text>
          </g>

          {/* 5. Main Engine */}
          <polyline
            points="1338,680 1160,680 820,565"
            fill="none"
            stroke={mainEngineTheme.leaderStroke}
            strokeWidth={isEngineRunning || isEngineStarting ? '2.2' : '1.4'}
          />
          <circle cx="820" cy="565" r="4" fill={mainEngineTheme.dot} />
          <g
            onClick={() => handleToggle('main-engine', systemState.mainEngine.status)}
            className={`cursor-pointer ${mainEngineTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1338"
              y="636"
              width="238"
              height="90"
              rx="8"
              fill={mainEngineTheme.fill}
              stroke={mainEngineTheme.stroke}
              strokeWidth="2"
            />
            <circle cx="1352" cy="657" r="3.5" fill={mainEngineTheme.dot} />
            <text x="1364" y="661" fill={mainEngineTheme.titleColor} fontSize="10.5" fontWeight="600">
              MAIN ENGINE
            </text>
            <text
              x="1564"
              y="661"
              textAnchor="end"
              fill={mainEngineTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {mainEngineTheme.badgeText}
            </text>
            <text x="1352" y="686" fill={mainEngineTheme.valueColor} fontSize="17" fontWeight="700">
              {vesselData.mainEngine.rpm.toFixed(1)} RPM
            </text>
            <text x="1352" y="704" fill={mainEngineTheme.titleColor} fontSize="11">
              {vesselData.mainEngine.load.toFixed(0)}% &middot; {vesselData.mainEngine.power} kW
            </text>
            <text x="1352" y="719" fill={mainEngineTheme.subColor} fontSize="10">
              {protectionStatus !== 'normal'
                ? protectionStatus.toUpperCase()
                : activeFaults['fuel-rack-sticking'] && isEngineRunning
                  ? 'FAULT: GOV HUNTING'
                  : meStopped && activeLockCodes.length > 0
                    ? systemState.mainEngine.localControl
                      ? 'LOCK: LOCAL CONTROL'
                      : `LOCKS: ${activeLockCodes.join(' · ')}`
                    : meStopped
                      ? 'ALL LOCKS CLEAR · CLICK START'
                      : 'CLICK TO START / STOP'}
            </text>
          </g>
        </svg>
      </div>

      {/* ISO 14726 Marine Piping Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
            ISO 14726
          </span>
          {ISO_14726_LEGEND.map(id => {
            const spec = ISO_14726_SYSTEMS[id];
            return (
              <div
                key={id}
                title={`${spec.label} (${spec.ralCode})`}
                className="flex items-center gap-1.5 text-slate-300"
              >
                <span className="inline-flex h-2.5 w-4 rounded-sm overflow-hidden border border-slate-700">
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.primaryHex }} />
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.bandHex }} />
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.primaryHex }} />
                </span>
                <span>{spec.shortLabel}</span>
              </div>
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
          Click any system callout or cylinder to operate
        </span>
      </div>
    </div>
  );
}
