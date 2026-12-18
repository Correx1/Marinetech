'use client';

import { useEffect, useRef } from 'react';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { getSeverityLevel } from '@/lib/thresholds';

interface TwoStrokeCrossSectionProps {
  selectedCylinder: number;
  onSelectCylinder: (index: number) => void;
}

const CYL_PHASES_DEG = [0, 240, 120, 300, 60, 180];

export default function TwoStrokeCrossSection({
  selectedCylinder,
  onSelectCylinder,
}: TwoStrokeCrossSectionProps) {
  const { vesselData, systemState } = useGlobalSystem();

  const pistonGroupRef = useRef<SVGGElement | null>(null);
  const rodLineRef = useRef<SVGLineElement | null>(null);
  const crankPinRef = useRef<SVGCircleElement | null>(null);
  const crankArmRef = useRef<SVGLineElement | null>(null);
  const exhaustValveRef = useRef<SVGGElement | null>(null);
  const exhaustGasRef = useRef<SVGPathElement | null>(null);
  const flameRef = useRef<SVGEllipseElement | null>(null);
  const fuelSprayRef = useRef<SVGPathElement | null>(null);
  const scavengeLeftRef = useRef<SVGPathElement | null>(null);
  const scavengeRightRef = useRef<SVGPathElement | null>(null);
  const phaseLabelRef = useRef<SVGTextElement | null>(null);

  const liveRef = useRef({
    rpm: 0,
    isRunning: false,
    isTurning: false,
    isFueled: false,
    scavenge: 0,
    phaseOffset: 0,
  });

  useEffect(() => {
    liveRef.current = {
      rpm: vesselData.mainEngine.rpm,
      isRunning: systemState.mainEngine.status === 'running',
      isTurning: systemState.turningGear.status === 'running',
      isFueled: systemState.fuelOilPump.status === 'running',
      scavenge: vesselData.mainEngine.scavengeAirPressure,
      phaseOffset: CYL_PHASES_DEG[selectedCylinder] ?? 0,
    };
  }, [
    vesselData.mainEngine.rpm,
    vesselData.mainEngine.scavengeAirPressure,
    systemState.mainEngine.status,
    systemState.turningGear.status,
    systemState.fuelOilPump.status,
    selectedCylinder,
  ]);

  useEffect(() => {
    let angle = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { rpm, isRunning, isTurning, isFueled, scavenge, phaseOffset } = liveRef.current;

      // Visual speed capped nicely so piston cycle remains readable at 85+ RPM
      const visualRpm = rpm > 0.5 ? Math.min(48, Math.max(8, rpm * 0.45)) : isTurning ? 3 : 0;
      angle = (angle + visualRpm * 6 * dt) % 360;

      const cylAngle = (angle + phaseOffset) % 360;
      const rad = (cylAngle * Math.PI) / 180;

      // Piston travel: TDC y = 78, BDC y = 148 (stroke = 70)
      const strokeOffset = (1 - Math.cos(rad)) * 35;
      const pistonTopY = 78 + strokeOffset;
      const wristY = pistonTopY + 18;

      const crankCx = 130;
      const crankCy = 232;
      const crankRadius = 24;
      const crankX = crankCx + Math.sin(rad) * crankRadius;
      const crankY = crankCy - Math.cos(rad) * crankRadius;

      pistonGroupRef.current?.setAttribute('transform', `translate(0, ${strokeOffset.toFixed(2)})`);
      rodLineRef.current?.setAttribute('y1', wristY.toFixed(2));
      rodLineRef.current?.setAttribute('x2', crankX.toFixed(2));
      rodLineRef.current?.setAttribute('y2', crankY.toFixed(2));
      crankPinRef.current?.setAttribute('cx', crankX.toFixed(2));
      crankPinRef.current?.setAttribute('cy', crankY.toFixed(2));
      crankArmRef.current?.setAttribute('x2', crankX.toFixed(2));
      crankArmRef.current?.setAttribute('y2', crankY.toFixed(2));

      // Exhaust valve opens 110..250 deg
      const exhaustOpen = cylAngle >= 110 && cylAngle <= 250;
      const valveLift = exhaustOpen ? 7 : 0;
      exhaustValveRef.current?.setAttribute('transform', `translate(0, ${valveLift})`);
      exhaustGasRef.current?.setAttribute('opacity', exhaustOpen && isRunning ? '0.85' : '0');

      // Fuel injection & combustion flash near TDC (345..45 deg)
      const inCombustion = isRunning && isFueled && (cylAngle >= 345 || cylAngle <= 45);
      const inInjection = isRunning && isFueled && (cylAngle >= 350 || cylAngle <= 18);
      flameRef.current?.setAttribute('opacity', inCombustion ? '0.9' : '0');
      fuelSprayRef.current?.setAttribute('opacity', inInjection ? '0.9' : '0');

      // Scavenge ports uncovered near BDC (140..220 deg)
      const portsUncovered = cylAngle >= 140 && cylAngle <= 220;
      const scavOpacity = portsUncovered && (isRunning || scavenge > 0.2) ? '0.9' : '0.12';
      scavengeLeftRef.current?.setAttribute('opacity', scavOpacity);
      scavengeRightRef.current?.setAttribute('opacity', scavOpacity);

      // Stroke label
      let phaseText = 'IDLE';
      if (visualRpm > 0) {
        if (cylAngle < 95) phaseText = isRunning && isFueled ? 'POWER EXPANSION' : 'EXPANSION';
        else if (cylAngle < 140) phaseText = 'EXHAUST BLOWDOWN';
        else if (cylAngle <= 220) phaseText = 'UNIFLOW SCAVENGING';
        else phaseText = 'COMPRESSION';
      }
      if (phaseLabelRef.current) {
        phaseLabelRef.current.textContent = phaseText;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const cylTemp = vesselData.mainEngine.cylinderTemps[selectedCylinder] ?? 28;
  const severity = getSeverityLevel('cylinderTemp', cylTemp);
  const htTemp = vesselData.cooling.htOutletTemp;
  const htHot = htTemp > 88 || (systemState.mainEngine.status === 'running' && systemState.htCoolingPump.status !== 'running');

  const headColor =
    severity === 'critical'
      ? '#fb7185'
      : severity === 'warning'
        ? '#f59e0b'
        : severity === 'caution'
          ? '#fbbf24'
          : '#38bdf8';

  return (
    <div className="bg-[#091120] border border-slate-800 rounded-xl p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            2-Stroke Uniflow Cycle &mdash; CYL {selectedCylinder + 1}
          </h4>
          <p className="text-[11px] font-mono text-slate-400 tabular-nums">
            Head: <span style={{ color: headColor }}>{cylTemp}°C</span> &middot; Scav:{' '}
            {vesselData.mainEngine.scavengeAirPressure.toFixed(2)} bar
          </p>
        </div>
      </div>

      {/* Cylinder Selector */}
      <div className="grid grid-cols-6 gap-1">
        {vesselData.mainEngine.cylinderTemps.map((temp, idx) => {
          const sev = getSeverityLevel('cylinderTemp', temp);
          const active = idx === selectedCylinder;
          const dotColor =
            sev === 'critical'
              ? 'bg-rose-400'
              : sev === 'warning'
                ? 'bg-amber-400'
                : sev === 'caution'
                  ? 'bg-yellow-400'
                  : 'bg-emerald-400';
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectCylinder(idx)}
              className={`px-1.5 py-1 rounded text-[11px] font-mono border transition-colors ${
                active
                  ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                  : 'bg-[#0d1729] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-center gap-1">
                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                <span>C{idx + 1}</span>
              </div>
              <div className="text-[10px] tabular-nums">{temp}°</div>
            </button>
          );
        })}
      </div>

      {/* Live Animated SVG Cross-Section */}
      <svg
        viewBox="0 0 260 280"
        className="w-full max-w-[260px] mx-auto block select-none"
        style={{ fontFamily: 'var(--font-geist-mono), monospace' }}
      >
        <rect x="4" y="4" width="252" height="272" rx="8" fill="#070d18" stroke="#1e293b" />

        {/* Cooling Water Jackets (Left & Right walls) */}
        <rect
          x="64"
          y="58"
          width="14"
          height="112"
          rx="2"
          fill={htHot ? 'rgba(251, 113, 133, 0.25)' : 'rgba(56, 189, 248, 0.16)'}
          stroke={htHot ? '#fb7185' : '#38bdf8'}
          strokeWidth="1"
        />
        <rect
          x="182"
          y="58"
          width="14"
          height="112"
          rx="2"
          fill={htHot ? 'rgba(251, 113, 133, 0.25)' : 'rgba(56, 189, 248, 0.16)'}
          stroke={htHot ? '#fb7185' : '#38bdf8'}
          strokeWidth="1"
        />

        {/* Cylinder Liner Bore */}
        <rect x="80" y="54" width="100" height="128" fill="#091120" stroke="#475569" strokeWidth="2" />

        {/* Hot Cylinder Head Glow */}
        <rect
          x="78"
          y="36"
          width="104"
          height="18"
          rx="3"
          fill={severity === 'normal' ? '#1e293b' : `${headColor}33`}
          stroke={headColor}
          strokeWidth="1.5"
        />

        {/* Exhaust Valve & Gas Path */}
        <path
          ref={exhaustGasRef}
          d="M 130 54 L 130 22 L 195 22"
          fill="none"
          stroke="#fb7185"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0"
          className="pipe-flow-fast"
        />
        <g ref={exhaustValveRef}>
          <line x1="130" y1="26" x2="130" y2="54" stroke="#cbd5e1" strokeWidth="2.5" />
          <polygon points="116,54 144,54 136,50 124,50" fill="#cbd5e1" />
        </g>

        {/* Fuel Injector & Combustion Flame */}
        <path
          ref={fuelSprayRef}
          d="M 102 52 L 116 70 M 158 52 L 144 70"
          stroke="#fbbf24"
          strokeWidth="2"
          strokeDasharray="3 2"
          opacity="0"
        />
        <ellipse
          ref={flameRef}
          cx="130"
          cy="66"
          rx="32"
          ry="11"
          fill="rgba(251, 146, 60, 0.7)"
          stroke="#fbbf24"
          strokeWidth="1.5"
          opacity="0"
        />

        {/* Scavenge Air Ports (Bottom of Liner) */}
        <rect x="74" y="156" width="8" height="14" fill="#070d18" stroke="#38bdf8" strokeWidth="1" />
        <rect x="178" y="156" width="8" height="14" fill="#070d18" stroke="#38bdf8" strokeWidth="1" />
        <path
          ref={scavengeLeftRef}
          d="M 48 163 L 84 163 Q 108 150 116 112"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="pipe-flow-fast"
          opacity="0.12"
        />
        <path
          ref={scavengeRightRef}
          d="M 212 163 L 176 163 Q 152 150 144 112"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="pipe-flow-fast"
          opacity="0.12"
        />

        {/* Reciprocating Piston */}
        <g ref={pistonGroupRef}>
          <rect x="83" y="78" width="94" height="30" rx="2" fill="#0f2342" stroke="#38bdf8" strokeWidth="2" />
          <line x1="84" y1="85" x2="176" y2="85" stroke="#7dd3fc" strokeWidth="1.2" />
          <line x1="84" y1="91" x2="176" y2="91" stroke="#7dd3fc" strokeWidth="1.2" />
          <circle cx="130" cy="98" r="3.5" fill="#94a3b8" />
        </g>

        {/* Connecting Rod & Crankshaft */}
        <line
          ref={rodLineRef}
          x1="130"
          y1="96"
          x2="130"
          y2="208"
          stroke="#7dd3fc"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="130" cy="232" r="28" fill="none" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="3 3" />
        <line
          ref={crankArmRef}
          x1="130"
          y1="232"
          x2="130"
          y2="208"
          stroke="#38bdf8"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="130" cy="232" r="4" fill="#94a3b8" />
        <circle ref={crankPinRef} cx="130" cy="208" r="4.5" fill="#38bdf8" />

        {/* Live Phase Caption */}
        <text
          ref={phaseLabelRef}
          x="130"
          y="269"
          textAnchor="middle"
          fill="#38bdf8"
          fontSize="9.5"
          fontWeight="600"
        >
          IDLE
        </text>
      </svg>
    </div>
  );
}
