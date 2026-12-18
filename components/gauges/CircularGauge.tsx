'use client';

interface CircularGaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit: string;
  severity?: 'normal' | 'caution' | 'warning' | 'critical';
  size?: number;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function getDialColor(severity: 'normal' | 'caution' | 'warning' | 'critical'): string {
  switch (severity) {
    case 'critical':
      return '#fb7185';
    case 'warning':
      return '#f59e0b';
    case 'caution':
      return '#fbbf24';
    default:
      return '#38bdf8';
  }
}

export default function CircularGauge({
  value,
  min,
  max,
  label,
  unit,
  severity = 'normal',
  size = 152,
}: CircularGaugeProps) {
  const safeRange = max > min ? max - min : 1;
  const ratio = Math.min(1, Math.max(0, (value - min) / safeRange));

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 12;

  const startAngle = 225;
  const endAngle = 495;
  const valueAngle = startAngle + ratio * 270;

  const trackPath = describeArc(cx, cy, radius, startAngle, endAngle);
  const valuePath = ratio > 0.005 ? describeArc(cx, cy, radius, startAngle, valueAngle) : '';
  const color = getDialColor(severity);
  const formattedValue = value >= 1000 ? Math.round(value).toString() : value.toFixed(1);

  return (
    <div className="flex flex-col items-center select-none">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <path
          d={trackPath}
          fill="none"
          stroke="rgba(148, 163, 184, 0.12)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {valuePath && (
          <path
            d={valuePath}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            style={{
              filter: severity === 'critical' ? `drop-shadow(0 0 6px ${color})` : 'none',
              transition: 'stroke 250ms ease',
            }}
          />
        )}

        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#f8fafc"
          style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontWeight: 600,
            fontSize: size >= 145 ? '1.35rem' : '1.05rem',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formattedValue}
        </text>

        <text
          x={cx}
          y={cy + 17}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#94a3b8"
          style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontSize: '0.68rem',
          }}
        >
          {unit}
        </text>

        <text
          x={cx - radius * 0.68}
          y={cy + radius * 0.78}
          textAnchor="middle"
          fill="#64748b"
          style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontSize: '0.6rem',
          }}
        >
          {min}
        </text>
        <text
          x={cx + radius * 0.68}
          y={cy + radius * 0.78}
          textAnchor="middle"
          fill="#64748b"
          style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontSize: '0.6rem',
          }}
        >
          {max}
        </text>
      </svg>
      <div className="-mt-2 text-xs font-medium text-slate-400 text-center tracking-wide">
        {label}
      </div>
    </div>
  );
}
