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
  ActiveDrillState,
  ActiveFaults,
  BlockedActionTip,
  DrillId,
  EnvironmentalConditions,
  EquipmentActionResult,
  EventLogEntry,
  FaultId,
  FuelSystemState,
  ProtectionStatus,
  QuickGuideOutput,
  ScenarioId,
  SimSpeed,
  SimulationState,
  TelegraphOrder,
  TelemetryHistoryPoint,
  TimedOperationsState,
} from '@/types/simulation';
import {
  createColdShipSystemState,
  createDefaultConditions,
  createDefaultFaults,
  createDefaultFuelSystem,
  createDefaultOperations,
  createInitialSimulationState,
} from '@/lib/simulation/scenarios';
import { evaluateMainEngineInterlocks } from '@/lib/simulation/interlocks';
import { computeQuickGuide } from '@/lib/simulation/quickGuide';
import {
  commandAcknowledgeAlarm,
  commandAcknowledgeAllAlarms,
  commandClearAllFaults,
  commandClearFault,
  commandClearOverrides,
  commandDischargeScavengeCo2,
  commandDrainSludgeTank,
  commandEmergencyStop,
  commandInjectFault,
  commandResetEquipmentFault,
  commandSetConditions,
  commandSetMode,
  commandSetOverride,
  commandSetSimSpeed,
  commandSetTelegraph,
  commandSilenceHorn,
  commandStartBlowThrough,
  commandStartDrill,
  commandStartEquipment,
  commandStopDrill,
  commandStopEquipment,
  commandToggleAutoMode,
  commandToggleJacketPreheat,
  commandToggleLocalControl,
  commandTogglePaused,
  commandTogglePurifierHeater,
  commandTriggerDesludge,
  stepSimulation,
} from '@/lib/simulation/engine';
import { maritimeAudio } from '@/lib/simulation/audio';
import {
  EDUCATION_CARDS,
  EducationCardId,
  EducationCardInstance,
} from '@/lib/simulation/educationCards';

const STORAGE_KEY = 'marinetech_sim_state_v1';
const QUIZ_STORAGE_KEY = 'marinetech_mastered_quizzes_v1';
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
  const fallbackSys = createColdShipSystemState();
  return {
    ...full,
    systemState: {
      ...fallbackSys,
      ...full.systemState,
      hfoPurifier: full.systemState.hfoPurifier ?? fallbackSys.hfoPurifier,
    },
    currentScenario: full.currentScenario ?? 'cold-ship',
    activeFaults: { ...createDefaultFaults(), ...(full.activeFaults ?? {}) },
    conditions: { ...createDefaultConditions(), ...(full.conditions ?? {}) },
    operations: { ...createDefaultOperations(), ...(full.operations ?? {}) },
    fuelSystem: { ...createDefaultFuelSystem(full.currentScenario), ...(full.fuelSystem ?? {}) },
    activeDrill: full.activeDrill ?? null,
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

  if (msg.includes('already full')) {
    return {
      title: 'Starting Air Bottle Already Full (30.0 bar)',
      why: 'In AUTO mode, the compressor pressure switch cuts out at 30.0 bar and automatically restarts below 25.0 bar. Starting air is already READY for Main Engine start.',
      fix: 'No action needed for Main Engine start — or switch Starting Air Compressor to MANUAL in Controls to force-run it.',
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
  conditions: EnvironmentalConditions;
  operations: TimedOperationsState;
  fuelSystem: FuelSystemState;
  activeDrill: ActiveDrillState | null;
  lubeOilLowDurationSec: number;
  overheatDurationSec: number;
  protectionStatus: ProtectionStatus;
  protectionReason: string | null;
  quickGuide: QuickGuideOutput;
  guideVisible: boolean;
  toggleGuideVisible: () => void;
  lastBlockedTip: BlockedActionTip | null;
  dismissBlockedTip: () => void;

  // Troubleshooting & Education debrief system
  activeEducationCard: EducationCardInstance | null;
  educationModalOpen: boolean;
  educationHistory: EducationCardId[];
  masteredQuizIds: EducationCardId[];
  openEducationCard: (
    cardId?: EducationCardId,
    phase?: 'active' | 'resolved',
    contextNote?: string
  ) => void;
  closeEducationModal: () => void;
  dismissEducationBanner: () => void;
  recordQuizMastery: (cardId: EducationCardId) => void;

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
  setConditions: (partial: Partial<EnvironmentalConditions>) => void;
  startBlowThrough: () => void;
  toggleJacketPreheat: () => void;
  dischargeScavengeCo2: () => void;
  startDrill: (drillId: DrillId) => void;
  stopDrill: () => void;
  triggerDesludge: () => void;
  togglePurifierHeater: () => void;
  drainSludgeTank: () => void;

  // Notifications
  showNotification: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
}

function syncContinuousAudio(state: SimulationState, enabled: boolean, vol: number) {
  const { systemState, vesselData, activeFaults, operations, conditions, fuelSystem } = state;
  const runningGenerators = systemState.generators.filter(g => g.status === 'running').length;
  const startingGenerators = systemState.generators.filter(g => g.status === 'starting').length;
  const runningOilPumps = [
    systemState.lubeOilPump,
    systemState.lubeOilStandbyPump,
    systemState.fuelOilPump,
    systemState.fuelTransferPump,
  ].filter(p => p.status === 'running' || p.status === 'starting').length;
  const runningWaterPumps = [
    systemState.htCoolingPump,
    systemState.ltCoolingPump,
    systemState.ballastPump,
  ].filter(p => p.status === 'running' || p.status === 'starting').length;
  const purifierRunning =
    systemState.hfoPurifier.status === 'running' || systemState.hfoPurifier.status === 'starting';

  maritimeAudio.updateEngineRoomSound({
    enabled,
    paused: state.paused,
    volume: vol,
    rpm: vesselData.mainEngine.rpm,
    load: vesselData.mainEngine.load,
    turboRpm: vesselData.mainEngine.turboRPM,
    mainEngineStatus: systemState.mainEngine.status,
    runningGenerators,
    startingGenerators,
    runningOilPumps,
    runningWaterPumps,
    purifierRpm: systemState.hfoPurifier.speed || 0,
    purifierRunning,
    desludging: fuelSystem.desludgeRemainingSec > 0,
    turningGearRunning: systemState.turningGear.status === 'running',
    airCompressorRunning:
      systemState.startingAirCompressor.status === 'running' ||
      systemState.startingAirCompressor.status === 'starting',
    firePumpRunning:
      systemState.firePump.status === 'running' || systemState.firePump.status === 'starting',
    blowThroughActive: operations.blowThroughRemainingSec > 0,
    co2Discharging: operations.scavengeCo2RemainingSec > 0,
    scavengeFire: activeFaults['scavenge-air-fire'],
    turboSurge: activeFaults['turbocharger-surge'],
    cyl3Fault: activeFaults['cyl-3-injector-fault'],
    exhaustValveLeak: activeFaults['exhaust-valve-leak'],
    bearingOverheat: activeFaults['main-bearing-overheat'] || vesselData.lubeOil.pressure < 2.2,
    fuelRackHunting: activeFaults['fuel-rack-sticking'],
    fuelStarving:
      systemState.mainEngine.status === 'running' && (systemState.fuelOilPump.pressure || 0) < 4.0,
    jacketBoiling: vesselData.cooling.htOutletTemp > 90,
    startingAirLeak: activeFaults['starting-air-leak'],
    lowLubePressure: systemState.mainEngine.status === 'running' && vesselData.lubeOil.pressure < 2.2,
    seaState: conditions.seaState,
    fuelGrade: conditions.fuelGrade,
  });
}

const GlobalSystemContext = createContext<GlobalSystemContextType | undefined>(undefined);

export function GlobalSystemProvider({ children }: { children: ReactNode }) {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState('cold-ship', 0)
  );
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [guideVisible, setGuideVisible] = useState(false);
  const [lastBlockedTip, setLastBlockedTip] = useState<BlockedActionTip | null>(null);
  const [activeEducationCard, setActiveEducationCard] =
    useState<EducationCardInstance | null>(null);
  const [educationModalOpen, setEducationModalOpen] = useState(false);
  const [educationHistory, setEducationHistory] = useState<EducationCardId[]>([]);
  const [masteredQuizIds, setMasteredQuizIds] = useState<EducationCardId[]>([]);

  const stateRef = useRef<SimulationState>(simState);
  const soundEnabledRef = useRef(soundEnabled);
  const volumeRef = useRef(volume);
  const masteredQuizIdsRef = useRef<EducationCardId[]>(masteredQuizIds);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastSavedAtRef = useRef<number>(0);

  const pushEducationEvent = useCallback(
    (
      cardId: EducationCardId,
      phase: 'active' | 'resolved',
      options?: { openModal?: boolean; contextNote?: string }
    ) => {
      setActiveEducationCard({
        cardId,
        phase,
        triggeredAt: Date.now(),
        contextNote: options?.contextNote,
      });
      setEducationHistory(prev => [cardId, ...prev.filter(id => id !== cardId)].slice(0, 12));
      if (options?.openModal) {
        setEducationModalOpen(true);
      }
    },
    []
  );

  const openEducationCard = useCallback(
    (cardId?: EducationCardId, phase: 'active' | 'resolved' = 'active', contextNote?: string) => {
      if (cardId) {
        setActiveEducationCard({
          cardId,
          phase,
          triggeredAt: Date.now(),
          contextNote,
        });
        setEducationHistory(prev => [cardId, ...prev.filter(id => id !== cardId)].slice(0, 12));
      } else {
        setActiveEducationCard(prev =>
          prev ?? {
            cardId: 'me-started-success',
            phase: 'resolved',
            triggeredAt: Date.now(),
          }
        );
      }
      setEducationModalOpen(true);
    },
    []
  );

  const closeEducationModal = useCallback(() => {
    setEducationModalOpen(false);
  }, []);

  const dismissEducationBanner = useCallback(() => {
    setActiveEducationCard(null);
    setEducationModalOpen(false);
  }, []);

  const recordQuizMastery = useCallback((cardId: EducationCardId) => {
    if (masteredQuizIdsRef.current.includes(cardId)) return;
    const next = [...masteredQuizIdsRef.current, cardId];
    masteredQuizIdsRef.current = next;
    setMasteredQuizIds(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    syncContinuousAudio(stateRef.current, soundEnabled, volumeRef.current);
  }, [soundEnabled]);

  useEffect(() => {
    volumeRef.current = volume;
    syncContinuousAudio(stateRef.current, soundEnabledRef.current, volume);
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
      syncContinuousAudio(next, soundEnabledRef.current, volumeRef.current);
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
        const savedQuizzes = window.localStorage.getItem(QUIZ_STORAGE_KEY);
        if (savedQuizzes) {
          const parsedQuizzes: unknown = JSON.parse(savedQuizzes);
          if (Array.isArray(parsedQuizzes)) {
            const validIds = parsedQuizzes.filter(
              (id): id is EducationCardId => typeof id === 'string' && id in EDUCATION_CARDS
            );
            masteredQuizIdsRef.current = validIds;
            setMasteredQuizIds(validIds);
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
    let lastHornAt = 0;
    const interval = setInterval(() => {
      const now = performance.now();
      const dtSeconds = (now - lastTick) / 1000;
      lastTick = now;

      const prevState = stateRef.current;
      const { next, newlyTriggeredAlarms } = stepSimulation(prevState, dtSeconds);
      if (next !== prevState) {
        stateRef.current = next;
        setSimState(next);

        if (Date.now() - lastSavedAtRef.current >= 1500) {
          persistState(next);
        }
      }

      syncContinuousAudio(next, soundEnabledRef.current, volumeRef.current);

      if (soundEnabledRef.current && !next.paused) {
        // One-shot mechanical / protection transition cues
        if (prevState.protectionStatus !== 'slowdown' && next.protectionStatus === 'slowdown') {
          maritimeAudio.playAutoSlowdown(volumeRef.current);
        } else if (prevState.protectionStatus !== 'shutdown' && next.protectionStatus === 'shutdown') {
          maritimeAudio.playAutoTrip(volumeRef.current);
        }

        if (!prevState.blackoutActive && next.blackoutActive) {
          maritimeAudio.playBlackoutTrip(volumeRef.current);
        }

        if (
          prevState.systemState.startingAirCompressor.status === 'running' &&
          next.systemState.startingAirCompressor.status === 'standby' &&
          (next.systemState.startingAirCompressor.pressure || 0) >= 29.9
        ) {
          maritimeAudio.playCompressorUnload(volumeRef.current);
        }

        const genJustOnline = next.systemState.generators.some(
          (g, idx) =>
            g.status === 'running' && prevState.systemState.generators[idx]?.status === 'starting'
        );
        if (genJustOnline) {
          maritimeAudio.playBreakerClose(volumeRef.current);
        }

        if (
          prevState.fuelSystem.desludgeRemainingSec <= 0 &&
          next.fuelSystem.desludgeRemainingSec > 0
        ) {
          maritimeAudio.playDesludgeShoot(volumeRef.current);
        }

        // Repeating ECR Alarm Horn loop while unacknowledged alarms exist & horn not silenced
        if (!next.hornSilenced) {
          const hasUnackedCritical = next.vesselData.alarms.some(
            a => a.severity === 'critical' && !a.acknowledged
          );
          const hasUnackedWarning = next.vesselData.alarms.some(
            a => a.severity !== 'critical' && !a.acknowledged
          );
          const nowWallMs = Date.now();
          const newCritical = newlyTriggeredAlarms.some(a => a.severity === 'critical');
          const newWarning = newlyTriggeredAlarms.some(a => a.severity !== 'critical');

          if (hasUnackedCritical && (newCritical || nowWallMs - lastHornAt >= 2600)) {
            maritimeAudio.playCriticalAlarm(volumeRef.current);
            lastHornAt = nowWallMs;
          } else if (
            !hasUnackedCritical &&
            hasUnackedWarning &&
            (newWarning || nowWallMs - lastHornAt >= 4200)
          ) {
            maritimeAudio.playWarningAlarm(volumeRef.current);
            lastHornAt = nowWallMs;
          }
        }
      }

      // Trigger automatic Troubleshooting & Chief Engineer Debrief Cards on key state transitions
      if (prevState.protectionStatus !== 'shutdown' && next.protectionStatus === 'shutdown') {
        const reasonLower = (next.protectionReason || '').toLowerCase();
        if (reasonLower.includes('fuel')) {
          pushEducationEvent('fuel-starvation-shutdown', 'active', {
            contextNote: next.protectionReason || undefined,
          });
        } else if (
          reasonLower.includes('cooling') ||
          reasonLower.includes('overheat') ||
          reasonLower.includes('jacket')
        ) {
          pushEducationEvent('cooling-loss-overheat', 'active', {
            contextNote: next.protectionReason || undefined,
          });
        } else {
          pushEducationEvent('lube-oil-auto-shutdown', 'active', {
            contextNote: next.protectionReason || undefined,
          });
        }
      } else if (prevState.protectionStatus !== 'slowdown' && next.protectionStatus === 'slowdown') {
        pushEducationEvent('auto-slowdown-thermal', 'active', {
          contextNote: next.protectionReason || undefined,
        });
      }

      if (!prevState.blackoutActive && next.blackoutActive) {
        pushEducationEvent('generator-blackout', 'active');
      }

      if (prevState.fuelSystem.serviceTankPct >= 8 && next.fuelSystem.serviceTankPct < 8) {
        pushEducationEvent('service-tank-low', 'active');
      }

      if (prevState.fuelSystem.sludgeTankPct < 85 && next.fuelSystem.sludgeTankPct >= 85) {
        pushEducationEvent('sludge-tank-high', 'active');
      }

      if (!prevState.operations.blowThroughCompleted && next.operations.blowThroughCompleted) {
        pushEducationEvent('air-blow-through-done', 'resolved');
      }

      if (
        prevState.fuelSystem.desludgeRemainingSec > 0 &&
        next.fuelSystem.desludgeRemainingSec <= 0
      ) {
        pushEducationEvent('purifier-desludge-done', 'resolved');
      }

      if (
        prevState.systemState.mainEngine.status !== 'running' &&
        next.systemState.mainEngine.status === 'running'
      ) {
        pushEducationEvent('me-started-success', 'resolved');
      }

      if (prevState.activeDrill?.status === 'active' && next.activeDrill?.status === 'passed') {
        pushEducationEvent('drill-passed', 'resolved', {
          openModal: true,
          contextNote: `${next.activeDrill.title} — Passed (${next.activeDrill.score}/100)`,
        });
      } else if (
        prevState.activeDrill?.status === 'active' &&
        next.activeDrill?.status === 'failed'
      ) {
        pushEducationEvent('drill-failed', 'resolved', {
          openModal: true,
          contextNote: `${next.activeDrill.title} — Time Expired`,
        });
      }
    }, 100);

    const handleUnlock = () => {
      maritimeAudio.unlock();
      syncContinuousAudio(stateRef.current, soundEnabledRef.current, volumeRef.current);
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });

    const handleBeforeUnload = () => {
      persistState(stateRef.current);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      maritimeAudio.stopContinuous();
      channel?.close();
      channelRef.current = null;
    };
  }, [persistState, pushEducationEvent]);

  const startEquipment = useCallback(
    async (equipmentId: string): Promise<EquipmentActionResult> => {
      maritimeAudio.unlock();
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
      maritimeAudio.unlock();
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
      setActiveEducationCard(null);
      setEducationModalOpen(false);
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
      const isCritical =
        faultId === 'lube-oil-pump-trip' ||
        faultId === 'generator-blackout' ||
        faultId === 'scavenge-air-fire' ||
        faultId === 'lt-cooling-trip' ||
        faultId === 'main-bearing-overheat';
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
      pushEducationEvent(faultId, 'active');
    },
    [commitCommand, pushEducationEvent]
  );

  const clearFault = useCallback(
    (faultId: FaultId) => {
      const next = commandClearFault(stateRef.current, faultId);
      commitCommand(next);
      toast.success(`Cleared fault: ${faultId.replace(/-/g, ' ')}`, { duration: 2500 });
      pushEducationEvent(faultId, 'resolved', {
        contextNote: 'Fault cleared — review Chief Engineer debrief & take the quick check.',
      });
    },
    [commitCommand, pushEducationEvent]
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

  const setConditions = useCallback(
    (partial: Partial<EnvironmentalConditions>) => {
      const next = commandSetConditions(stateRef.current, partial);
      commitCommand(next);
    },
    [commitCommand]
  );

  const startBlowThrough = useCallback(() => {
    maritimeAudio.unlock();
    const { next, result } = commandStartBlowThrough(stateRef.current);
    if (result.success) {
      setLastBlockedTip(null);
      commitCommand(next);
      if (soundEnabledRef.current) maritimeAudio.playEquipmentStart(volumeRef.current);
      toast.success(result.message, { duration: 3000 });
    } else {
      setLastBlockedTip(buildBlockedTip(result));
      toast(result.message, { icon: '💡', duration: 3500 });
    }
  }, [commitCommand]);

  const toggleJacketPreheat = useCallback(() => {
    const { next, result } = commandToggleJacketPreheat(stateRef.current);
    if (result.success) {
      setLastBlockedTip(null);
      commitCommand(next);
      toast.success(result.message, { duration: 2500 });
    } else {
      setLastBlockedTip(buildBlockedTip(result));
      toast(result.message, { icon: '💡', duration: 3500 });
    }
  }, [commitCommand]);

  const dischargeScavengeCo2 = useCallback(() => {
    maritimeAudio.unlock();
    const { next, result } = commandDischargeScavengeCo2(stateRef.current);
    if (result.success) {
      commitCommand(next);
      if (soundEnabledRef.current) maritimeAudio.playWarningAlarm(volumeRef.current);
      toast.success(result.message, { duration: 3000 });
    } else {
      toast(result.message, { icon: '💡', duration: 2500 });
    }
  }, [commitCommand]);

  const startDrill = useCallback(
    (drillId: DrillId) => {
      const next = commandStartDrill(stateRef.current, drillId);
      setLastBlockedTip(null);
      commitCommand(next);
      if (soundEnabledRef.current) maritimeAudio.playTelegraphBell(volumeRef.current);
      toast.success(`Timed drill started: ${next.activeDrill?.title}`, { duration: 3500 });
    },
    [commitCommand]
  );

  const stopDrill = useCallback(() => {
    const next = commandStopDrill(stateRef.current);
    commitCommand(next);
  }, [commitCommand]);

  const triggerDesludge = useCallback(() => {
    maritimeAudio.unlock();
    const { next, result } = commandTriggerDesludge(stateRef.current);
    if (result.success) {
      commitCommand(next);
      if (soundEnabledRef.current) maritimeAudio.playDesludgeShoot(volumeRef.current);
      toast.success(result.message, { duration: 2500 });
    } else {
      toast(result.message, { icon: '💡', duration: 3000 });
    }
  }, [commitCommand]);

  const togglePurifierHeater = useCallback(() => {
    maritimeAudio.unlock();
    const next = commandTogglePurifierHeater(stateRef.current);
    commitCommand(next);
  }, [commitCommand]);

  const drainSludgeTank = useCallback(() => {
    const next = commandDrainSludgeTank(stateRef.current);
    commitCommand(next);
    if (soundEnabledRef.current) maritimeAudio.playSuccess(volumeRef.current);
    toast.success('Sludge tank pumped down to 8%', { duration: 2500 });
  }, [commitCommand]);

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
    maritimeAudio.unlock();
    const nextVal = !soundEnabledRef.current;
    soundEnabledRef.current = nextVal;
    setSoundEnabled(nextVal);
    toast(nextVal ? 'Sound enabled' : 'Sound disabled', {
      icon: nextVal ? '🔊' : '🔇',
      duration: 2000,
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
      conditions: simState.conditions,
      operations: simState.operations,
      fuelSystem: simState.fuelSystem,
      activeDrill: simState.activeDrill,
      lubeOilLowDurationSec: simState.lubeOilLowDurationSec,
      overheatDurationSec: simState.overheatDurationSec,
      protectionStatus: simState.protectionStatus,
      protectionReason: simState.protectionReason,
      quickGuide,
      guideVisible,
      toggleGuideVisible,
      lastBlockedTip,
      dismissBlockedTip,
      activeEducationCard,
      educationModalOpen,
      educationHistory,
      masteredQuizIds,
      openEducationCard,
      closeEducationModal,
      dismissEducationBanner,
      recordQuizMastery,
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
      setConditions,
      startBlowThrough,
      toggleJacketPreheat,
      dischargeScavengeCo2,
      startDrill,
      stopDrill,
      triggerDesludge,
      togglePurifierHeater,
      drainSludgeTank,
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
      activeEducationCard,
      educationModalOpen,
      educationHistory,
      masteredQuizIds,
      openEducationCard,
      closeEducationModal,
      dismissEducationBanner,
      recordQuizMastery,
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
      setConditions,
      startBlowThrough,
      toggleJacketPreheat,
      dischargeScavengeCo2,
      startDrill,
      stopDrill,
      triggerDesludge,
      togglePurifierHeater,
      drainSludgeTank,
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
