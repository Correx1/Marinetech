'use client';

import { SystemState } from '@/types/equipment';
import { useEffect, useState } from 'react';

interface MainEngineMimicProps {
  systemState: SystemState;
  lubeOilPressure: number;
  coolingWaterTemp: number;
  fuelPressure: number;
}

export default function MainEngineMimic({
  systemState,
  lubeOilPressure,
  coolingWaterTemp,
  fuelPressure,
}: MainEngineMimicProps) {
  const [flowAnimation, setFlowAnimation] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFlowAnimation(prev => (prev + 1) % 100);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const isLubeOilFlowing = systemState.lubeOilPump.status === 'running';
  const isCoolingFlowing = systemState.htCoolingPump.status === 'running';
  const isFuelFlowing = systemState.fuelOilPump.status === 'running';
  const isEngineRunning = systemState.mainEngine.status === 'running';

  return (
    <div className="bg-[#0a1628] p-6 rounded-lg border border-[#1e3a5f]">
      <h3 className="text-lg font-bold mb-4 text-cyan-400">Main Engine System Mimic</h3>
      
      <svg viewBox="0 0 800 600" className="w-full h-auto">
        <defs>
          {/* Animated gradient for flowing liquids */}
          <linearGradient id="lubeOilFlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#92400e" stopOpacity="0.3" />
            <stop offset={`${flowAnimation}%`} stopColor="#f59e0b" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#92400e" stopOpacity="0.3" />
          </linearGradient>
          
          <linearGradient id="coolingFlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.3" />
            <stop offset={`${flowAnimation}%`} stopColor="#3b82f6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.3" />
          </linearGradient>
          
          <linearGradient id="fuelFlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#713f12" stopOpacity="0.3" />
            <stop offset={`${flowAnimation}%`} stopColor="#eab308" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#713f12" stopOpacity="0.3" />
          </linearGradient>

          <linearGradient id="exhaustFlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7c2d12" stopOpacity="0.8" />
            <stop offset={`${100 - flowAnimation}%`} stopColor="#dc2626" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Main Engine Block */}
        <rect
          x="350"
          y="250"
          width="120"
          height="180"
          fill={isEngineRunning ? '#166534' : '#374151'}
          stroke={isEngineRunning ? '#22c55e' : '#6b7280'}
          strokeWidth="3"
          rx="5"
        />
        <text x="410" y="340" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="bold">
          MAIN
        </text>
        <text x="410" y="360" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="bold">
          ENGINE
        </text>
        {isEngineRunning && (
          <>
            <text x="410" y="390" textAnchor="middle" fill="#22c55e" fontSize="14">
              {systemState.mainEngine.speed?.toFixed(0) || 0} RPM
            </text>
            <circle cx="410" cy="280" r="8" fill="#22c55e" className="pulse-glow" />
          </>
        )}

        {/* Lube Oil System */}
        <g>
          {/* Lube Oil Pump */}
          <circle
            cx="150"
            cy="400"
            r="30"
            fill={isLubeOilFlowing ? '#854d0e' : '#374151'}
            stroke={isLubeOilFlowing ? '#f59e0b' : '#6b7280'}
            strokeWidth="2"
          />
          <text x="150" y="395" textAnchor="middle" fill="#fff" fontSize="10">LUBE</text>
          <text x="150" y="408" textAnchor="middle" fill="#fff" fontSize="10">OIL</text>
          <text x="150" y="420" textAnchor="middle" fill="#fff" fontSize="10">PUMP</text>
          
          {/* Lube Oil Pipe to Engine */}
          <line
            x1="180"
            y1="400"
            x2="350"
            y2="400"
            stroke={isLubeOilFlowing ? 'url(#lubeOilFlow)' : '#4b5563'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <polygon
            points="340,395 350,400 340,405"
            fill={isLubeOilFlowing ? '#f59e0b' : '#6b7280'}
          />
          
          {/* Pressure indicator */}
          <text x="260" y="390" textAnchor="middle" fill={lubeOilPressure > 2.5 ? '#22c55e' : '#ef4444'} fontSize="12">
            {lubeOilPressure.toFixed(1)} bar
          </text>
          
          {/* Return line */}
          <line
            x1="350"
            y1="420"
            x2="180"
            y2="420"
            stroke={isLubeOilFlowing ? 'url(#lubeOilFlow)' : '#4b5563'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="5,5"
          />
        </g>

        {/* Cooling Water System */}
        <g>
          {/* HT Cooling Pump */}
          <circle
            cx="150"
            cy="200"
            r="30"
            fill={isCoolingFlowing ? '#1e3a8a' : '#374151'}
            stroke={isCoolingFlowing ? '#3b82f6' : '#6b7280'}
            strokeWidth="2"
          />
          <text x="150" y="195" textAnchor="middle" fill="#fff" fontSize="10">HT</text>
          <text x="150" y="208" textAnchor="middle" fill="#fff" fontSize="10">COOL</text>
          <text x="150" y="220" textAnchor="middle" fill="#fff" fontSize="10">PUMP</text>
          
          {/* Cooling Pipe to Engine */}
          <line
            x1="180"
            y1="200"
            x2="350"
            y2="250"
            stroke={isCoolingFlowing ? 'url(#coolingFlow)' : '#4b5563'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <polygon
            points="345,245 350,250 340,252"
            fill={isCoolingFlowing ? '#3b82f6' : '#6b7280'}
          />
          
          {/* Temperature indicator */}
          <text x="260" y="220" textAnchor="middle" fill={coolingWaterTemp < 90 ? '#22c55e' : '#ef4444'} fontSize="12">
            {coolingWaterTemp.toFixed(0)}°C
          </text>
          
          {/* Return line */}
          <line
            x1="470"
            y1="270"
            x2="600"
            y2="200"
            stroke={isCoolingFlowing ? 'url(#coolingFlow)' : '#4b5563'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="5,5"
          />
          <text x="540" y="230" textAnchor="middle" fill="#6b7280" fontSize="10">RETURN</text>
        </g>

        {/* Fuel System */}
        <g>
          {/* Fuel Pump */}
          <circle
            cx="150"
            cy="300"
            r="30"
            fill={isFuelFlowing ? '#713f12' : '#374151'}
            stroke={isFuelFlowing ? '#eab308' : '#6b7280'}
            strokeWidth="2"
          />
          <text x="150" y="295" textAnchor="middle" fill="#fff" fontSize="10">FUEL</text>
          <text x="150" y="308" textAnchor="middle" fill="#fff" fontSize="10">OIL</text>
          <text x="150" y="320" textAnchor="middle" fill="#fff" fontSize="10">PUMP</text>
          
          {/* Fuel Pipe to Engine */}
          <line
            x1="180"
            y1="300"
            x2="350"
            y2="320"
            stroke={isFuelFlowing ? 'url(#fuelFlow)' : '#4b5563'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <polygon
            points="345,318 350,320 343,325"
            fill={isFuelFlowing ? '#eab308' : '#6b7280'}
          />
          
          {/* Pressure indicator */}
          <text x="260" y="305" textAnchor="middle" fill={fuelPressure > 5 ? '#22c55e' : '#ef4444'} fontSize="12">
            {fuelPressure.toFixed(1)} bar
          </text>
        </g>

        {/* Exhaust System */}
        <g>
          {/* Exhaust pipe */}
          <line
            x1="410"
            y1="250"
            x2="410"
            y2="100"
            stroke={isEngineRunning ? 'url(#exhaustFlow)' : '#4b5563'}
            strokeWidth="12"
            strokeLinecap="round"
          />
          
          {/* Turbocharger */}
          <circle
            cx="520"
            cy="180"
            r="35"
            fill={isEngineRunning ? '#7c2d12' : '#374151'}
            stroke={isEngineRunning ? '#dc2626' : '#6b7280'}
            strokeWidth="2"
          />
          <text x="520" y="178" textAnchor="middle" fill="#fff" fontSize="10">TURBO</text>
          <text x="520" y="192" textAnchor="middle" fill="#fff" fontSize="10">CHARGER</text>
          
          {/* Exhaust to Turbo */}
          <line
            x1="470"
            y1="250"
            x2="495"
            y2="200"
            stroke={isEngineRunning ? 'url(#exhaustFlow)' : '#4b5563'}
            strokeWidth="10"
            strokeLinecap="round"
          />
          
          {/* Scavenge Air */}
          <line
            x1="545"
            y1="200"
            x2="570"
            y2="250"
            stroke={isEngineRunning ? '#06b6d4' : '#4b5563'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <polygon
            points="565,245 570,250 560,252"
            fill={isEngineRunning ? '#06b6d4' : '#6b7280'}
          />
          <text x="600" y="230" textAnchor="start" fill="#06b6d4" fontSize="10">SCAVENGE</text>
          <text x="600" y="242" textAnchor="start" fill="#06b6d4" fontSize="10">AIR</text>
          
          {/* Exhaust outlet */}
          <text x="410" y="85" textAnchor="middle" fill="#9ca3af" fontSize="12">EXHAUST</text>
          <polygon
            points="405,95 410,100 415,95"
            fill={isEngineRunning ? '#dc2626' : '#6b7280'}
          />
        </g>

        {/* Starting Air */}
        <g>
          <rect
            x="600"
            y="350"
            width="80"
            height="60"
            fill="#1e293b"
            stroke="#06b6d4"
            strokeWidth="2"
            rx="3"
          />
          <text x="640" y="375" textAnchor="middle" fill="#06b6d4" fontSize="10">STARTING</text>
          <text x="640" y="388" textAnchor="middle" fill="#06b6d4" fontSize="10">AIR</text>
          <text x="640" y="403" textAnchor="middle" fill="#22c55e" fontSize="12" fontWeight="bold">
            {systemState.startingAirCompressor.pressure?.toFixed(0) || 0} bar
          </text>
          
          {/* Air line to engine */}
          <line
            x1="600"
            y1="380"
            x2="470"
            y2="380"
            stroke="#06b6d4"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="3,3"
          />
        </g>

        {/* Legend */}
        <g transform="translate(50, 500)">
          <text x="0" y="0" fill="#9ca3af" fontSize="12" fontWeight="bold">LEGEND:</text>
          <line x1="0" y1="15" x2="30" y2="15" stroke="#f59e0b" strokeWidth="4" />
          <text x="35" y="19" fill="#9ca3af" fontSize="10">Lube Oil</text>
          
          <line x1="100" y1="15" x2="130" y2="15" stroke="#3b82f6" strokeWidth="4" />
          <text x="135" y="19" fill="#9ca3af" fontSize="10">Cooling Water</text>
          
          <line x1="240" y1="15" x2="270" y2="15" stroke="#eab308" strokeWidth="4" />
          <text x="275" y="19" fill="#9ca3af" fontSize="10">Fuel Oil</text>
          
          <line x1="350" y1="15" x2="380" y2="15" stroke="#dc2626" strokeWidth="4" />
          <text x="385" y="19" fill="#9ca3af" fontSize="10">Exhaust Gas</text>
          
          <line x1="480" y1="15" x2="510" y2="15" stroke="#06b6d4" strokeWidth="4" strokeDasharray="3,3" />
          <text x="515" y="19" fill="#9ca3af" fontSize="10">Compressed Air</text>
        </g>
      </svg>

      {/* System Status Summary */}
      <div className="mt-4 grid grid-cols-4 gap-4 text-xs">
        <div className="bg-[#0f1f3a] p-2 rounded">
          <div className="text-gray-400">Lube Oil</div>
          <div className={`font-bold ${isLubeOilFlowing ? 'text-green-500' : 'text-gray-500'}`}>
            {isLubeOilFlowing ? 'FLOWING' : 'STOPPED'}
          </div>
        </div>
        <div className="bg-[#0f1f3a] p-2 rounded">
          <div className="text-gray-400">Cooling</div>
          <div className={`font-bold ${isCoolingFlowing ? 'text-green-500' : 'text-gray-500'}`}>
            {isCoolingFlowing ? 'FLOWING' : 'STOPPED'}
          </div>
        </div>
        <div className="bg-[#0f1f3a] p-2 rounded">
          <div className="text-gray-400">Fuel</div>
          <div className={`font-bold ${isFuelFlowing ? 'text-green-500' : 'text-gray-500'}`}>
            {isFuelFlowing ? 'FLOWING' : 'STOPPED'}
          </div>
        </div>
        <div className="bg-[#0f1f3a] p-2 rounded">
          <div className="text-gray-400">Engine</div>
          <div className={`font-bold ${isEngineRunning ? 'text-green-500' : 'text-gray-500'}`}>
            {isEngineRunning ? 'RUNNING' : 'STOPPED'}
          </div>
        </div>
      </div>
    </div>
  );
}
