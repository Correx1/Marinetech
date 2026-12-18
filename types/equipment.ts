export interface EquipmentState {
  id: string;
  name: string;
  type: 'pump' | 'generator' | 'engine' | 'compressor' | 'valve' | 'cooler' | 'purifier';
  status: 'running' | 'stopped' | 'starting' | 'stopping' | 'fault' | 'standby';
  runningHours: number;
  autoMode: boolean;
  localControl: boolean;
  speed?: number; // RPM for engines/pumps
  pressure?: number; // bar
  temperature?: number; // °C
  flow?: number; // m³/h or L/min
  load?: number; // percentage
  transitionRemainingSec?: number; // deterministic starting/stopping countdown
  powerDrawKW?: number; // electrical bus load when running
}

export interface SystemState {
  mainEngine: EquipmentState;
  lubeOilPump: EquipmentState;
  lubeOilStandbyPump: EquipmentState;
  htCoolingPump: EquipmentState;
  ltCoolingPump: EquipmentState;
  fuelOilPump: EquipmentState;
  startingAirCompressor: EquipmentState;
  turningGear: EquipmentState;
  generators: EquipmentState[];
  fuelTransferPump: EquipmentState;
  hfoPurifier: EquipmentState;
  ballastPump: EquipmentState;
  firePump: EquipmentState;
}

export interface Interlock {
  id: string;
  equipment: string;
  condition: string;
  active: boolean;
  reason: string;
  severity: 'critical' | 'warning' | 'info';
}

export interface OperationalSequence {
  id: string;
  name: string;
  description: string;
  steps: SequenceStep[];
  currentStep: number;
  completed: boolean;
  active: boolean;
}

export interface SequenceStep {
  id: number;
  title: string;
  description: string;
  action: string;
  completed: boolean;
  required: boolean;
  educationalNote: string;
  consequences: string;
  checkCondition?: () => boolean;
}

export interface TrendDataPoint {
  timestamp: number;
  value: number;
}

export interface TrendData {
  parameter: string;
  unit: string;
  data: TrendDataPoint[];
  color: string;
}

export interface ProcedureStep {
  step: number;
  action: string;
  warning?: string;
  note?: string;
}

export interface Procedure {
  id: string;
  title: string;
  category: 'startup' | 'shutdown' | 'emergency' | 'maintenance';
  steps: ProcedureStep[];
  warnings: string[];
}
