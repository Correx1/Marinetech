'use client';

import { useRealtimeData } from '@/hooks/useRealtimeData';
import { AlertTriangle, CheckCircle, Clock, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';

export default function AlarmsPage() {
  const { data } = useRealtimeData();
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'caution'>('all');

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading alarms...</p>
        </div>
      </div>
    );
  }

  const filteredAlarms = filter === 'all' 
    ? data.alarms 
    : data.alarms.filter(a => a.severity === filter);

  const criticalCount = data.alarms.filter(a => a.severity === 'critical').length;
  const warningCount = data.alarms.filter(a => a.severity === 'warning').length;
  const cautionCount = data.alarms.filter(a => a.severity === 'caution').length;

  return (
    <div className="min-h-screen bg-[#0a1628] text-gray-100 p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Alarm Management System</h1>
        <p className="text-gray-400">Monitor and manage all vessel alarms and warnings</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Total Alarms</div>
              <div className="text-3xl font-bold text-cyan-400">{data.alarms.length}</div>
            </div>
            <AlertTriangle className="w-12 h-12 text-cyan-400 opacity-20" />
          </div>
        </div>

        <div className="bg-[#0f1f3a] border border-red-500/30 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Critical</div>
              <div className="text-3xl font-bold text-red-500">{criticalCount}</div>
            </div>
            <AlertTriangle className="w-12 h-12 text-red-500 opacity-20" />
          </div>
        </div>

        <div className="bg-[#0f1f3a] border border-amber-500/30 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Warning</div>
              <div className="text-3xl font-bold text-amber-500">{warningCount}</div>
            </div>
            <AlertTriangle className="w-12 h-12 text-amber-500 opacity-20" />
          </div>
        </div>

        <div className="bg-[#0f1f3a] border border-yellow-500/30 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm">Caution</div>
              <div className="text-3xl font-bold text-yellow-500">{cautionCount}</div>
            </div>
            <AlertTriangle className="w-12 h-12 text-yellow-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-semibold">Filter:</span>
          <div className="flex gap-2">
            {(['all', 'critical', 'warning', 'caution'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === f
                    ? 'bg-cyan-500 text-white'
                    : 'bg-[#1e3a5f] text-gray-400 hover:text-white'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alarm List */}
      <div className="bg-[#0f1f3a] border border-[#1e3a5f] rounded-lg overflow-hidden">
        {filteredAlarms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <CheckCircle className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg">No {filter !== 'all' ? filter : ''} alarms</p>
            <p className="text-sm">All systems operating normally</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1e3a5f]">
            {filteredAlarms.map((alarm) => (
              <div
                key={alarm.id}
                className={`p-6 ${
                  alarm.severity === 'critical' ? 'bg-red-500/5 border-l-4 border-l-red-500' :
                  alarm.severity === 'warning' ? 'bg-amber-500/5 border-l-4 border-l-amber-500' :
                  'bg-yellow-500/5 border-l-4 border-l-yellow-500'
                } ${alarm.severity === 'critical' && !alarm.acknowledged ? 'pulse-glow' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-3 py-1 rounded text-xs font-bold ${
                        alarm.severity === 'critical' ? 'bg-red-500 text-white' :
                        alarm.severity === 'warning' ? 'bg-amber-500 text-white' :
                        'bg-yellow-500 text-black'
                      }`}>
                        {alarm.severity.toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-400">{alarm.system}</span>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        {format(new Date(alarm.timestamp), 'HH:mm:ss')}
                      </div>
                    </div>
                    <p className="text-lg font-semibold mb-1">{alarm.message}</p>
                    {alarm.acknowledged && (
                      <div className="flex items-center gap-1 text-xs text-green-500 mt-2">
                        <CheckCircle className="w-3 h-3" />
                        <span>Acknowledged</span>
                      </div>
                    )}
                  </div>
                  {!alarm.acknowledged && (
                    <button className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-sm font-semibold transition-colors">
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
