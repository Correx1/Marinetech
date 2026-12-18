'use client';

import { useGlobalSystem } from '@/context/GlobalSystemContext';

export function useRealtimeData() {
  const ctx = useGlobalSystem();

  return {
    currentScenario: ctx.currentScenario,
    data: ctx.vesselData,
    systemState: ctx.systemState,
    connected: ctx.connected,
    paused: ctx.paused,
    simSpeed: ctx.simSpeed,
    operatingMode: ctx.operatingMode,
    overrides: ctx.overrides,
    history: ctx.history,
    alarmHistory: ctx.alarmHistory,
    eventLog: ctx.eventLog,
    interlocks: ctx.interlocks,
    activeFaults: ctx.activeFaults,
    protectionStatus: ctx.protectionStatus,
    protectionReason: ctx.protectionReason,
    telegraphOrder: ctx.telegraphOrder,
    targetRpm: ctx.targetRpm,
    blackoutActive: ctx.blackoutActive,
    hornSilenced: ctx.hornSilenced,
    quickGuide: ctx.quickGuide,
    guideVisible: ctx.guideVisible,
    toggleGuideVisible: ctx.toggleGuideVisible,
    lastBlockedTip: ctx.lastBlockedTip,
    dismissBlockedTip: ctx.dismissBlockedTip,
    setMode: ctx.setMode,
    setOverride: ctx.setOverride,
    clearOverrides: ctx.clearOverrides,
    acknowledgeAlarm: ctx.acknowledgeAlarm,
    acknowledgeAllAlarms: ctx.acknowledgeAllAlarms,
    loadScenario: ctx.loadScenario,
    setSimSpeed: ctx.setSimSpeed,
    togglePaused: ctx.togglePaused,
    injectFault: ctx.injectFault,
    clearFault: ctx.clearFault,
    clearAllFaults: ctx.clearAllFaults,
    resetEquipmentFault: ctx.resetEquipmentFault,
    setTelegraph: ctx.setTelegraph,
    toggleAutoMode: ctx.toggleAutoMode,
    toggleLocalControl: ctx.toggleLocalControl,
    silenceHorn: ctx.silenceHorn,
  };
}
