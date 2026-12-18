'use client';

import { SystemState } from '@/types/equipment';
import { useGlobalSystem } from '@/context/GlobalSystemContext';

interface MainEngineMimicProps {
  systemState: SystemState;
  lubeOilPressure: number;
  coolingWaterTemp: number;
  fuelPressure: number;
  onEquipmentClick?: (equipmentId: string) => void;
}

function statusStroke(status: string, activeColor: string): string {
  if (status === 'running') return activeColor;
  if (status === 'starting' || status === 'stopping') return '#fbbf24';
  if (status === 'fault') return '#fb7185';
  if (status === 'standby') return '#38bdf8';
  return '#475569';
}

function statusFill(status: string, activeFill: string): string {
  if (status === 'running') return activeFill;
  if (status === 'starting' || status === 'stopping') return '#451a03';
  if (status === 'fault') return '#4c0519';
  if (status === 'standby') return '#082f49';
  return '#111c30';
}

const SVG_MONO = { fontFamily: 'var(--font-geist-mono), monospace' };

export default function MainEngineMimic({
  systemState,
  lubeOilPressure,
  coolingWaterTemp,
  fuelPressure,
  onEquipmentClick,
}: MainEngineMimicProps) {
  const { startEquipment, stopEquipment, vesselData, protectionStatus } = useGlobalSystem();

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

  const isMainLubeRunning = systemState.lubeOilPump.status === 'running';
  const isStandbyLubeRunning = systemState.lubeOilStandbyPump.status === 'running';
  const isLubeOilFlowing = isMainLubeRunning || isStandbyLubeRunning;
  const isHtCoolingFlowing = systemState.htCoolingPump.status === 'running';
  const isLtCoolingFlowing = systemState.ltCoolingPump.status === 'running';
  const isFuelFlowing = systemState.fuelOilPump.status === 'running';
  const isEngineRunning = systemState.mainEngine.status === 'running';
  const isTurningGearEngaged = systemState.turningGear.status === 'running';

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-slate-100">Main Engine Piping Schematic</h3>
        <span className="text-xs text-slate-400">
          Click any pump, compressor, turning gear, or engine node to toggle
        </span>
      </div>

      <svg viewBox="0 0 840 580" className="w-full h-auto select-none" style={SVG_MONO}>
        <rect x="0" y="0" width="840" height="580" fill="#091120" stroke="#1e293b" rx="10" />

        {/* COOLING WATER CIRCUIT */}
        <line
          x1="175"
          y1="145"
          x2="355"
          y2="245"
          stroke={isHtCoolingFlowing ? '#38bdf8' : '#1e293b'}
          strokeWidth="7"
          strokeLinecap="round"
          className={isHtCoolingFlowing ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="175"
          y1="215"
          x2="355"
          y2="265"
          stroke={isLtCoolingFlowing ? '#7dd3fc' : '#1e293b'}
          strokeWidth="5"
          strokeLinecap="round"
          className={isLtCoolingFlowing ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="485"
          y1="265"
          x2="650"
          y2="165"
          stroke={isHtCoolingFlowing ? '#38bdf8' : '#1e293b'}
          strokeWidth="5"
          strokeLinecap="round"
          className={isHtCoolingFlowing ? 'pipe-flow-reverse' : ''}
        />
        <text x="575" y="198" textAnchor="middle" fill="#94a3b8" fontSize="10">
          HT RETURN ({coolingWaterTemp.toFixed(1)}°C)
        </text>

        {/* HT Cooling Pump */}
        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('ht-cooling-pump', systemState.htCoolingPump.status)}
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <circle
            cx="145"
            cy="145"
            r="30"
            fill={statusFill(systemState.htCoolingPump.status, '#0c4a6e')}
            stroke={statusStroke(systemState.htCoolingPump.status, '#38bdf8')}
            strokeWidth="2"
          />
          <text x="145" y="140" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="600">
            HT COOL
          </text>
          <text x="145" y="153" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            {systemState.htCoolingPump.status.toUpperCase()}
          </text>
        </g>

        {/* LT Cooling Pump */}
        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('lt-cooling-pump', systemState.ltCoolingPump.status)}
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <circle
            cx="145"
            cy="215"
            r="28"
            fill={statusFill(systemState.ltCoolingPump.status, '#0c4a6e')}
            stroke={statusStroke(systemState.ltCoolingPump.status, '#7dd3fc')}
            strokeWidth="2"
          />
          <text x="145" y="210" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="600">
            LT COOL
          </text>
          <text x="145" y="223" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            {systemState.ltCoolingPump.status.toUpperCase()}
          </text>
        </g>

        {/* FUEL OIL CIRCUIT */}
        <line
          x1="175"
          y1="305"
          x2="355"
          y2="325"
          stroke={isFuelFlowing ? '#fbbf24' : '#1e293b'}
          strokeWidth="7"
          strokeLinecap="round"
          className={isFuelFlowing ? 'pipe-flow-medium' : ''}
        />
        <text
          x="265"
          y="302"
          textAnchor="middle"
          fill={fuelPressure >= 4.0 ? '#34d399' : '#94a3b8'}
          fontSize="11"
          fontWeight="600"
        >
          {fuelPressure.toFixed(1)} bar
        </text>

        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('fuel-oil-pump', systemState.fuelOilPump.status)}
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <circle
            cx="145"
            cy="305"
            r="30"
            fill={statusFill(systemState.fuelOilPump.status, '#451a03')}
            stroke={statusStroke(systemState.fuelOilPump.status, '#fbbf24')}
            strokeWidth="2"
          />
          <text x="145" y="300" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="600">
            FUEL OIL
          </text>
          <text x="145" y="313" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            {systemState.fuelOilPump.status.toUpperCase()}
          </text>
        </g>

        {/* LUBE OIL CIRCUIT */}
        <line
          x1="175"
          y1="395"
          x2="355"
          y2="395"
          stroke={isMainLubeRunning ? '#f59e0b' : '#1e293b'}
          strokeWidth="7"
          strokeLinecap="round"
          className={isMainLubeRunning ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="175"
          y1="470"
          x2="265"
          y2="470"
          stroke={isStandbyLubeRunning ? '#f59e0b' : '#1e293b'}
          strokeWidth="5"
          strokeLinecap="round"
          className={isStandbyLubeRunning ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="265"
          y1="470"
          x2="265"
          y2="395"
          stroke={isStandbyLubeRunning ? '#f59e0b' : '#1e293b'}
          strokeWidth="5"
          strokeLinecap="round"
          className={isStandbyLubeRunning ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="355"
          y1="420"
          x2="175"
          y2="420"
          stroke={isLubeOilFlowing ? '#d97706' : '#1e293b'}
          strokeWidth="4.5"
          strokeLinecap="round"
          className={isLubeOilFlowing ? 'pipe-flow-reverse' : ''}
        />
        <text
          x="265"
          y="382"
          textAnchor="middle"
          fill={lubeOilPressure >= 2.5 ? '#34d399' : '#94a3b8'}
          fontSize="11"
          fontWeight="600"
        >
          {lubeOilPressure.toFixed(2)} bar
        </text>

        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('lube-oil-pump', systemState.lubeOilPump.status)}
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <circle
            cx="145"
            cy="395"
            r="30"
            fill={statusFill(systemState.lubeOilPump.status, '#451a03')}
            stroke={statusStroke(systemState.lubeOilPump.status, '#f59e0b')}
            strokeWidth="2"
          />
          <text x="145" y="390" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="600">
            LUBE OIL
          </text>
          <text x="145" y="403" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            {systemState.lubeOilPump.status.toUpperCase()}
          </text>
        </g>

        <g
          role="button"
          tabIndex={0}
          onClick={() =>
            handleToggle('lube-oil-standby-pump', systemState.lubeOilStandbyPump.status)
          }
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <circle
            cx="145"
            cy="470"
            r="28"
            fill={statusFill(systemState.lubeOilStandbyPump.status, '#451a03')}
            stroke={statusStroke(systemState.lubeOilStandbyPump.status, '#f59e0b')}
            strokeWidth="2"
          />
          <text x="145" y="463" textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="600">
            LO STBY
          </text>
          <text x="145" y="475" textAnchor="middle" fill="#38bdf8" fontSize="8">
            {systemState.lubeOilStandbyPump.autoMode ? 'AUTO' : 'MAN'}
          </text>
          <text x="145" y="486" textAnchor="middle" fill="#94a3b8" fontSize="7.5">
            {systemState.lubeOilStandbyPump.status.toUpperCase()}
          </text>
        </g>

        {/* EXHAUST & TURBOCHARGER */}
        <line
          x1="420"
          y1="235"
          x2="420"
          y2="82"
          stroke={isEngineRunning ? '#fb7185' : '#1e293b'}
          strokeWidth="10"
          strokeLinecap="round"
          className={isEngineRunning ? 'pipe-flow-fast' : ''}
        />
        <text x="420" y="68" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="600">
          EXHAUST ({vesselData.mainEngine.exhaustTemp}°C)
        </text>

        <line
          x1="485"
          y1="245"
          x2="545"
          y2="165"
          stroke={isEngineRunning ? '#fb7185' : '#1e293b'}
          strokeWidth="7"
          strokeLinecap="round"
          className={isEngineRunning ? 'pipe-flow-fast' : ''}
        />
        <line
          x1="585"
          y1="165"
          x2="615"
          y2="245"
          stroke={isEngineRunning ? '#38bdf8' : '#1e293b'}
          strokeWidth="6"
          strokeLinecap="round"
          className={isEngineRunning ? 'pipe-flow-fast' : ''}
        />
        <text x="635" y="218" textAnchor="start" fill="#38bdf8" fontSize="10" fontWeight="600">
          SCAVENGE {vesselData.mainEngine.scavengeAirPressure.toFixed(2)} bar
        </text>

        <g>
          <circle
            cx="565"
            cy="145"
            r="34"
            fill={isEngineRunning ? '#4c0519' : '#111c30'}
            stroke={isEngineRunning ? '#fb7185' : '#334155'}
            strokeWidth="2"
          />
          <text x="565" y="140" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="600">
            TURBO
          </text>
          <text x="565" y="154" textAnchor="middle" fill="#94a3b8" fontSize="9">
            {vesselData.mainEngine.turboRPM} RPM
          </text>
        </g>

        {/* MAIN ENGINE BLOCK */}
        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('main-engine', systemState.mainEngine.status)}
          className="cursor-pointer hover:opacity-90 transition-opacity"
        >
          <rect
            x="355"
            y="235"
            width="130"
            height="205"
            fill={statusFill(systemState.mainEngine.status, '#064e3b')}
            stroke={statusStroke(systemState.mainEngine.status, '#34d399')}
            strokeWidth="2.5"
            rx="10"
          />
          <text x="420" y="280" textAnchor="middle" fill="#f8fafc" fontSize="14" fontWeight="600">
            MAIN ENGINE
          </text>
          <text x="420" y="302" textAnchor="middle" fill="#94a3b8" fontSize="10">
            6S50ME-C
          </text>
          <text
            x="420"
            y="345"
            textAnchor="middle"
            fill={isEngineRunning ? '#34d399' : '#cbd5e1'}
            fontSize="16"
            fontWeight="700"
          >
            {vesselData.mainEngine.rpm.toFixed(1)} RPM
          </text>
          <text x="420" y="368" textAnchor="middle" fill="#cbd5e1" fontSize="11">
            {vesselData.mainEngine.load.toFixed(0)}% &middot; {vesselData.mainEngine.power} kW
          </text>
          <text
            x="420"
            y="404"
            textAnchor="middle"
            fill={
              protectionStatus === 'shutdown'
                ? '#fb7185'
                : protectionStatus === 'slowdown'
                  ? '#fbbf24'
                  : '#38bdf8'
            }
            fontSize="10"
            fontWeight="600"
          >
            {protectionStatus === 'normal'
              ? systemState.mainEngine.status.toUpperCase()
              : protectionStatus.toUpperCase()}
          </text>
        </g>

        {/* STARTING AIR & TURNING GEAR */}
        <line
          x1="620"
          y1="355"
          x2="485"
          y2="355"
          stroke={(systemState.startingAirCompressor.pressure || 0) >= 25 ? '#38bdf8' : '#fb7185'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="4,4"
        />
        <g
          role="button"
          tabIndex={0}
          onClick={() =>
            handleToggle('starting-air-compressor', systemState.startingAirCompressor.status)
          }
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <rect
            x="620"
            y="322"
            width="145"
            height="68"
            fill={statusFill(systemState.startingAirCompressor.status, '#0c4a6e')}
            stroke={statusStroke(systemState.startingAirCompressor.status, '#38bdf8')}
            strokeWidth="2"
            rx="8"
          />
          <text x="692" y="344" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="600">
            STARTING AIR
          </text>
          <text x="692" y="363" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">
            {(systemState.startingAirCompressor.pressure || 0).toFixed(1)} bar
          </text>
          <text x="692" y="379" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            {systemState.startingAirCompressor.status.toUpperCase()}
          </text>
        </g>

        <line
          x1="620"
          y1="435"
          x2="485"
          y2="415"
          stroke={isTurningGearEngaged ? '#f59e0b' : '#1e293b'}
          strokeWidth="4.5"
          strokeDasharray="3,3"
        />
        <g
          role="button"
          tabIndex={0}
          onClick={() => handleToggle('turning-gear', systemState.turningGear.status)}
          className="cursor-pointer hover:opacity-85 transition-opacity"
        >
          <rect
            x="620"
            y="408"
            width="145"
            height="58"
            fill={isTurningGearEngaged ? '#451a03' : '#111c30'}
            stroke={isTurningGearEngaged ? '#f59e0b' : '#334155'}
            strokeWidth="2"
            rx="8"
          />
          <text x="692" y="431" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="600">
            TURNING GEAR
          </text>
          <text x="692" y="450" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="600">
            {isTurningGearEngaged ? 'ENGAGED (LOCKED)' : 'DISENGAGED'}
          </text>
        </g>

        {/* LEGEND */}
        <g transform="translate(45, 540)">
          <text x="0" y="0" fill="#64748b" fontSize="10" fontWeight="600">
            CIRCUITS:
          </text>
          <line x1="68" y1="-4" x2="94" y2="-4" stroke="#f59e0b" strokeWidth="3.5" />
          <text x="102" y="0" fill="#94a3b8" fontSize="10">
            Lube Oil
          </text>
          <line x1="168" y1="-4" x2="194" y2="-4" stroke="#38bdf8" strokeWidth="3.5" />
          <text x="202" y="0" fill="#94a3b8" fontSize="10">
            Cooling / Air
          </text>
          <line x1="295" y1="-4" x2="321" y2="-4" stroke="#fbbf24" strokeWidth="3.5" />
          <text x="329" y="0" fill="#94a3b8" fontSize="10">
            Fuel Oil
          </text>
          <line x1="400" y1="-4" x2="426" y2="-4" stroke="#fb7185" strokeWidth="3.5" />
          <text x="434" y="0" fill="#94a3b8" fontSize="10">
            Exhaust Gas
          </text>
        </g>
      </svg>

      {/* Uniform Status Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#091120] border border-slate-800 p-3 rounded-lg">
          <div className="text-slate-400">Lube Oil</div>
          <div
            className={`font-mono font-medium mt-0.5 tabular-nums ${
              isLubeOilFlowing ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {isLubeOilFlowing ? `${lubeOilPressure.toFixed(2)} bar` : 'Stopped'}
          </div>
        </div>
        <div className="bg-[#091120] border border-slate-800 p-3 rounded-lg">
          <div className="text-slate-400">Cooling Water</div>
          <div
            className={`font-mono font-medium mt-0.5 tabular-nums ${
              isHtCoolingFlowing && isLtCoolingFlowing ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {isHtCoolingFlowing && isLtCoolingFlowing
              ? `${coolingWaterTemp.toFixed(1)}°C`
              : isHtCoolingFlowing || isLtCoolingFlowing
                ? 'Partial'
                : 'Stopped'}
          </div>
        </div>
        <div className="bg-[#091120] border border-slate-800 p-3 rounded-lg">
          <div className="text-slate-400">Fuel Oil</div>
          <div
            className={`font-mono font-medium mt-0.5 tabular-nums ${
              isFuelFlowing ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {isFuelFlowing ? `${fuelPressure.toFixed(1)} bar` : 'Stopped'}
          </div>
        </div>
        <div className="bg-[#091120] border border-slate-800 p-3 rounded-lg">
          <div className="text-slate-400">Main Engine</div>
          <div
            className={`font-mono font-medium mt-0.5 tabular-nums ${
              isEngineRunning ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {isEngineRunning ? `${vesselData.mainEngine.rpm.toFixed(1)} RPM` : 'Stopped'}
          </div>
        </div>
      </div>
    </div>
  );
}
