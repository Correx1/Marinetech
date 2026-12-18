'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { ISO_14726_LEGEND, ISO_14726_SYSTEMS } from '@/lib/iso14726';
import { Droplets, Flame, RotateCw, Trash2 } from 'lucide-react';

interface FuelCardTheme {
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

function getFuelCardTheme(
  active: boolean,
  badgeText: string,
  state: 'iso' | 'caution' | 'critical' | 'idle' = active ? 'iso' : 'idle',
  isSludge = false
): FuelCardTheme {
  const spec = isSludge ? ISO_14726_SYSTEMS['exhaust-gas'] : ISO_14726_SYSTEMS['fuel-oil'];

  if (state === 'critical') {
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

  if (state === 'caution') {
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
      pulse: false,
    };
  }

  if (state === 'iso' || active) {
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
      pulse: false,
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

export default function FuelOilPlant3D() {
  const {
    systemState,
    fuelSystem,
    startEquipment,
    stopEquipment,
    triggerDesludge,
    togglePurifierHeater,
    drainSludgeTank,
  } = useGlobalSystem();

  const purifierRotorRef = useRef<SVGGElement | null>(null);
  const liveSpeedRef = useRef(0);

  const purifier = systemState.hfoPurifier;
  const transfer = systemState.fuelTransferPump;
  const supply = systemState.fuelOilPump;
  const meRunning = systemState.mainEngine.status === 'running';

  useEffect(() => {
    liveSpeedRef.current = purifier.speed || 0;
  }, [purifier.speed]);

  useEffect(() => {
    let angle = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const spd = liveSpeedRef.current;
      const visualDegPerSec = spd > 40 ? Math.min(900, Math.max(80, spd * 0.125)) : 0;
      angle = (angle + visualDegPerSec * dt) % 360;
      purifierRotorRef.current?.setAttribute('transform', `rotate(${angle.toFixed(1)} 885 425)`);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggle = (id: string, status: string) => {
    if (status === 'running' || status === 'starting') {
      void stopEquipment(id);
    } else {
      void startEquipment(id);
    }
  };

  const transferRunning = transfer.status === 'running';
  const purifierRunning = purifier.status === 'running';
  const purifierSpinning = (purifier.speed || 0) > 100;
  const purifierFeeding =
    purifierRunning &&
    (purifier.speed || 0) >= 6500 &&
    fuelSystem.desludgeRemainingSec <= 0 &&
    fuelSystem.settlingTankPct > 3 &&
    fuelSystem.serviceTankPct < 96;
  const desludging = fuelSystem.desludgeRemainingSec > 0;
  const supplyRunning = supply.status === 'running';

  const bunkerM3 = Math.round((fuelSystem.bunkerTankPct / 100) * 400);
  const settlingM3 = Math.round(((fuelSystem.settlingTankPct / 100) * 40) * 10) / 10;
  const serviceM3 = Math.round(((fuelSystem.serviceTankPct / 100) * 30) * 10) / 10;
  const sludgeM3 = Math.round(((fuelSystem.sludgeTankPct / 100) * 10) * 10) / 10;

  // Callout themes (ISO 14726 Brown/Yellow Fuel Oil & Black/Grey Sludge)
  const transferTheme = getFuelCardTheme(
    transferRunning,
    transfer.status === 'fault'
      ? 'FAULT'
      : transferRunning
        ? 'TRANSFERRING'
        : transfer.status === 'starting'
          ? 'STARTING'
          : 'OFF',
    transfer.status === 'fault' ? 'critical' : transferRunning ? 'iso' : transfer.status === 'starting' ? 'caution' : 'idle'
  );

  const bunkerTheme = getFuelCardTheme(
    true,
    fuelSystem.bunkerTankPct < 15 ? 'LOW' : '400 m³ DB',
    fuelSystem.bunkerTankPct < 15 ? 'caution' : 'iso'
  );

  const settlingTheme = getFuelCardTheme(
    transferRunning || purifierFeeding,
    fuelSystem.settlingTankPct < 15 ? 'LOW' : transferRunning ? 'FILLING' : '40 m³',
    fuelSystem.settlingTankPct < 15 ? 'caution' : 'iso'
  );

  const sludgeTheme = getFuelCardTheme(
    desludging || fuelSystem.sludgeTankPct > 85,
    desludging ? 'SHOOTING' : fuelSystem.sludgeTankPct > 85 ? 'HIGH' : '10 m³',
    fuelSystem.sludgeTankPct > 85 ? 'critical' : desludging ? 'caution' : 'idle',
    true
  );

  const purifierTheme = getFuelCardTheme(
    purifierRunning || purifierSpinning,
    purifier.status === 'fault'
      ? 'TRIPPED'
      : desludging
        ? 'DESLUDGE'
        : purifierFeeding
          ? 'PURIFYING'
          : purifierRunning
            ? 'SPIN-UP'
            : purifier.status === 'standby'
              ? 'STANDBY'
              : 'OFF',
    purifier.status === 'fault'
      ? 'critical'
      : desludging || (purifierRunning && !purifierFeeding)
        ? 'caution'
        : purifierFeeding
          ? 'iso'
          : 'idle'
  );

  const serviceTheme = getFuelCardTheme(
    purifierFeeding || supplyRunning || fuelSystem.serviceTankPct < 20,
    fuelSystem.serviceTankPct < 8
      ? 'CRIT LOW'
      : fuelSystem.serviceTankPct < 20
        ? 'LOW'
        : purifierFeeding
          ? 'FILLING'
          : '30 m³ DAY',
    fuelSystem.serviceTankPct < 8
      ? 'critical'
      : fuelSystem.serviceTankPct < 20
        ? 'caution'
        : 'iso'
  );

  const supplyTheme = getFuelCardTheme(
    supplyRunning,
    supply.status === 'fault' ? 'FAULT' : supplyRunning ? 'SUPPLYING' : 'OFF',
    supply.status === 'fault' ? 'critical' : supplyRunning ? 'iso' : 'idle'
  );

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 sm:p-3 space-y-2.5">
      {/* Slim Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-200">
            3D HFO Fuel Transfer &amp; Centrifugal Purification System
          </span>
          <span className="px-2 py-0.5 rounded bg-[#091120] border border-slate-800 font-mono text-[11px] text-amber-300 tabular-nums">
            Viscometer: {fuelSystem.viscometerCst.toFixed(1)} cSt
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          Click Transfer Pump, HFO Purifier, Supply Pump, or Sludge Tank to operate
        </span>
      </div>

      {/* 16:9 Interactive 3D Blueprint Stage */}
      <div className="relative w-full aspect-video bg-[#091120] rounded-xl border border-slate-800 overflow-hidden">
        <Image
          src="/images/fuel-oil-system-3d.png"
          alt="Marine Fuel Oil Transfer and HFO Purifier 3D Blueprint"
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
            <filter id="fuelGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. Live Tank Level Cutaway Overlays */}
          {/* Bunker Storage Tank (x=445..520 bottom=745 maxH=105) */}
          <rect x="445" y="640" width="75" height="105" rx="4" fill="#07101f" opacity="0.55" />
          <rect
            x="447"
            y={745 - Math.max(4, (fuelSystem.bunkerTankPct / 100) * 103)}
            width="71"
            height={Math.max(4, (fuelSystem.bunkerTankPct / 100) * 103)}
            rx="2"
            fill="#b45309"
            opacity="0.72"
          />

          {/* HFO Settling Tank (x=610..692 bottom=415 maxH=205) */}
          <rect x="610" y="210" width="82" height="205" rx="4" fill="#07101f" opacity="0.48" />
          <rect
            x="612"
            y={415 - Math.max(4, (fuelSystem.settlingTankPct / 100) * 202)}
            width="78"
            height={Math.max(4, (fuelSystem.settlingTankPct / 100) * 202)}
            rx="2"
            fill="#d97706"
            opacity="0.65"
          />

          {/* HFO Service Tank (x=1042..1130 bottom=430 maxH=205) */}
          <rect x="1042" y="225" width="88" height="205" rx="4" fill="#07101f" opacity="0.48" />
          <rect
            x="1044"
            y={430 - Math.max(4, (fuelSystem.serviceTankPct / 100) * 202)}
            width="84"
            height={Math.max(4, (fuelSystem.serviceTankPct / 100) * 202)}
            rx="2"
            fill="#f59e0b"
            opacity="0.68"
          />

          {/* Sludge Tank (x=838..912 bottom=758 maxH=55) */}
          <rect x="838" y="703" width="74" height="55" rx="3" fill="#07101f" opacity="0.55" />
          <rect
            x="840"
            y={758 - Math.max(3, (fuelSystem.sludgeTankPct / 100) * 52)}
            width="70"
            height={Math.max(3, (fuelSystem.sludgeTankPct / 100) * 52)}
            rx="2"
            fill={fuelSystem.sludgeTankPct > 85 ? '#ef4444' : '#64748b'}
            opacity="0.75"
          />

          {/* 2. ISO 14726 Fuel Piping Flow Streams */}
          {/* Bunker -> Transfer Pump -> Settling Tank */}
          <path
            d="M 555 615 L 615 585 L 490 465"
            fill="none"
            stroke={transferRunning ? ISO_14726_SYSTEMS['fuel-oil'].pipeHex : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={transferRunning ? 0.92 : 0.18}
            className={transferRunning ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 475 430 L 560 400 L 560 205 L 595 190"
            fill="none"
            stroke={transferRunning ? ISO_14726_SYSTEMS['fuel-oil'].pipeHex : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={transferRunning ? 0.92 : 0.18}
            className={transferRunning ? 'pipe-flow-fast' : ''}
          />

          {/* Settling Tank -> Heater -> HFO Purifier */}
          <path
            d="M 710 175 L 820 120 L 820 220 L 885 265 L 885 335"
            fill="none"
            stroke={
              purifierFeeding
                ? '#f59e0b'
                : fuelSystem.purifierHeaterActive
                  ? '#b45309'
                  : '#1e293b'
            }
            strokeWidth="5"
            strokeLinecap="round"
            opacity={purifierFeeding ? 0.95 : fuelSystem.purifierHeaterActive ? 0.45 : 0.18}
            className={purifierFeeding ? 'pipe-flow-fast' : ''}
          />

          {/* HFO Purifier Clean Fuel -> Service (Day) Tank */}
          <path
            d="M 935 390 L 995 360 L 995 215 L 1030 200"
            fill="none"
            stroke={purifierFeeding ? '#facc15' : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={purifierFeeding ? 0.95 : 0.18}
            className={purifierFeeding ? 'pipe-flow-fast' : ''}
            filter={purifierFeeding ? 'url(#fuelGlow)' : undefined}
          />

          {/* Purifier Desludge Shoot -> Sludge Tank */}
          <path
            d="M 845 505 L 810 535 L 810 615 L 860 650"
            fill="none"
            stroke={desludging ? '#fb923c' : '#1e293b'}
            strokeWidth={desludging ? '7' : '4.5'}
            strokeLinecap="round"
            opacity={desludging ? 0.95 : 0.18}
            className={desludging ? 'pipe-flow-fast' : ''}
            filter={desludging ? 'url(#fuelGlow)' : undefined}
          />

          {/* Service Tank -> Fuel Supply Pumps -> Main Engine */}
          <path
            d="M 1045 455 L 1045 510 L 1165 555"
            fill="none"
            stroke={supplyRunning ? '#f59e0b' : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={supplyRunning ? 0.9 : 0.18}
            className={supplyRunning ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 1190 610 L 1300 570"
            fill="none"
            stroke={supplyRunning && meRunning ? '#facc15' : supplyRunning ? '#d97706' : '#1e293b'}
            strokeWidth="6"
            strokeLinecap="round"
            opacity={supplyRunning ? 0.95 : 0.18}
            className={supplyRunning ? 'pipe-flow-fast' : ''}
          />

          {/* 3. Centrifugal HFO Purifier Spinning Disc-Stack Bowl */}
          <g opacity={purifierSpinning || purifierRunning ? 0.95 : 0.25}>
            <circle
              cx="885"
              cy="425"
              r="34"
              fill={desludging ? '#fb923c28' : '#f59e0b1a'}
              stroke={desludging ? '#fb923c' : '#facc15'}
              strokeWidth="2.2"
              filter="url(#fuelGlow)"
            />
            <g ref={purifierRotorRef}>
              <line x1="857" y1="425" x2="913" y2="425" stroke="#fde047" strokeWidth="2.4" />
              <line x1="885" y1="397" x2="885" y2="453" stroke="#fde047" strokeWidth="2.4" />
              <line x1="865" y1="405" x2="905" y2="445" stroke="#f59e0b" strokeWidth="2" />
              <line x1="905" y1="405" x2="865" y2="445" stroke="#f59e0b" strokeWidth="2" />
              <circle cx="885" cy="425" r="6" fill="#fef08a" />
            </g>
            {desludging && (
              <g className="fault-pulse">
                <rect x="822" y="362" width="126" height="17" rx="4" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.2" />
                <text x="885" y="374" textAnchor="middle" fill="#fff7ed" fontSize="9.5" fontWeight="700">
                  DESLUDGE SHOOT
                </text>
              </g>
            )}
          </g>

          {/* ==================== LEFT MARGIN CALLOUTS ==================== */}
          {/* 1. HFO Settling Tank */}
          <polyline
            points="268,145 450,145 610,275"
            fill="none"
            stroke={settlingTheme.leaderStroke}
            strokeWidth="1.8"
          />
          <circle cx="610" cy="275" r="4" fill={settlingTheme.dot} />
          <g>
            <rect
              x="24"
              y="104"
              width="244"
              height="78"
              rx="8"
              fill={settlingTheme.fill}
              stroke={settlingTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="125" r="3.5" fill={settlingTheme.dot} />
            <IsoPipeBadge x={47} y={120} primary={settlingTheme.primaryHex} band={settlingTheme.bandHex} />
            <text x="71" y="129" fill={settlingTheme.titleColor} fontSize="10" fontWeight="600">
              HFO SETTLING TANK
            </text>
            <text
              x="256"
              y="129"
              textAnchor="end"
              fill={settlingTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {settlingTheme.badgeText}
            </text>
            <text x="38" y="152" fill={settlingTheme.valueColor} fontSize="16" fontWeight="700">
              {fuelSystem.settlingTankPct.toFixed(1)}% &middot; {settlingM3} m³
            </text>
            <text x="38" y="170" fill={settlingTheme.subColor} fontSize="10">
              TEMP: {fuelSystem.settlingTempC.toFixed(1)}°C &middot; STEAM COIL
            </text>
          </g>

          {/* 2. Fuel Transfer Pump */}
          <polyline
            points="268,405 360,405 450,445"
            fill="none"
            stroke={transferTheme.leaderStroke}
            strokeWidth={transferRunning ? '2' : '1.4'}
          />
          <circle cx="450" cy="445" r="4" fill={transferTheme.dot} />
          <g
            onClick={() => handleToggle('fuel-transfer-pump', transfer.status)}
            className={`cursor-pointer ${transferTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="366"
              width="244"
              height="78"
              rx="8"
              fill={transferTheme.fill}
              stroke={transferTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="387" r="3.5" fill={transferTheme.dot} />
            <IsoPipeBadge x={47} y={382} primary={transferTheme.primaryHex} band={transferTheme.bandHex} />
            <text x="71" y="391" fill={transferTheme.titleColor} fontSize="10" fontWeight="600">
              FUEL TRANSFER PUMP
            </text>
            <text
              x="256"
              y="391"
              textAnchor="end"
              fill={transferTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {transferTheme.badgeText}
            </text>
            <text x="38" y="414" fill={transferTheme.valueColor} fontSize="15" fontWeight="700">
              {transferRunning ? `${(transfer.flow || 0).toFixed(0)} m³/h` : transfer.status.toUpperCase()}
            </text>
            <text x="38" y="432" fill={transferTheme.subColor} fontSize="10">
              BUNKER -&gt; SETTLING · CLICK
            </text>
          </g>

          {/* 3. Bunker Double-Bottom Tank */}
          <polyline
            points="268,665 360,665 445,675"
            fill="none"
            stroke={bunkerTheme.leaderStroke}
            strokeWidth="1.8"
          />
          <circle cx="445" cy="675" r="4" fill={bunkerTheme.dot} />
          <g>
            <rect
              x="24"
              y="626"
              width="244"
              height="78"
              rx="8"
              fill={bunkerTheme.fill}
              stroke={bunkerTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="647" r="3.5" fill={bunkerTheme.dot} />
            <IsoPipeBadge x={47} y={642} primary={bunkerTheme.primaryHex} band={bunkerTheme.bandHex} />
            <text x="71" y="651" fill={bunkerTheme.titleColor} fontSize="10" fontWeight="600">
              BUNKER STORAGE
            </text>
            <text
              x="256"
              y="651"
              textAnchor="end"
              fill={bunkerTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {bunkerTheme.badgeText}
            </text>
            <text x="38" y="674" fill={bunkerTheme.valueColor} fontSize="16" fontWeight="700">
              {fuelSystem.bunkerTankPct.toFixed(1)}% &middot; {bunkerM3} m³
            </text>
            <text x="38" y="692" fill={bunkerTheme.subColor} fontSize="10">
              DOUBLE-BOTTOM MAIN TANK
            </text>
          </g>

          {/* ==================== RIGHT MARGIN CALLOUTS ==================== */}
          {/* 1. HFO Service (Day) Tank */}
          <polyline
            points="1332,145 1210,145 1130,275"
            fill="none"
            stroke={serviceTheme.leaderStroke}
            strokeWidth="1.8"
          />
          <circle cx="1130" cy="275" r="4" fill={serviceTheme.dot} />
          <g className={serviceTheme.pulse ? 'fault-pulse' : ''}>
            <rect
              x="1332"
              y="104"
              width="244"
              height="78"
              rx="8"
              fill={serviceTheme.fill}
              stroke={serviceTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="125" r="3.5" fill={serviceTheme.dot} />
            <IsoPipeBadge x={1355} y={120} primary={serviceTheme.primaryHex} band={serviceTheme.bandHex} />
            <text x="1379" y="129" fill={serviceTheme.titleColor} fontSize="10" fontWeight="600">
              HFO SERVICE TANK
            </text>
            <text
              x="1564"
              y="129"
              textAnchor="end"
              fill={serviceTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {serviceTheme.badgeText}
            </text>
            <text x="1346" y="152" fill={serviceTheme.valueColor} fontSize="16" fontWeight="700">
              {fuelSystem.serviceTankPct.toFixed(1)}% &middot; {serviceM3} m³
            </text>
            <text x="1346" y="170" fill={serviceTheme.subColor} fontSize="10">
              {fuelSystem.serviceTempC.toFixed(1)}°C · FEEDS ME SUPPLY
            </text>
          </g>

          {/* 2. HFO Purifier (Separator) */}
          <polyline
            points="1332,330 1080,425 920,425"
            fill="none"
            stroke={purifierTheme.leaderStroke}
            strokeWidth={purifierRunning ? '2' : '1.4'}
          />
          <circle cx="920" cy="425" r="4" fill={purifierTheme.dot} />
          <g
            onClick={() => handleToggle('hfo-purifier', purifier.status)}
            className={`cursor-pointer ${purifierTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="286"
              width="244"
              height="86"
              rx="8"
              fill={purifierTheme.fill}
              stroke={purifierTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="307" r="3.5" fill={purifierTheme.dot} />
            <IsoPipeBadge x={1355} y={302} primary={purifierTheme.primaryHex} band={purifierTheme.bandHex} />
            <text x="1379" y="311" fill={purifierTheme.titleColor} fontSize="10" fontWeight="600">
              HFO PURIFIER
            </text>
            <text
              x="1564"
              y="311"
              textAnchor="end"
              fill={purifierTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {purifierTheme.badgeText}
            </text>
            <text x="1346" y="335" fill={purifierTheme.valueColor} fontSize="15" fontWeight="700">
              {(purifier.speed || 0).toLocaleString()} RPM &middot; {(purifier.flow || 0).toFixed(1)} m³/h
            </text>
            <text x="1346" y="352" fill={purifierTheme.titleColor} fontSize="10">
              HEATER: {fuelSystem.purifierHeaterTempC.toFixed(0)}°C
            </text>
            <text x="1346" y="365" fill={purifierTheme.subColor} fontSize="9.5">
              CLICK TO START / STOP
            </text>
          </g>

          {/* 3. Fuel Supply / Booster Pump -> Main Engine */}
          <polyline
            points="1332,535 1230,535 1175,580"
            fill="none"
            stroke={supplyTheme.leaderStroke}
            strokeWidth={supplyRunning ? '2' : '1.4'}
          />
          <circle cx="1175" cy="580" r="4" fill={supplyTheme.dot} />
          <g
            onClick={() => handleToggle('fuel-oil-pump', supply.status)}
            className={`cursor-pointer ${supplyTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="496"
              width="244"
              height="78"
              rx="8"
              fill={supplyTheme.fill}
              stroke={supplyTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="517" r="3.5" fill={supplyTheme.dot} />
            <IsoPipeBadge x={1355} y={512} primary={supplyTheme.primaryHex} band={supplyTheme.bandHex} />
            <text x="1379" y="521" fill={supplyTheme.titleColor} fontSize="10" fontWeight="600">
              ME FUEL SUPPLY PUMP
            </text>
            <text
              x="1564"
              y="521"
              textAnchor="end"
              fill={supplyTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {supplyTheme.badgeText}
            </text>
            <text x="1346" y="544" fill={supplyTheme.valueColor} fontSize="15" fontWeight="700">
              {(supply.pressure || 0).toFixed(1)} bar
            </text>
            <text x="1346" y="562" fill={supplyTheme.subColor} fontSize="10">
              {meRunning ? 'FEEDING MAIN ENGINE' : 'CLICK TO TOGGLE'}
            </text>
          </g>

          {/* 4. Sludge Tank */}
          <polyline
            points="1332,715 1120,715 915,725"
            fill="none"
            stroke={sludgeTheme.leaderStroke}
            strokeWidth="1.6"
          />
          <circle cx="915" cy="725" r="4" fill={sludgeTheme.dot} />
          <g
            onClick={drainSludgeTank}
            className={`cursor-pointer ${sludgeTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="676"
              width="244"
              height="78"
              rx="8"
              fill={sludgeTheme.fill}
              stroke={sludgeTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="697" r="3.5" fill={sludgeTheme.dot} />
            <IsoPipeBadge x={1355} y={692} primary={sludgeTheme.primaryHex} band={sludgeTheme.bandHex} />
            <text x="1379" y="701" fill={sludgeTheme.titleColor} fontSize="10" fontWeight="600">
              SLUDGE TANK
            </text>
            <text
              x="1564"
              y="701"
              textAnchor="end"
              fill={sludgeTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {sludgeTheme.badgeText}
            </text>
            <text x="1346" y="724" fill={sludgeTheme.valueColor} fontSize="15" fontWeight="700">
              {fuelSystem.sludgeTankPct.toFixed(0)}% &middot; {sludgeM3} m³
            </text>
            <text x="1346" y="742" fill={sludgeTheme.subColor} fontSize="10">
              CLICK TO DRAIN SLUDGE
            </text>
          </g>
        </svg>
      </div>

      {/* Slim Purifier Controls + ISO 14726 Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerDesludge}
            disabled={!purifierRunning || desludging}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              desludging
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : !purifierRunning
                  ? 'bg-[#091120] border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-[#091120] border-amber-500/40 text-amber-300 hover:bg-amber-500/15'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${desludging ? 'animate-spin' : ''}`} />
            <span>
              {desludging
                ? `Desludging (${fuelSystem.desludgeRemainingSec.toFixed(1)}s)`
                : `Manual Desludge (Next ${Math.ceil(fuelSystem.desludgeCooldownSec)}s)`}
            </span>
          </button>

          <button
            type="button"
            onClick={togglePurifierHeater}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
              fuelSystem.purifierHeaterActive
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                : 'bg-[#091120] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Purifier Heater: {fuelSystem.purifierHeaterActive ? 'ON (98°C)' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={drainSludgeTank}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-[#091120] border-slate-700 hover:border-slate-500 text-slate-200 font-medium transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Drain Sludge ({fuelSystem.sludgeTankPct.toFixed(0)}%)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
          <Droplets className="w-3.5 h-3.5 text-amber-400" />
          {ISO_14726_LEGEND.slice(0, 5).map(id => {
            const spec = ISO_14726_SYSTEMS[id];
            return (
              <div
                key={id}
                title={`${spec.label} (${spec.ralCode})`}
                className="flex items-center gap-1 text-slate-400"
              >
                <span className="inline-flex h-2 w-3.5 rounded-sm overflow-hidden border border-slate-700">
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.primaryHex }} />
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.bandHex }} />
                  <span className="w-1/3 h-full" style={{ backgroundColor: spec.primaryHex }} />
                </span>
                <span>{spec.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
