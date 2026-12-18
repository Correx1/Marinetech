'use client';

import Image from 'next/image';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { ISO_14726_LEGEND, ISO_14726_SYSTEMS, Iso14726SystemId } from '@/lib/iso14726';

interface AuxiliaryPlant3DProps {
  onEquipmentClick?: (equipmentId: string) => void;
}

interface AuxCardTheme {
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

function getIsoAuxTheme(
  status: string,
  isoId: Iso14726SystemId,
  customBadge?: string,
  forceCritical = false
): AuxCardTheme {
  const spec = ISO_14726_SYSTEMS[isoId];

  const badgeText =
    customBadge ??
    (status === 'fault'
      ? 'FAULT'
      : status === 'running'
        ? 'ONLINE'
        : status === 'starting'
          ? 'START'
          : status === 'stopping'
            ? 'STOPPING'
            : status === 'standby'
              ? 'STBY'
              : 'OFF');

  if (status === 'fault' || forceCritical) {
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

  if (status === 'starting' || status === 'stopping') {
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

  if (status === 'running' || status === 'standby') {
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

export default function AuxiliaryPlant3D({ onEquipmentClick }: AuxiliaryPlant3DProps) {
  const { systemState, vesselData, blackoutActive, startEquipment, stopEquipment } =
    useGlobalSystem();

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

  const gens = systemState.generators;
  const genTele = vesselData.auxiliary.generators;
  const runningGens = genTele.filter(g => g.running);
  const busEnergized = runningGens.length > 0;
  const totalDemandKW = runningGens.reduce((sum, g) => sum + g.power, 0);
  const availableKW = runningGens.length * 750;
  const busVoltage = busEnergized ? runningGens[0].voltage : 0;
  const busFreq = busEnergized ? runningGens[0].frequency : 0;

  const airComp = systemState.startingAirCompressor;
  const airPressure = airComp.pressure || 0;
  const airCompRunning = airComp.status === 'running' || airComp.status === 'starting';
  const airEtaSec = airCompRunning ? Math.max(1, Math.ceil((30 - airPressure) / 0.08)) : 0;
  const airFullAuto = airPressure >= 29.9 && airComp.autoMode && airComp.status === 'standby';
  const fuelTx = systemState.fuelTransferPump;
  const ballast = systemState.ballastPump;
  const fire = systemState.firePump;

  const switchboardTheme = getIsoAuxTheme(
    busEnergized ? 'running' : blackoutActive ? 'fault' : 'stopped',
    'electrical',
    busEnergized ? 'LIVE' : 'DEAD BUS',
    blackoutActive && !busEnergized
  );
  const gen1Theme = getIsoAuxTheme(gens[0].status, 'electrical');
  const gen2Theme = getIsoAuxTheme(gens[1].status, 'electrical');
  const gen3Theme = getIsoAuxTheme(gens[2].status, 'electrical');
  const airCompTheme = getIsoAuxTheme(
    airComp.status,
    'starting-air',
    airPressure < 25 && !airCompRunning
      ? 'LOW AIR'
      : airCompRunning
        ? `CHRG ~${airEtaSec}s`
        : airFullAuto
          ? 'FULL · STBY'
          : undefined,
    airPressure < 25 && !airCompRunning
  );
  const fuelTxTheme = getIsoAuxTheme(fuelTx.status, 'fuel-oil');
  const ballastTheme = getIsoAuxTheme(ballast.status, 'ballast-water');
  const fireTheme = getIsoAuxTheme(fire.status, 'fire-fighting');

  const genPositions = [
    { cx: 656, cy: 460, status: gens[0].status },
    { cx: 832, cy: 387, status: gens[1].status },
    { cx: 1008, cy: 324, status: gens[2].status },
  ];

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-2.5 sm:p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          3D Auxiliary Power &amp; ISO 14726 Pump Plant
        </span>
        <span className="text-[11px] font-mono text-slate-400">
          Click any generator, compressor, or pump card to operate
        </span>
      </div>

      <div className="relative w-full aspect-video bg-[#091120] rounded-xl border border-slate-800 overflow-hidden">
        <Image
          src="/images/auxiliary-plant-3d.png"
          alt="Marine Auxiliary Power and Pump Plant 3D Blueprint"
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
            <filter id="auxGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. Overhead 440V Main Busbars + Energized Halo */}
          {busEnergized && (
            <line
              x1="448"
              y1="150"
              x2="832"
              y2="90"
              stroke="#38bdf8"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.28"
              filter="url(#auxGlow)"
            />
          )}
          <line
            x1="448"
            y1="150"
            x2="832"
            y2="90"
            stroke={busEnergized ? '#38bdf8' : blackoutActive ? '#fb7185' : '#334155'}
            strokeWidth={busEnergized ? '6' : '4'}
            strokeLinecap="round"
            opacity={busEnergized ? 0.92 : blackoutActive ? 0.85 : 0.25}
            className={busEnergized ? 'pipe-flow-fast' : blackoutActive ? 'fault-pulse' : ''}
          />

          {/* 2. Running Alternator Rotor Rings */}
          {genPositions.map((gp, idx) =>
            gp.status === 'running' ? (
              <g key={`gen-ring-${idx}`} filter="url(#auxGlow)">
                <circle
                  cx={gp.cx}
                  cy={gp.cy}
                  r="34"
                  fill="#10b98118"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeDasharray="10 6"
                  className="pipe-flow-fast"
                />
              </g>
            ) : null
          )}

          {/* 3. Generator Cable Trays -> Main Switchboard */}
          <path
            d="M 656 460 L 656 310 L 600 265"
            fill="none"
            stroke={gens[0]?.status === 'running' ? '#34d399' : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={gens[0]?.status === 'running' ? 0.88 : 0.18}
            className={gens[0]?.status === 'running' ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 832 387 L 832 260 L 725 225"
            fill="none"
            stroke={gens[1]?.status === 'running' ? '#34d399' : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={gens[1]?.status === 'running' ? 0.88 : 0.18}
            className={gens[1]?.status === 'running' ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 1008 324 L 1008 215 L 820 205"
            fill="none"
            stroke={gens[2]?.status === 'running' ? '#34d399' : '#1e293b'}
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity={gens[2]?.status === 'running' ? 0.88 : 0.18}
            className={gens[2]?.status === 'running' ? 'pipe-flow-fast' : ''}
          />

          {/* 4. ISO 14726 Pump Discharge Pipe Flows */}
          <path
            d="M 448 657 L 480 570"
            fill="none"
            stroke={
              airCompRunning ? ISO_14726_SYSTEMS['starting-air'].pipeHex : '#1e293b'
            }
            strokeWidth="5"
            strokeLinecap="round"
            opacity={airCompRunning ? 0.9 : 0.15}
            className={airCompRunning ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 816 666 L 915 612"
            fill="none"
            stroke={
              fuelTx.status === 'running' ? ISO_14726_SYSTEMS['fuel-oil'].pipeHex : '#1e293b'
            }
            strokeWidth="5"
            strokeLinecap="round"
            opacity={fuelTx.status === 'running' ? 0.92 : 0.15}
            className={fuelTx.status === 'running' ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 1024 594 L 1110 546"
            fill="none"
            stroke={
              ballast.status === 'running'
                ? ISO_14726_SYSTEMS['ballast-water'].pipeHex
                : '#1e293b'
            }
            strokeWidth="5"
            strokeLinecap="round"
            opacity={ballast.status === 'running' ? 0.92 : 0.15}
            className={ballast.status === 'running' ? 'pipe-flow-fast' : ''}
          />
          <path
            d="M 1200 522 L 1280 475"
            fill="none"
            stroke={
              fire.status === 'running'
                ? ISO_14726_SYSTEMS['fire-fighting'].pipeHex
                : '#1e293b'
            }
            strokeWidth="5"
            strokeLinecap="round"
            opacity={fire.status === 'running' ? 0.92 : 0.15}
            className={fire.status === 'running' ? 'pipe-flow-fast' : ''}
          />

          {/* ==================== LEFT MARGIN ISO 14726 CALLOUTS ==================== */}
          {/* Main Switchboard */}
          <polyline
            points="268,140 365,140 480,190"
            fill="none"
            stroke={switchboardTheme.leaderStroke}
            strokeWidth={busEnergized || blackoutActive ? '2' : '1.4'}
          />
          <circle cx="480" cy="190" r="4" fill={switchboardTheme.dot} />
          <g className={switchboardTheme.pulse ? 'fault-pulse' : ''}>
            <rect
              x="24"
              y="92"
              width="244"
              height="92"
              rx="8"
              fill={switchboardTheme.fill}
              stroke={switchboardTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="113" r="3.5" fill={switchboardTheme.dot} />
            <text x="50" y="117" fill={switchboardTheme.titleColor} fontSize="10.5" fontWeight="600">
              440V SWITCHBOARD
            </text>
            <text
              x="256"
              y="117"
              textAnchor="end"
              fill={switchboardTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {switchboardTheme.badgeText}
            </text>
            <text x="38" y="142" fill={switchboardTheme.valueColor} fontSize="16" fontWeight="700">
              {busEnergized ? `${busVoltage.toFixed(0)}V · ${busFreq.toFixed(1)}Hz` : 'DEAD BUS'}
            </text>
            <text x="38" y="162" fill={switchboardTheme.titleColor} fontSize="10.5">
              LOAD: {totalDemandKW} / {availableKW} kW
            </text>
            <text x="38" y="176" fill={switchboardTheme.subColor} fontSize="10">
              {busEnergized ? `${runningGens.length} GENERATOR(S) ONLINE` : 'BLACKOUT'}
            </text>
          </g>

          {/* Generator 1 */}
          <polyline
            points="268,395 450,395 656,460"
            fill="none"
            stroke={gen1Theme.leaderStroke}
            strokeWidth={gens[0].status === 'running' ? '2' : '1.4'}
          />
          <circle cx="656" cy="460" r="4" fill={gen1Theme.dot} />
          <g
            onClick={() => handleToggle('generator-1', gens[0].status)}
            className={`cursor-pointer ${gen1Theme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="355"
              width="244"
              height="78"
              rx="8"
              fill={gen1Theme.fill}
              stroke={gen1Theme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="376" r="3.5" fill={gen1Theme.dot} />
            <text x="50" y="380" fill={gen1Theme.titleColor} fontSize="10.5" fontWeight="600">
              GENERATOR 1
            </text>
            <text
              x="256"
              y="380"
              textAnchor="end"
              fill={gen1Theme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {gen1Theme.badgeText}
            </text>
            <text x="38" y="403" fill={gen1Theme.valueColor} fontSize="15" fontWeight="700">
              {genTele[0]?.running
                ? `${genTele[0].power} kW (${genTele[0].load.toFixed(0)}%)`
                : gens[0].status.toUpperCase()}
            </text>
            <text x="38" y="421" fill={gen1Theme.subColor} fontSize="10">
              CLICK TO TOGGLE
            </text>
          </g>

          {/* Starting Air Compressor (ISO Grey / Red HP Air) */}
          <polyline
            points="268,615 350,615 448,657"
            fill="none"
            stroke={airCompTheme.leaderStroke}
            strokeWidth={airCompRunning ? '2' : '1.4'}
          />
          <circle cx="448" cy="657" r="4" fill={airCompTheme.dot} />
          <g
            onClick={() => handleToggle('starting-air-compressor', airComp.status)}
            className={`cursor-pointer ${airCompTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="576"
              width="244"
              height="78"
              rx="8"
              fill={airCompTheme.fill}
              stroke={airCompTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="597" r="3.5" fill={airCompTheme.dot} />
            <IsoPipeBadge x={47} y={592} primary={airCompTheme.primaryHex} band={airCompTheme.bandHex} />
            <text x="71" y="601" fill={airCompTheme.titleColor} fontSize="10" fontWeight="600">
              STARTING AIR COMP
            </text>
            <text
              x="256"
              y="601"
              textAnchor="end"
              fill={airCompTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {airCompTheme.badgeText}
            </text>
            <text x="38" y="624" fill={airCompTheme.valueColor} fontSize="15" fontWeight="700">
              {airPressure.toFixed(1)} bar
            </text>
            <text x="38" y="642" fill={airCompTheme.subColor} fontSize="10">
              {airCompRunning
                ? `CHARGING -> 30 BAR (~${airEtaSec}s)`
                : airFullAuto
                  ? 'AUTO CUTOUT @ 30 BAR'
                  : `${airComp.status.toUpperCase()} · ${airComp.autoMode ? 'AUTO' : 'MAN'}`}
            </text>
          </g>

          {/* Fuel Transfer Pump (ISO Brown RAL 8001) */}
          <polyline
            points="268,750 610,750 816,666"
            fill="none"
            stroke={fuelTxTheme.leaderStroke}
            strokeWidth={fuelTx.status === 'running' ? '2' : '1.4'}
          />
          <circle cx="816" cy="666" r="4" fill={fuelTxTheme.dot} />
          <g
            onClick={() => handleToggle('fuel-transfer-pump', fuelTx.status)}
            className={`cursor-pointer ${fuelTxTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="24"
              y="710"
              width="244"
              height="78"
              rx="8"
              fill={fuelTxTheme.fill}
              stroke={fuelTxTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="38" cy="731" r="3.5" fill={fuelTxTheme.dot} />
            <IsoPipeBadge x={47} y={726} primary={fuelTxTheme.primaryHex} band={fuelTxTheme.bandHex} />
            <text x="71" y="735" fill={fuelTxTheme.titleColor} fontSize="10" fontWeight="600">
              FUEL TRANSFER PUMP
            </text>
            <text
              x="256"
              y="735"
              textAnchor="end"
              fill={fuelTxTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {fuelTxTheme.badgeText}
            </text>
            <text x="38" y="758" fill={fuelTxTheme.valueColor} fontSize="15" fontWeight="700">
              {fuelTx.status === 'running'
                ? `${(fuelTx.flow || 0).toFixed(0)} m³/h`
                : fuelTx.status.toUpperCase()}
            </text>
            <text x="38" y="776" fill={fuelTxTheme.subColor} fontSize="10">
              CLICK TO TOGGLE
            </text>
          </g>

          {/* ==================== RIGHT MARGIN ISO 14726 CALLOUTS ==================== */}
          {/* Generator 3 */}
          <polyline
            points="1332,140 1160,140 1008,324"
            fill="none"
            stroke={gen3Theme.leaderStroke}
            strokeWidth={gens[2].status === 'running' ? '2' : '1.4'}
          />
          <circle cx="1008" cy="324" r="4" fill={gen3Theme.dot} />
          <g
            onClick={() => handleToggle('generator-3', gens[2].status)}
            className={`cursor-pointer ${gen3Theme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="102"
              width="244"
              height="78"
              rx="8"
              fill={gen3Theme.fill}
              stroke={gen3Theme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="123" r="3.5" fill={gen3Theme.dot} />
            <text x="1358" y="127" fill={gen3Theme.titleColor} fontSize="10.5" fontWeight="600">
              GENERATOR 3
            </text>
            <text
              x="1564"
              y="127"
              textAnchor="end"
              fill={gen3Theme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {gen3Theme.badgeText}
            </text>
            <text x="1346" y="150" fill={gen3Theme.valueColor} fontSize="15" fontWeight="700">
              {genTele[2]?.running
                ? `${genTele[2].power} kW (${genTele[2].load.toFixed(0)}%)`
                : gens[2].status.toUpperCase()}
            </text>
            <text x="1346" y="168" fill={gen3Theme.subColor} fontSize="10">
              CLICK TO TOGGLE
            </text>
          </g>

          {/* Generator 2 */}
          <polyline
            points="1332,310 1080,310 832,387"
            fill="none"
            stroke={gen2Theme.leaderStroke}
            strokeWidth={gens[1].status === 'running' ? '2' : '1.4'}
          />
          <circle cx="832" cy="387" r="4" fill={gen2Theme.dot} />
          <g
            onClick={() => handleToggle('generator-2', gens[1].status)}
            className={`cursor-pointer ${gen2Theme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="272"
              width="244"
              height="78"
              rx="8"
              fill={gen2Theme.fill}
              stroke={gen2Theme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="293" r="3.5" fill={gen2Theme.dot} />
            <text x="1358" y="297" fill={gen2Theme.titleColor} fontSize="10.5" fontWeight="600">
              GENERATOR 2
            </text>
            <text
              x="1564"
              y="297"
              textAnchor="end"
              fill={gen2Theme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {gen2Theme.badgeText}
            </text>
            <text x="1346" y="320" fill={gen2Theme.valueColor} fontSize="15" fontWeight="700">
              {genTele[1]?.running
                ? `${genTele[1].power} kW (${genTele[1].load.toFixed(0)}%)`
                : gens[1].status.toUpperCase()}
            </text>
            <text x="1346" y="338" fill={gen2Theme.subColor} fontSize="10">
              CLICK TO TOGGLE
            </text>
          </g>

          {/* Fire Pump (ISO Red RAL 3000) */}
          <polyline
            points="1332,490 1260,490 1200,522"
            fill="none"
            stroke={fireTheme.leaderStroke}
            strokeWidth={fire.status === 'running' ? '2' : '1.4'}
          />
          <circle cx="1200" cy="522" r="4" fill={fireTheme.dot} />
          <g
            onClick={() => handleToggle('fire-pump', fire.status)}
            className={`cursor-pointer ${fireTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="452"
              width="244"
              height="78"
              rx="8"
              fill={fireTheme.fill}
              stroke={fireTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="473" r="3.5" fill={fireTheme.dot} />
            <IsoPipeBadge x={1355} y={468} primary={fireTheme.primaryHex} band={fireTheme.bandHex} />
            <text x="1379" y="477" fill={fireTheme.titleColor} fontSize="10.5" fontWeight="600">
              FIRE PUMP
            </text>
            <text
              x="1564"
              y="477"
              textAnchor="end"
              fill={fireTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {fireTheme.badgeText}
            </text>
            <text x="1346" y="500" fill={fireTheme.valueColor} fontSize="15" fontWeight="700">
              {fire.status === 'running'
                ? `${(fire.pressure || 0).toFixed(1)} bar`
                : fire.status.toUpperCase()}
            </text>
            <text x="1346" y="518" fill={fireTheme.subColor} fontSize="10">
              CLICK TO TOGGLE
            </text>
          </g>

          {/* Ballast Pump (ISO Green / Violet RAL 6018) */}
          <polyline
            points="1332,680 1160,680 1024,594"
            fill="none"
            stroke={ballastTheme.leaderStroke}
            strokeWidth={ballast.status === 'running' ? '2' : '1.4'}
          />
          <circle cx="1024" cy="594" r="4" fill={ballastTheme.dot} />
          <g
            onClick={() => handleToggle('ballast-pump', ballast.status)}
            className={`cursor-pointer ${ballastTheme.pulse ? 'fault-pulse' : ''}`}
          >
            <rect
              x="1332"
              y="642"
              width="244"
              height="78"
              rx="8"
              fill={ballastTheme.fill}
              stroke={ballastTheme.stroke}
              strokeWidth="1.8"
            />
            <circle cx="1346" cy="663" r="3.5" fill={ballastTheme.dot} />
            <IsoPipeBadge x={1355} y={658} primary={ballastTheme.primaryHex} band={ballastTheme.bandHex} />
            <text x="1379" y="667" fill={ballastTheme.titleColor} fontSize="10.5" fontWeight="600">
              BALLAST PUMP
            </text>
            <text
              x="1564"
              y="667"
              textAnchor="end"
              fill={ballastTheme.badgeColor}
              fontSize="9"
              fontWeight="700"
            >
              {ballastTheme.badgeText}
            </text>
            <text x="1346" y="690" fill={ballastTheme.valueColor} fontSize="15" fontWeight="700">
              {ballast.status === 'running'
                ? `${(ballast.flow || 0).toFixed(0)} m³/h`
                : ballast.status.toUpperCase()}
            </text>
            <text x="1346" y="708" fill={ballastTheme.subColor} fontSize="10">
              CLICK TO TOGGLE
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
          Click any unit callout to operate
        </span>
      </div>
    </div>
  );
}
