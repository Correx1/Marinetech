import { SystemState } from '@/types/equipment';
import {
  ActiveFaults,
  FaultId,
  ScenarioId,
  SimulationState,
  TelegraphOrder,
} from '@/types/simulation';
import { AlarmData, VesselData } from '@/types/vessel';

export const TELEGRAPH_RPM_MAP: Record<TelegraphOrder, number> = {
  STOP: 0,
  DEAD_SLOW: 35,
  SLOW: 55,
  HALF: 75,
  FULL: 85,
};

export const AUXILIARY_EQUIPMENT_IDS: readonly string[] = [
  'lube-oil-pump',
  'lube-oil-standby-pump',
  'ht-cooling-pump',
  'lt-cooling-pump',
  'fuel-oil-pump',
  'starting-air-compressor',
  'fuel-transfer-pump',
  'ballast-pump',
  'fire-pump',
];

export const FAULT_METADATA: {
  id: FaultId;
  label: string;
  description: string;
  severity: 'warning' | 'critical';
}[] = [
  {
    id: 'lube-oil-pump-trip',
    label: 'Main Lube Oil Pump Trip',
    description: 'Trips main lube oil pump; tests standby auto-start or bearing protection auto-trip',
    severity: 'critical',
  },
  {
    id: 'cyl-3-injector-fault',
    label: 'Cylinder #3 Injector Fault',
    description: 'Causes severe overheating on Cylinder #3 leading to engine Auto-Slowdown',
    severity: 'warning',
  },
  {
    id: 'ht-cooler-fouling',
    label: 'HT Cooler Fouling',
    description: 'Degrades cooling heat transfer, raising HT jacket water & cylinder temperatures',
    severity: 'warning',
  },
  {
    id: 'generator-blackout',
    label: 'Main Switchboard Blackout',
    description: 'Trips all running generators causing total bus power loss and auxiliary trip',
    severity: 'critical',
  },
];

export const SCENARIO_METADATA: { id: ScenarioId; label: string; description: string }[] = [
  {
    id: 'cold-ship',
    label: 'Cold Ship',
    description: 'All machinery stopped at ambient temperature; start from Generator 1',
  },
  {
    id: 'port-standby',
    label: 'Port Standby',
    description: 'Generator 1 and all support pumps running; Main Engine ready to start',
  },
  {
    id: 'sea-passage',
    label: 'Sea Passage',
    description: 'Normal cruising at 85 RPM (67% MCR) with 2 generators load-sharing',
  },
  {
    id: 'emergency-blackout',
    label: 'Blackout',
    description: 'Total main switchboard power loss; recover power and essential services',
  },
];

export function createDefaultFaults(): ActiveFaults {
  return {
    'lube-oil-pump-trip': false,
    'cyl-3-injector-fault': false,
    'ht-cooler-fouling': false,
    'generator-blackout': false,
  };
}

export function createColdShipSystemState(): SystemState {
  return {
    mainEngine: {
      id: 'main-engine',
      name: 'Main Engine',
      type: 'engine',
      status: 'stopped',
      runningHours: 45230.5,
      autoMode: true,
      localControl: false,
      speed: 0,
      load: 0,
    },
    lubeOilPump: {
      id: 'lube-oil-pump',
      name: 'Lube Oil Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 12450.2,
      autoMode: true,
      localControl: false,
      pressure: 0,
      flow: 0,
      powerDrawKW: 35,
    },
    lubeOilStandbyPump: {
      id: 'lube-oil-standby-pump',
      name: 'Lube Oil Standby Pump',
      type: 'pump',
      status: 'standby',
      runningHours: 8230.1,
      autoMode: true,
      localControl: false,
      pressure: 0,
      flow: 0,
      powerDrawKW: 35,
    },
    htCoolingPump: {
      id: 'ht-cooling-pump',
      name: 'HT Cooling Water Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 11890.3,
      autoMode: true,
      localControl: false,
      flow: 0,
      pressure: 0,
      powerDrawKW: 30,
    },
    ltCoolingPump: {
      id: 'lt-cooling-pump',
      name: 'LT Cooling Water Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 11920.5,
      autoMode: true,
      localControl: false,
      flow: 0,
      pressure: 0,
      powerDrawKW: 30,
    },
    fuelOilPump: {
      id: 'fuel-oil-pump',
      name: 'Fuel Oil Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 13560.8,
      autoMode: true,
      localControl: false,
      pressure: 0,
      flow: 0,
      powerDrawKW: 20,
    },
    startingAirCompressor: {
      id: 'starting-air-compressor',
      name: 'Starting Air Compressor',
      type: 'compressor',
      status: 'standby',
      runningHours: 5670.2,
      autoMode: true,
      localControl: false,
      pressure: 28,
      powerDrawKW: 45,
    },
    turningGear: {
      id: 'turning-gear',
      name: 'Turning Gear',
      type: 'engine',
      status: 'stopped',
      runningHours: 450.5,
      autoMode: false,
      localControl: false,
    },
    generators: [
      {
        id: 'generator-1',
        name: 'Generator 1',
        type: 'generator',
        status: 'stopped',
        runningHours: 12450.0,
        autoMode: true,
        localControl: false,
        load: 0,
        speed: 0,
      },
      {
        id: 'generator-2',
        name: 'Generator 2',
        type: 'generator',
        status: 'stopped',
        runningHours: 11230.0,
        autoMode: true,
        localControl: false,
        load: 0,
        speed: 0,
      },
      {
        id: 'generator-3',
        name: 'Generator 3',
        type: 'generator',
        status: 'stopped',
        runningHours: 13890.0,
        autoMode: true,
        localControl: false,
        load: 0,
        speed: 0,
      },
    ],
    fuelTransferPump: {
      id: 'fuel-transfer-pump',
      name: 'Fuel Transfer Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 3450.0,
      autoMode: true,
      localControl: false,
      flow: 0,
      powerDrawKW: 25,
    },
    ballastPump: {
      id: 'ballast-pump',
      name: 'Ballast Pump',
      type: 'pump',
      status: 'stopped',
      runningHours: 2340.0,
      autoMode: true,
      localControl: false,
      flow: 0,
      powerDrawKW: 65,
    },
    firePump: {
      id: 'fire-pump',
      name: 'Fire Pump',
      type: 'pump',
      status: 'standby',
      runningHours: 120.5,
      autoMode: true,
      localControl: false,
      pressure: 0,
      powerDrawKW: 75,
    },
  };
}

function buildColdVesselData(now: number, systemState: SystemState): VesselData {
  return {
    mainEngine: {
      rpm: 0,
      power: 0,
      load: 0,
      fuelConsumption: 0,
      cylinderTemps: [28, 28, 28, 28, 28, 28],
      exhaustTemp: 28,
      turboRPM: 0,
      turboTemp: 28,
      scavengeAirPressure: 0,
      scavengeAirTemp: 26,
      timestamp: now,
    },
    auxiliary: {
      generators: systemState.generators.map((gen, idx) => ({
        id: idx + 1,
        running: gen.status === 'running',
        load: gen.load || 0,
        power: Math.round(((gen.load || 0) / 100) * 750),
        frequency: gen.status === 'running' ? 60 : 0,
        voltage: gen.status === 'running' ? 440 : 0,
        runningHours: gen.runningHours,
      })),
      timestamp: now,
    },
    cooling: {
      htInletTemp: 26,
      htOutletTemp: 28,
      ltInletTemp: 25,
      ltOutletTemp: 26,
      seaWaterTemp: 25,
      flowRate: systemState.htCoolingPump.flow || 0,
      timestamp: now,
    },
    lubeOil: {
      pressure: systemState.lubeOilPump.pressure || 0,
      temperature: 30,
      condition: 94,
      flowRate: systemState.lubeOilPump.flow || 0,
      timestamp: now,
    },
    environmental: {
      nox: 0,
      sox: 0,
      fuelSulfurContent: 0.1,
      eeoi: 0,
      timestamp: now,
    },
    alarms: [],
  };
}

export function createInitialSimulationState(scenario: ScenarioId = 'cold-ship'): SimulationState {
  const now = Date.now();
  const systemState = createColdShipSystemState();

  if (scenario === 'cold-ship') {
    const vesselData = buildColdVesselData(now, systemState);
    return {
      currentScenario: 'cold-ship',
      systemState,
      vesselData,
      operatingMode: 'normal',
      overrides: {},
      activeFaults: createDefaultFaults(),
      telegraphOrder: 'STOP',
      targetRpm: 0,
      simSpeed: 1,
      paused: false,
      hornSilenced: false,
      alarmHistory: [],
      eventLog: [
        {
          id: `evt-init-${now}`,
          timestamp: now,
          level: 'info',
          system: 'System',
          message: 'Cold Ship scenario initialized. Start Generator 1 to energize main switchboard.',
        },
      ],
      history: [],
      simElapsedSeconds: 0,
      lastUpdatedAt: now,
      version: 1,
      blackoutActive: false,
      protectionStatus: 'normal',
      protectionReason: null,
      lubeOilLowDurationSec: 0,
      overheatDurationSec: 0,
    };
  }

  if (scenario === 'port-standby') {
    // 450 + 35 + 30 + 30 + 20 = 565 kW -> 75.3% on 1 generator (750 kW)
    systemState.generators[0].status = 'running';
    systemState.generators[0].load = 75.3;
    systemState.generators[0].speed = 1500;
    systemState.lubeOilPump.status = 'running';
    systemState.lubeOilPump.pressure = 2.7;
    systemState.lubeOilPump.flow = 250;
    systemState.htCoolingPump.status = 'running';
    systemState.htCoolingPump.flow = 180;
    systemState.htCoolingPump.pressure = 2.5;
    systemState.ltCoolingPump.status = 'running';
    systemState.ltCoolingPump.flow = 200;
    systemState.ltCoolingPump.pressure = 2.2;
    systemState.fuelOilPump.status = 'running';
    systemState.fuelOilPump.pressure = 6.5;
    systemState.fuelOilPump.flow = 120;
    systemState.startingAirCompressor.pressure = 28;

    const vesselData = buildColdVesselData(now, systemState);
    vesselData.cooling.htInletTemp = 62;
    vesselData.cooling.htOutletTemp = 72;
    vesselData.cooling.ltInletTemp = 31;
    vesselData.cooling.ltOutletTemp = 35;
    vesselData.lubeOil.temperature = 44;

    return {
      currentScenario: 'port-standby',
      systemState,
      vesselData,
      operatingMode: 'normal',
      overrides: {},
      activeFaults: createDefaultFaults(),
      telegraphOrder: 'STOP',
      targetRpm: 0,
      simSpeed: 1,
      paused: false,
      hornSilenced: false,
      alarmHistory: [],
      eventLog: [
        {
          id: `evt-init-${now}`,
          timestamp: now,
          level: 'success',
          system: 'Main Engine',
          message: 'Port Standby initialized. All pre-start interlocks satisfied.',
        },
      ],
      history: [],
      simElapsedSeconds: 0,
      lastUpdatedAt: now,
      version: 1,
      blackoutActive: false,
      protectionStatus: 'normal',
      protectionReason: null,
      lubeOilLowDurationSec: 0,
      overheatDurationSec: 0,
    };
  }

  if (scenario === 'sea-passage') {
    // 565 kW shared across 2 generators = 282.5 kW each = 37.7%
    systemState.generators[0].status = 'running';
    systemState.generators[0].load = 37.7;
    systemState.generators[0].speed = 1500;
    systemState.generators[1].status = 'running';
    systemState.generators[1].load = 37.7;
    systemState.generators[1].speed = 1500;
    systemState.lubeOilPump.status = 'running';
    systemState.lubeOilPump.pressure = 2.7;
    systemState.lubeOilPump.flow = 250;
    systemState.htCoolingPump.status = 'running';
    systemState.htCoolingPump.flow = 180;
    systemState.htCoolingPump.pressure = 2.5;
    systemState.ltCoolingPump.status = 'running';
    systemState.ltCoolingPump.flow = 200;
    systemState.ltCoolingPump.pressure = 2.2;
    systemState.fuelOilPump.status = 'running';
    systemState.fuelOilPump.pressure = 6.5;
    systemState.fuelOilPump.flow = 120;
    systemState.startingAirCompressor.pressure = 29;
    systemState.mainEngine.status = 'running';
    systemState.mainEngine.speed = 85;
    systemState.mainEngine.load = 66.9;

    const rpm = 85;
    const load = 66.9;
    const power = Math.round(9480 * Math.pow(rpm / 127, 3));
    const sfoc = 171.6;
    const fuelConsumption = Math.round(((power * sfoc) / 1000) * 10) / 10;
    const vesselData = buildColdVesselData(now, systemState);
    vesselData.mainEngine = {
      rpm,
      power,
      load,
      fuelConsumption,
      cylinderTemps: [406, 409, 407, 411, 405, 408],
      exhaustTemp: 348,
      turboRPM: 16031,
      turboTemp: 334,
      scavengeAirPressure: 2.9,
      scavengeAirTemp: 44,
      timestamp: now,
    };
    vesselData.cooling = {
      htInletTemp: 71,
      htOutletTemp: 82,
      ltInletTemp: 33,
      ltOutletTemp: 40,
      seaWaterTemp: 22,
      flowRate: 180,
      timestamp: now,
    };
    vesselData.lubeOil = {
      pressure: 2.7,
      temperature: 50,
      condition: 94,
      flowRate: 250,
      timestamp: now,
    };
    vesselData.environmental = {
      nox: 14.2,
      sox: 2.0,
      fuelSulfurContent: 0.1,
      eeoi: Math.round(((fuelConsumption * 3.114) / (power * 0.001)) * 100) / 100,
      timestamp: now,
    };

    return {
      currentScenario: 'sea-passage',
      systemState,
      vesselData,
      operatingMode: 'normal',
      overrides: {},
      activeFaults: createDefaultFaults(),
      telegraphOrder: 'FULL',
      targetRpm: 85,
      simSpeed: 1,
      paused: false,
      hornSilenced: false,
      alarmHistory: [],
      eventLog: [
        {
          id: `evt-init-${now}`,
          timestamp: now,
          level: 'success',
          system: 'Main Engine',
          message: 'Sea Passage initialized at 85 RPM (66.9% MCR).',
        },
      ],
      history: [],
      simElapsedSeconds: 0,
      lastUpdatedAt: now,
      version: 1,
      blackoutActive: false,
      protectionStatus: 'normal',
      protectionReason: null,
      lubeOilLowDurationSec: 0,
      overheatDurationSec: 0,
    };
  }

  // emergency-blackout
  const blackoutAlarm: AlarmData = {
    id: 'bus-blackout',
    severity: 'critical',
    message: 'CRITICAL: Main Switchboard Blackout - Zero electrical bus power!',
    system: 'Electrical Bus',
    timestamp: now,
    acknowledged: false,
  };
  const vesselData = buildColdVesselData(now, systemState);
  vesselData.alarms = [blackoutAlarm];

  return {
    currentScenario: 'emergency-blackout',
    systemState,
    vesselData,
    operatingMode: 'normal',
    overrides: {},
    activeFaults: createDefaultFaults(),
    telegraphOrder: 'STOP',
    targetRpm: 0,
    simSpeed: 1,
    paused: false,
    hornSilenced: false,
    alarmHistory: [blackoutAlarm],
    eventLog: [
      {
        id: `evt-init-${now}`,
        timestamp: now,
        level: 'critical',
        system: 'Electrical Bus',
        message: 'BLACKOUT: All main generators tripped! Start Generator 1 to restore power.',
      },
    ],
    history: [],
    simElapsedSeconds: 0,
    lastUpdatedAt: now,
    version: 1,
    blackoutActive: true,
    protectionStatus: 'normal',
    protectionReason: null,
    lubeOilLowDurationSec: 0,
    overheatDurationSec: 0,
  };
}
