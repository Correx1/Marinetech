'use client';

import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { useGlobalSystem } from '@/context/GlobalSystemContext';
import { Activity, Flame, Gauge } from 'lucide-react';
import { format } from 'date-fns';

type TrendTab = 'propulsion' | 'thermal' | 'pressures';

const TABS: { id: TrendTab; label: string; icon: typeof Activity }[] = [
  { id: 'propulsion', label: 'Propulsion & Load', icon: Activity },
  { id: 'thermal', label: 'Thermal Profile', icon: Flame },
  { id: 'pressures', label: 'Pressures & Bus', icon: Gauge },
];

export default function TelemetryTrends() {
  const { history } = useGlobalSystem();
  const [activeTab, setActiveTab] = useState<TrendTab>('propulsion');

  const chartData = history.map(pt => ({
    ...pt,
    timeLabel: format(new Date(pt.timestamp), 'HH:mm:ss'),
  }));

  return (
    <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-medium text-slate-100">Live Telemetry Trends</h3>
          <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
            {chartData.length} / 180 samples (3-minute window)
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-[#091120] p-1 rounded-lg border border-slate-800">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {chartData.length < 2 ? (
        <div className="h-60 flex items-center justify-center bg-[#091120] rounded-lg border border-slate-800 text-xs text-slate-400">
          Buffering live telemetry samples...
        </div>
      ) : (
        <div className="h-60 w-full">
          {activeTab === 'propulsion' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="rpmFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="loadFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 130]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1729',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <ReferenceLine y={108} stroke="#f59e0b" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="rpm"
                  name="Engine RPM"
                  stroke="#38bdf8"
                  fill="url(#rpmFill)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="load"
                  name="Load (%)"
                  stroke="#34d399"
                  fill="url(#loadFill)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {activeTab === 'thermal' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 560]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1729',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <ReferenceLine y={480} stroke="#f59e0b" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="avgCylTemp"
                  name="Avg Cyl Temp (°C)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="exhaustTemp"
                  name="Exhaust Temp (°C)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="htOutletTemp"
                  name="HT Cooling (°C)"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}

          {activeTab === 'pressures' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
                <YAxis yAxisId="left" stroke="#f59e0b" fontSize={11} domain={[0, 5]} />
                <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1729',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <ReferenceLine yAxisId="left" y={2.5} stroke="#fb7185" strokeDasharray="4 4" />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="lubeOilPressure"
                  name="Lube Oil (bar)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="totalBusKW"
                  name="Bus Demand (kW)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
