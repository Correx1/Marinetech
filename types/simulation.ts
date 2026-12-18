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
  | 'generator-blackout'
  | 'scavenge-air-fire'
  | 'turbocharger-surge'
  | 'starting-air-leak'
  | 'lt-cooling-trip'
  | 'exhaust-valve-leak'
  | 'main-bearing-overheat'
  | 'fuel-rack-sticking'
  | 'purifier-bowl-trip';

export type ActiveFaults = Record<FaultId, boolean>;

export type SeaState = 'calm' | 'moderate' | 'heavy';

export type FuelGrade = 'MGO' | 'VLSFO' | 'HFO';

export interface EnvironmentalConditions {
  seaWaterTemp: number;
  seaState: SeaState;
  fuelGrade: FuelGrade;
}

export interface TimedOperationsState {
  blowThroughRemainingSec: number;
  blowThroughCompleted: boolean;
  jacketPreheatActive: boolean;
  scavengeCo2RemainingSec: number;
}

export type DrillId =
  | 'blackout-recovery'
  | 'scavenge-fire-drill'
  | 'cold-start-challenge'
  | 'lo-crisis-drill';

export interface ActiveDrillState {
  id: DrillId;
  title: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: 'active' | 'passed' | 'failed';
  hadAutoShutdown: boolean;
  score: number | null;
  summary: string | null;
}

export interface FuelSystemState {
  bunkerTankPct: number;
  settlingTankPct: number;
  serviceTankPct: number;
  sludgeTankPct: number;
  settlingTempC: number;
  purifierHeaterTempC: number;
  serviceTempC: number;
  viscometerCst: number;
  purifierHeaterActive: boolean;
  desludgeRemainingSec: number;
  desludgeCooldownSec: number;
}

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
  conditions: EnvironmentalConditions;
  operations: TimedOperationsState;
  fuelSystem: FuelSystemState;
  activeDrill: ActiveDrillState | null;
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
