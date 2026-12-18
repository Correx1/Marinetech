import { Interlock, SystemState } from '@/types/equipment';
import { AlarmData, OperatingMode, ParameterOverride, VesselData } from '@/types/vessel';

export type ScenarioId = 'cold-ship' | 'port-standby' | 'sea-passage' | 'emergency-blackout';

export type SimSpeed = 1 | 2 | 5 | 10;

export type TelegraphOrder = 'STOP' | 'DEAD_SLOW' | 'SLOW' | 'HALF' | 'FULL';

export type ProtectionStatus = 'normal' | 'slowdown' | 'shutdown';

export type FaultId =
  | 'lube-oil-pump-trip'
  | 'cyl-3-injector-fault'
  | 'ht-cooler-fouling'
  | 'generator-blackout';

export type ActiveFaults = Record<FaultId, boolean>;

export interface EventLogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'warning' | 'critical' | 'success';
  system: string;
  message: string;
}

export interface TelemetryHistoryPoint {
  timestamp: number;
  rpm: number;
  load: number;
  power: number;
  exhaustTemp: number;
  avgCylTemp: number;
  lubeOilPressure: number;
  htOutletTemp: number;
  totalBusKW: number;
}

export interface EquipmentActionResult {
  success: boolean;
  message: string;
  interlocks?: Interlock[];
}

export type QuickGuideStatus = 'guide' | 'waiting' | 'warning' | 'critical' | 'complete';

export interface QuickGuideChecklistItem {
  id: string;
  label: string;
  done: boolean;
  current: boolean;
}

export interface QuickGuideOutput {
  scenarioId: ScenarioId;
  scenarioLabel: string;
  badge: string;
  title: string;
  action: string;
  why: string;
  status: QuickGuideStatus;
  progressText?: string;
  targetRoute?: string;
  targetRouteLabel?: string;
  steps: QuickGuideChecklistItem[];
}

export interface BlockedActionTip {
  title: string;
  why: string;
  fix: string;
  timestamp: number;
}

export interface SimulationState {
  currentScenario: ScenarioId;
  systemState: SystemState;
  vesselData: VesselData;
  operatingMode: OperatingMode;
  overrides: ParameterOverride;
  activeFaults: ActiveFaults;
  telegraphOrder: TelegraphOrder;
  targetRpm: number;
  simSpeed: SimSpeed;
  paused: boolean;
  hornSilenced: boolean;
  alarmHistory: AlarmData[];
  eventLog: EventLogEntry[];
  history: TelemetryHistoryPoint[];
  simElapsedSeconds: number;
  lastUpdatedAt: number;
  version: number;
  blackoutActive: boolean;
  protectionStatus: ProtectionStatus;
  protectionReason: string | null;
  lubeOilLowDurationSec: number;
  overheatDurationSec: number;
}
