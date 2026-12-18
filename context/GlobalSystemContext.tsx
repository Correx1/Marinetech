'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import toast from 'react-hot-toast';
import { Interlock, SystemState } from '@/types/equipment';
import { OperatingMode, ParameterOverride, VesselData, AlarmData } from '@/types/vessel';
import {
  ActiveFaults,
  BlockedActionTip,
  EquipmentActionResult,
  EventLogEntry,
  FaultId,
  ProtectionStatus,
  QuickGuideOutput,
  ScenarioId,
  SimSpeed,
  SimulationState,
  TelegraphOrder,
  TelemetryHistoryPoint,
} from '@/types/simulation';
import { createDefaultFaults, createInitialSimulationState } from '@/lib/simulation/scenarios';
import { evaluateMainEngineInterlocks } from '@/lib/simulation/interlocks';
import { computeQuickGuide } from '@/lib/simulation/quickGuide';
import {
  commandAcknowledgeAlarm,
  commandAcknowledgeAllAlarms,
  commandClearAllFaults,
  commandClearFault,
  commandClearOverrides,
  commandEmergencyStop,
  commandInjectFault,
  commandResetEquipmentFault,
  commandSetMode,
  commandSetOverride,
  commandSetSimSpeed,
  commandSetTelegraph,
  commandSilenceHorn,
  commandStartEquipment,
  commandStopEquipment,
  commandToggleAutoMode,
  commandToggleLocalControl,
  commandTogglePaused,
  stepSimulation,
} from '@/lib/simulation/engine';
import { maritimeAudio } from '@/lib/simulation/audio';

const STORAGE_KEY = 'marinetech_sim_state_v1';
const BROADCAST_CHANNEL_NAME = 'marinetech-sim-sync';

function normalizeSimulationState(raw: unknown): SimulationState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<SimulationState>;
  const valid = Boolean(
    candidate.systemState &&
      candidate.systemState.mainEngine &&
      candidate.systemState.lubeOilPump &&
      Array.isArray(candidate.systemState.generators) &&
      candidate.vesselData &&
      candidate.vesselData.mainEngine &&
      Array.isArray(candidate.vesselData.alarms) &&
      typeof candidate.version === 'number'
  );
  if (!valid) return null;

  const full = candidate as SimulationState;
  return {
    ...full,
    currentScenario: full.currentScenario ?? 'cold-ship',
    activeFaults: full.activeFaults ?? createDefaultFaults(),
    protectionStatus: full.protectionStatus ?? 'normal',
    protectionReason: full.protectionReason ?? null,
    lubeOilLowDurationSec: full.lubeOilLowDurationSec ?? 0,
    overheatDurationSec: full.overheatDurationSec ?? 0,
  };
}

function buildBlockedTip(result: EquipmentActionResult): BlockedActionTip {
  const now = Date.now();
  const msg = result.message.toLowerCase();

  if (result.interlocks && result.interlocks.length > 0) {
    const missing = result.interlocks.map(i => i.condition).join(' • ');
    return {
      title: 'Main Engine Safety Interlocks Active',
      why: `Blocked because: ${missing}.`,
      fix: 'Clear the red interlocks in Control Room (Lube Oil >= 2.5 bar, HT & LT Cooling running, Fuel >= 4.0 bar, Starting Air >= 25 bar, Turning Gear disengaged) before starting.',
      timestamp: now,
    };
  }

  if (msg.includes('no generator running')) {
    return {
      title: 'Electrical Power Required (440V Bus Dead)',
      why: 'Auxiliary pumps and compressors require 440V AC power from the main switchboard.',
      fix: 'Start Generator 1 first in Auxiliary Switchboard or Control Room, then retry.',
      timestamp: now,
    };
  }

  if (msg.includes('local control')) {
    return {
      title: 'Equipment Locked in LOCAL Control',
      why: 'Machinery switched to LOCAL can only be operated at the local engine-side panel, preventing remote ECR commands.',
      fix: 'Click the amber LOCAL badge on the equipment card to switch it back to REMOTE.',
      timestamp: now,
    };
  }

  if (msg.includes('turning gear')) {
    return {
      title: 'Turning Gear Safety Protection',
      why: 'Engaging the turning gear while the crankshaft is spinning would shear the gear teeth.',
      fix: 'Stop the Main Engine and wait for 0 RPM before engaging Turning Gear (or disengage it before starting ME).',
      timestamp: now,
    };
  }

  return {
    title: 'Action Blocked',
    why: result.message,
    fix: 'Check equipment status (reset any FAULT) and follow the Scenario Quick Guide above.',
    timestamp: now,
  };
}

interface GlobalSystemContextType {
  // Core state
  currentScenario: ScenarioId;
  systemState: SystemState;
  vesselData: VesselData;
  connected: boolean;
  paused: boolean;
  simSpeed: SimSpeed;
  operatingMode: OperatingMode;
  overrides: ParameterOverride;
  telegraphOrder: TelegraphOrder;
  targetRpm: number;
  history: TelemetryHistoryPoint[];
  alarmHistory: AlarmData[];
  eventLog: EventLogEntry[];
  interlocks: Interlock[];
  hornSilenced: boolean;
  blackoutActive: boolean;
  activeFaults: ActiveFaults;
  protectionStatus: ProtectionStatus;
  protectionReason: string | null;
  quickGuide: QuickGuideOutput;
  guideVisible: boolean;
  toggleGuideVisible: () => void;
  lastBlockedTip: BlockedActionTip | null;
  dismissBlockedTip: () => void;

  // Sound controls
  soundEnabled: boolean;
  toggleSound: () => void;
  volume: number;
  setVolume: (vol: number) => void;
  silenceHorn: () => void;

  // Equipment & operational actions
  startEquipment: (equipmentId: string) => Promise<EquipmentActionResult>;
  stopEquipment: (equipmentId: string) => Promise<EquipmentActionResult>;
  emergencyStop: () => number;
  acknowledgeAlarm: (alarmId: string) => void;
  acknowledgeAllAlarms: () => void;
  setMode: (mode: OperatingMode) => void;
  setOverride: (override: ParameterOverride) => void;
  clearOverrides: () => void;
  setSimSpeed: (speed: SimSpeed) => void;
  togglePaused: () => void;
  loadScenario: (scenario: ScenarioId) => void;
  resetSimulation: () => void;
  toggleAutoMode: (equipmentId: string) => void;
  toggleLocalControl: (equipmentId: string) => void;
  setTelegraph: (order: TelegraphOrder, customRpm?: number) => void;
  injectFault: (faultId: FaultId) => void;
  clearFault: (faultId: FaultId) => void;
  clearAllFaults: () => void;
  resetEquipmentFault: (equipmentId: string) => void;

  // Notifications
  showNotification: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
}

const GlobalSystemContext = createContext<GlobalSystemContextType | undefined>(undefined);

export function GlobalSystemProvider({ children }: { children: ReactNode }) {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState('cold-ship')
  );
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [guideVisible, setGuideVisible] = useState(true);
  const [lastBlockedTip, setLastBlockedTip] = useState<BlockedActionTip | null>(null);

  const stateRef = useRef<SimulationState>(simState);
  const soundEnabledRef = useRef(soundEnabled);
  const volumeRef = useRef(volume);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastSavedAtRef = useRef<number>(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  const persistState = useCallback((state: SimulationState) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      lastSavedAtRef.current = Date.now();
    } catch {
      // Ignore storage quota or private mode failures
    }
  }, []);

  const broadcastState = useCallback((state: SimulationState) => {
    try {
      channelRef.current?.postMessage({ type: 'STATE_SYNC', payload: state });
    } catch {
      // Ignore broadcast channel errors
    }
  }, []);

  const commitCommand = useCallback(
    (next: SimulationState) => {
      stateRef.current = next;
      setSimState(next);
      persistState(next);
      broadcastState(next);
    },
    [persistState, broadcastState]
  );

  // Hydrate from localStorage, wire BroadcastChannel, and run 100ms simulation loop
  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          const normalized = normalizeSimulationState(parsed);
          if (normalized) {
            stateRef.current = normalized;
            setSimState(normalized);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      }
      setConnected(true);
    });

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent) => {
        const msg = event.data;
        if (msg?.type === 'STATE_SYNC') {
          const incoming = normalizeSimulationState(msg.payload);
          if (incoming && incoming.version > stateRef.current.version) {
            stateRef.current = incoming;
            setSimState(incoming);
          }
        } else if (msg?.type === 'REQUEST_STATE') {
          channel?.postMessage({ type: 'STATE_SYNC', payload: stateRef.current });
        }
      };
      channel.postMessage({ type: 'REQUEST_STATE' });
    }

    let lastTick = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const dtSeconds = (now - lastTick) / 1000;
      lastTick = now;

      const { next, newlyTriggeredAlarms } = stepSimulation(stateRef.current, dtSeconds);
      if (next !== stateRef.current) {
        stateRef.current = next;
        setSimState(next);

        if (Date.now() - lastSavedAtRef.current >= 1500) {
          persistState(next);
        }
      }

      if (newlyTriggeredAlarms.length > 0 && soundEnabledRef.current && !next.hornSilenced) {
        const hasCritical = newlyTriggeredAlarms.some(a => a.severity === 'critical');
        const hasWarning = newlyTriggeredAlarms.some(a => a.severity === 'warning');
        if (hasCritical) {
          maritimeAudio.playCriticalAlarm(volumeRef.current);
        } else if (hasWarning) {
          maritimeAudio.playWarningAlarm(volumeRef.current);
        }
      }
    }, 100);

    const handleBeforeUnload = () => {
      persistState(stateRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      channel?.close();
      channelRef.current = null;
    };
  }, [persistState]);

  const startEquipment = useCallback(
    async (equipmentId: string): Promise<EquipmentActionResult> => {
      const { next, result } = commandStartEquipment(stateRef.current, equipmentId);

      if (result.success) {
        setLastBlockedTip(null);
        commitCommand(next);
        if (soundEnabledRef.current) {
          maritimeAudio.playEquipmentStart(volumeRef.current);
        }
        toast.success(result.message, { icon: '✅', duration: 3000 });
      } else {
        setLastBlockedTip(buildBlockedTip(result));
        setGuideVisible(true);
        if (soundEnabledRef.current) {
          maritimeAudio.playWarningAlarm(volumeRef.current);
        }
        toast(result.message, {
          icon: '💡',
          duration: 3500,
          style: { background: '#0c192d', color: '#bae6fd', border: '1px solid #06b6d4' },
        });
      }

      return result;
    },
    [commitCommand]
  );

  const stopEquipment = useCallback(
    async (equipmentId: string): Promise<EquipmentActionResult> => {
      const { next, result } = commandStopEquipment(stateRef.current, equipmentId);

      if (result.success) {
        setLastBlockedTip(null);
        commitCommand(next);
        if (soundEnabledRef.current) {
          maritimeAudio.playEquipmentStop(volumeRef.current);
        }
        toast.success(result.message, { icon: '⏹️', duration: 3000 });
      } else {
        setLastBlockedTip(buildBlockedTip(result));
        setGuideVisible(true);
        toast(result.message, {
          icon: '💡',
          duration: 3500,
          style: { background: '#0c192d', color: '#bae6fd', border: '1px solid #06b6d4' },
        });
      }

      return result;
    },
    [commitCommand]
  );

  const emergencyStop = useCallback((): number => {
    const { next, stoppedCount } = commandEmergencyStop(stateRef.current);
    commitCommand(next);
    if (soundEnabledRef.current) {
      maritimeAudio.playEquipmentStop(volumeRef.current);
    }
    toast.success(`Emergency shutdown complete - halted ${stoppedCount} unit(s)`, {
      duration: 4000,
    });
    return stoppedCount;
  }, [commitCommand]);

  const acknowledgeAlarm = useCallback(
    (alarmId: string) => {
      const next = commandAcknowledgeAlarm(stateRef.current, alarmId);
      commitCommand(next);
    },
    [commitCommand]
  );

  const acknowledgeAllAlarms = useCallback(() => {
    const next = commandAcknowledgeAllAlarms(stateRef.current);
    commitCommand(next);
    toast.success('All active alarms acknowledged', { duration: 2500 });
  }, [commitCommand]);

  const silenceHorn = useCallback(() => {
    const next = commandSilenceHorn(stateRef.current);
    commitCommand(next);
  }, [commitCommand]);

  const setMode = useCallback(
    (mode: OperatingMode) => {
      const next = commandSetMode(stateRef.current, mode);
      commitCommand(next);
    },
    [commitCommand]
  );

  const setOverride = useCallback(
    (override: ParameterOverride) => {
      const next = commandSetOverride(stateRef.current, override);
      commitCommand(next);
    },
    [commitCommand]
  );

  const clearOverrides = useCallback(() => {
    const next = commandClearOverrides(stateRef.current);
    commitCommand(next);
    toast.success('Parameters reset to physics simulation', { duration: 2500 });
  }, [commitCommand]);

  const setSimSpeed = useCallback(
    (speed: SimSpeed) => {
      const next = commandSetSimSpeed(stateRef.current, speed);
      commitCommand(next);
    },
    [commitCommand]
  );

  const togglePaused = useCallback(() => {
    const next = commandTogglePaused(stateRef.current);
    commitCommand(next);
  }, [commitCommand]);

  const loadScenario = useCallback(
    (scenario: ScenarioId) => {
      const fresh = createInitialSimulationState(scenario);
      fresh.version = stateRef.current.version + 1;
      fresh.simSpeed = stateRef.current.simSpeed;
      setLastBlockedTip(null);
      commitCommand(fresh);
      if (soundEnabledRef.current) {
        maritimeAudio.playSuccess(volumeRef.current);
      }
      toast.success(`Loaded scenario: ${scenario.replace('-', ' ').toUpperCase()}`, {
        duration: 3000,
      });
    },
    [commitCommand]
  );

  const resetSimulation = useCallback(() => {
    loadScenario('cold-ship');
  }, [loadScenario]);

  const toggleAutoMode = useCallback(
    (equipmentId: string) => {
      const next = commandToggleAutoMode(stateRef.current, equipmentId);
      commitCommand(next);
    },
    [commitCommand]
  );

  const toggleLocalControl = useCallback(
    (equipmentId: string) => {
      const next = commandToggleLocalControl(stateRef.current, equipmentId);
      commitCommand(next);
    },
    [commitCommand]
  );

  const setTelegraph = useCallback(
    (order: TelegraphOrder, customRpm?: number) => {
      const next = commandSetTelegraph(stateRef.current, order, customRpm);
      commitCommand(next);
      if (soundEnabledRef.current) {
        maritimeAudio.playTelegraphBell(volumeRef.current);
      }
    },
    [commitCommand]
  );

  const injectFault = useCallback(
    (faultId: FaultId) => {
      const next = commandInjectFault(stateRef.current, faultId);
      commitCommand(next);
      const isCritical = faultId === 'lube-oil-pump-trip' || faultId === 'generator-blackout';
      if (isCritical) {
        toast.error(`Fault injected: ${faultId.replace(/-/g, ' ')}`, { icon: '🚨', duration: 4000 });
        if (soundEnabledRef.current) maritimeAudio.playCriticalAlarm(volumeRef.current);
      } else {
        toast(`Fault injected: ${faultId.replace(/-/g, ' ')}`, {
          icon: '⚠️',
          duration: 4000,
          style: { background: '#f59e0b', color: '#fff' },
        });
        if (soundEnabledRef.current) maritimeAudio.playWarningAlarm(volumeRef.current);
      }
    },
    [commitCommand]
  );

  const clearFault = useCallback(
    (faultId: FaultId) => {
      const next = commandClearFault(stateRef.current, faultId);
      commitCommand(next);
      toast.success(`Cleared fault: ${faultId.replace(/-/g, ' ')}`, { duration: 2500 });
    },
    [commitCommand]
  );

  const clearAllFaults = useCallback(() => {
    const next = commandClearAllFaults(stateRef.current);
    commitCommand(next);
    toast.success('All active faults cleared', { duration: 2500 });
  }, [commitCommand]);

  const resetEquipmentFault = useCallback(
    (equipmentId: string) => {
      const next = commandResetEquipmentFault(stateRef.current, equipmentId);
      commitCommand(next);
      toast.success('Equipment fault reset', { duration: 2500 });
    },
    [commitCommand]
  );

  const showNotification = useCallback(
    (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
      const options = { duration: 4000 };

      switch (type) {
        case 'success':
          toast.success(message, { ...options, icon: '✅' });
          if (soundEnabledRef.current) maritimeAudio.playSuccess(volumeRef.current);
          break;
        case 'error':
          toast.error(message, { ...options, icon: '🚨' });
          if (soundEnabledRef.current) maritimeAudio.playCriticalAlarm(volumeRef.current);
          break;
        case 'warning':
          toast(message, {
            ...options,
            icon: '⚠️',
            style: { background: '#f59e0b', color: '#fff' },
          });
          if (soundEnabledRef.current) maritimeAudio.playWarningAlarm(volumeRef.current);
          break;
        case 'info':
          toast(message, {
            ...options,
            icon: 'ℹ️',
            style: { background: '#3b82f6', color: '#fff' },
          });
          break;
      }
    },
    []
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled(prev => {
      const nextVal = !prev;
      toast(nextVal ? 'Sound enabled' : 'Sound disabled', {
        icon: nextVal ? '🔊' : '🔇',
        duration: 2000,
      });
      return nextVal;
    });
  }, []);

  const toggleGuideVisible = useCallback(() => {
    setGuideVisible(prev => !prev);
  }, []);

  const dismissBlockedTip = useCallback(() => {
    setLastBlockedTip(null);
  }, []);

  const interlocks = useMemo(
    () => evaluateMainEngineInterlocks(simState.systemState),
    [simState.systemState]
  );

  const quickGuide = useMemo(
    () => computeQuickGuide(simState, interlocks),
    [simState, interlocks]
  );

  const value = useMemo<GlobalSystemContextType>(
    () => ({
      currentScenario: simState.currentScenario,
      systemState: simState.systemState,
      vesselData: simState.vesselData,
      connected,
      paused: simState.paused,
      simSpeed: simState.simSpeed,
      operatingMode: simState.operatingMode,
      overrides: simState.overrides,
      telegraphOrder: simState.telegraphOrder,
      targetRpm: simState.targetRpm,
      history: simState.history,
      alarmHistory: simState.alarmHistory,
      eventLog: simState.eventLog,
      interlocks,
      hornSilenced: simState.hornSilenced,
      blackoutActive: simState.blackoutActive,
      activeFaults: simState.activeFaults,
      protectionStatus: simState.protectionStatus,
      protectionReason: simState.protectionReason,
      quickGuide,
      guideVisible,
      toggleGuideVisible,
      lastBlockedTip,
      dismissBlockedTip,
      soundEnabled,
      toggleSound,
      volume,
      setVolume,
      silenceHorn,
      startEquipment,
      stopEquipment,
      emergencyStop,
      acknowledgeAlarm,
      acknowledgeAllAlarms,
      setMode,
      setOverride,
      clearOverrides,
      setSimSpeed,
      togglePaused,
      loadScenario,
      resetSimulation,
      toggleAutoMode,
      toggleLocalControl,
      setTelegraph,
      injectFault,
      clearFault,
      clearAllFaults,
      resetEquipmentFault,
      showNotification,
    }),
    [
      simState,
      connected,
      interlocks,
      quickGuide,
      guideVisible,
      toggleGuideVisible,
      lastBlockedTip,
      dismissBlockedTip,
      soundEnabled,
      toggleSound,
      volume,
      silenceHorn,
      startEquipment,
      stopEquipment,
      emergencyStop,
      acknowledgeAlarm,
      acknowledgeAllAlarms,
      setMode,
      setOverride,
      clearOverrides,
      setSimSpeed,
      togglePaused,
      loadScenario,
      resetSimulation,
      toggleAutoMode,
      toggleLocalControl,
      setTelegraph,
      injectFault,
      clearFault,
      clearAllFaults,
      resetEquipmentFault,
      showNotification,
    ]
  );

  return <GlobalSystemContext.Provider value={value}>{children}</GlobalSystemContext.Provider>;
}

export function useGlobalSystem() {
  const context = useContext(GlobalSystemContext);
  if (context === undefined) {
    throw new Error('useGlobalSystem must be used within a GlobalSystemProvider');
  }
  return context;
}
