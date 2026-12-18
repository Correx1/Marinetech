'use client';

import { useState } from 'react';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import { AlertTriangle, BellOff, CheckCircle2, Clock, History, ScrollText } from 'lucide-react';
import { format } from 'date-fns';

type AlarmTab = 'active' | 'history' | 'events';

export default function AlarmsPage() {
  const {
    data,
    alarmHistory,
    eventLog,
    hornSilenced,
    acknowledgeAlarm,
    acknowledgeAllAlarms,
    silenceHorn,
  } = useRealtimeData();

  const [tab, setTab] = useState<AlarmTab>('active');
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'caution'>('all');

  const sourceAlarms = tab === 'active' ? data.alarms : [...alarmHistory].reverse();
  const filteredAlarms =
    filter === 'all' ? sourceAlarms : sourceAlarms.filter(a => a.severity === filter);

  const criticalCount = data.alarms.filter(a => a.severity === 'critical').length;
  const warningCount = data.alarms.filter(a => a.severity === 'warning').length;
  const cautionCount = data.alarms.filter(a => a.severity === 'caution').length;
  const hasUnacked = data.alarms.some(a => !a.acknowledged);

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              Alarm Management
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Active alarms, historical alerts, and chronological ECR events
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!hornSilenced && data.alarms.length > 0 && (
              <button
                type="button"
                onClick={silenceHorn}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 rounded-lg text-xs font-medium transition-colors"
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>Silence Horn</span>
              </button>
            )}
            {hasUnacked && (
              <button
                type="button"
                onClick={acknowledgeAllAlarms}
                className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium transition-colors"
              >
                Acknowledge All
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Active Alarms</div>
            <div className="text-2xl font-semibold font-mono text-slate-50 tabular-nums mt-1">
              {data.alarms.length}
            </div>
          </div>
          <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Critical</div>
            <div className="text-2xl font-semibold font-mono text-rose-400 tabular-nums mt-1">
              {criticalCount}
            </div>
          </div>
          <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Warning</div>
            <div className="text-2xl font-semibold font-mono text-amber-400 tabular-nums mt-1">
              {warningCount}
            </div>
          </div>
          <div className="bg-[#0d1729] border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Caution</div>
            <div className="text-2xl font-semibold font-mono text-yellow-400 tabular-nums mt-1">
              {cautionCount}
            </div>
          </div>
        </div>

        {/* Tabs & Severity Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex bg-[#0d1729] p-1 rounded-lg border border-slate-800 w-fit">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'active'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Active ({data.alarms.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'history'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History ({alarmHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'events'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Event Log ({eventLog.length})</span>
            </button>
          </div>

          {tab !== 'events' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'critical', 'warning', 'caution'] as const).map(f => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    filter === f
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                      : 'bg-[#0d1729] text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* List */}
        <div className="bg-[#0d1729] border border-slate-800 rounded-xl overflow-hidden">
          {tab === 'events' ? (
            eventLog.length === 0 ? (
              <div className="py-14 text-center text-xs text-slate-400">
                No ECR events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 max-h-[600px] overflow-y-auto">
                {eventLog.map(entry => (
                  <div key={entry.id} className="px-4 py-3 flex items-start gap-3 text-xs">
                    <span className="font-mono text-slate-500 shrink-0 tabular-nums">
                      {entry.timestamp > 0 ? format(new Date(entry.timestamp), 'HH:mm:ss') : '--:--:--'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 uppercase ${
                        entry.level === 'critical'
                          ? 'bg-rose-500/15 text-rose-400'
                          : entry.level === 'warning'
                            ? 'bg-amber-500/15 text-amber-400'
                            : entry.level === 'success'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {entry.system}
                    </span>
                    <span className="text-slate-200 leading-relaxed">{entry.message}</span>
                  </div>
                ))}
              </div>
            )
          ) : filteredAlarms.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400">
              <CheckCircle2 className="w-10 h-10 mb-3 text-emerald-400/50" />
              <p className="text-sm font-medium text-slate-200">
                No {filter !== 'all' ? filter : ''}{' '}
                {tab === 'active' ? 'active alarms' : 'historical alarms'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                All monitored systems within normal thresholds
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {filteredAlarms.map((alarm, index) => (
                <div
                  key={`${alarm.id}-${alarm.timestamp}-${index}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium uppercase border ${
                          alarm.severity === 'critical'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : alarm.severity === 'warning'
                              ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              : 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'
                        }`}
                      >
                        {alarm.severity}
                      </span>
                      <span className="text-xs text-slate-400">{alarm.system}</span>
                      <span className="flex items-center gap-1 text-xs font-mono text-slate-500 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {alarm.timestamp > 0 ? format(new Date(alarm.timestamp), 'HH:mm:ss') : '--:--:--'}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-100">{alarm.message}</p>
                    {alarm.acknowledged && (
                      <div className="flex items-center gap-1 text-xs text-emerald-400 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Acknowledged</span>
                      </div>
                    )}
                  </div>
                  {tab === 'active' && !alarm.acknowledged && (
                    <button
                      type="button"
                      onClick={() => acknowledgeAlarm(alarm.id)}
                      className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium transition-colors shrink-0"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
