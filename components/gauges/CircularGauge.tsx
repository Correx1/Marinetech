'use client';

import { getSeverityColor } from '@/lib/thresholds';

interface CircularGaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit: string;
  severity?: 'normal' | 'caution' | 'warning' | 'critical';
  size?: number;
}

export default function CircularGauge({
  value,
  min,
  max,
  label,
  unit,
  severity = 'normal',
  size = 160,
}: CircularGaugeProps) {
  const percentage = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const angle = (percentage / 100) * 270 - 135; // -135 to +135 degrees
  const radius = (size / 2) - 10;
  const circumference = 2 * Math.PI * radius * 0.75; // 270 degrees = 0.75 of circle
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const color = getSeverityColor(severity);

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth="8"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeLinecap="round"
        />
        {/* Value arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500"
          style={{
            filter: severity === 'critical' ? 'drop-shadow(0 0 8px currentColor)' : 'none',
          }}
        />
        {/* Center value */}
        <text
          x={size / 2}
          y={size / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-2xl font-bold transform rotate-90"
          fill={color}
          style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}
        >
          {value.toFixed(1)}
        </text>
        {/* Unit */}
        <text
          x={size / 2}
          y={size / 2 + 20}
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-xs transform rotate-90"
          fill="rgba(255, 255, 255, 0.6)"
          style={{ transformOrigin: `${size / 2}px ${size / 2 + 20}px` }}
        >
          {unit}
        </text>
      </svg>
      <div className="mt-2 text-sm text-gray-400 text-center">{label}</div>
    </div>
  );
}
