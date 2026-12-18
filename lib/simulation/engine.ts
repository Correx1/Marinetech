import { EquipmentState, SystemState } from '@/types/equipment';
import {
  EventLogEntry,
  FaultId,
  ProtectionStatus,
  SimSpeed,
  SimulationState,
  TelegraphOrder,
  TelemetryHistoryPoint,
} from '@/types/simulation';
import { AlarmData, OperatingMode, ParameterOverride, VesselData } from '@/types/vessel';
import { evaluateAlarms } from '@/lib/simulation/alarms';
import {
  checkCanStartEquipment,
  findEquipmentInState,
  getEffectiveLubeOilPressure,
} from '@/lib/simulation/interlocks';
import { AUXILIARY_EQUIPMENT_IDS, TELEGRAPH_RPM_MAP } from '@/lib/simulation/scenarios';

export { findEquipmentInState };

const ENGINE_SPECS = {
  cylinders: 6,
  maxRPM: 127,
  maxPower: 9480,
};

const BASE_SHIP_LOAD_KW = 450;
const GENERATOR_RATED_KW = 750;
const AMBIENT_TEMP_C = 28;
const AMBIENT_LT_TEMP_C = 26;
const SEA_WATER_TEMP_C = 24;

function getAllEquipmentList(systemState: SystemState): EquipmentState[] {
  return [
    systemState.mainEngine,
    systemState.lubeOilPump,
    systemState.lubeOilStandbyPump,
    systemState.htCoolingPump,
    systemState.ltCoolingPump,
    systemState.fuelOilPump,
    systemState.startingAirCompressor,
    systemState.turningGear,
    systemState.fuelTransferPump,
    systemState.ballastPump,
    systemState.firePump,
    ...systemState.generators,
  ];
}

function appendLog(
  logs: EventLogEntry[],
  level: EventLogEntry['level'],
  system: string,
  message: string,
  timestamp = Date.now()
): EventLogEntry[] {
  const entry: EventLogEntry = {
    id: `evt-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    level,
    system,
    message,
  };
  return [entry, ...logs].slice(0, 100);
}

function approach(current: number, target: number, ratePerSec: number, dt: number): number {
  if (Math.abs(target - current) <= 0.0001) return target;
  const delta = ratePerSec * dt;
  if (current < target) {
    return Math.min(target, current + delta);
  }
  return Math.max(target, current - delta);
}

function smoothBlend(current: number, target: number, alphaRate: number, dt: number): number {
  const alpha = Math.min(1, alphaRate * dt);
  return current + (target - current) * alpha;
}

export function stepSimulation(
  prev: SimulationState,
  dtSeconds: number
): { next: SimulationState; newlyTriggeredAlarms: AlarmData[] } {
  if (prev.paused) {
    return { next: prev, newlyTriggeredAlarms: [] };
  }

  const dt = Math.max(0.01, Math.min(dtSeconds, 0.5)) * prev.simSpeed;
  const now = Date.now();

  const systemState: SystemState = JSON.parse(JSON.stringify(prev.systemState));
  const activeFaults = prev.activeFaults;
  let eventLog = prev.eventLog;
  let blackoutActive = prev.blackoutActive;
  let protectionStatus: ProtectionStatus = prev.protectionStatus;
  let protectionReason: string | null = prev.protectionReason;
  let lubeOilLowDurationSec = prev.lubeOilLowDurationSec;
  let overheatDurationSec = prev.overheatDurationSec;
  let telegraphOrder = prev.telegraphOrder;
  let targetRpm = prev.targetRpm;

  // 1. Advance deterministic starting/stopping transitions
  const allEquip = getAllEquipmentList(systemState);
  for (const eq of allEquip) {
    if (eq.status === 'starting' || eq.status === 'stopping') {
      const remaining = (eq.transitionRemainingSec ?? 0) - dt;
      if (remaining <= 0) {
        const nextStatus = eq.status === 'starting' ? 'running' : 'stopped';
        eq.status = nextStatus;
        delete eq.transitionRemainingSec;
        eventLog = appendLog(
          eventLog,
          nextStatus === 'running' ? 'success' : 'info',
          eq.name,
          `${eq.name} is now ${nextStatus.toUpperCase()}`,
          now
        );
      } else {
        eq.transitionRemainingSec = remaining;
      }
    }
  }

  // 2. Electrical bus & load sharing
  const runningGens = systemState.generators.filter(g => g.status === 'running');
  let totalBusKW = 0;

  if (runningGens.length === 0) {
    // Check if any electrically driven auxiliary was running or starting -> blackout trip
    let trippedAnyAux = false;
    for (const auxId of AUXILIARY_EQUIPMENT_IDS) {
      const aux = findEquipmentInState(systemState, auxId);
      if (aux && (aux.status === 'running' || aux.status === 'starting')) {
        aux.status = 'stopped';
        delete aux.transitionRemainingSec;
        trippedAnyAux = true;
      }
    }
    if (trippedAnyAux && !blackoutActive) {
      blackoutActive = true;
      eventLog = appendLog(
        eventLog,
        'critical',
        'Electrical Bus',
        'BLACKOUT: Loss of generator power tripped all electrically driven auxiliaries!',
        now
      );
    }
  } else {
    blackoutActive = false;
    let auxDemandKW = 0;
    for (const auxId of AUXILIARY_EQUIPMENT_IDS) {
      const aux = findEquipmentInState(systemState, auxId);
      if (aux && aux.status === 'running') {
        auxDemandKW += aux.powerDrawKW ?? 30;
      }
    }
    totalBusKW = BASE_SHIP_LOAD_KW + auxDemandKW;
    const kwPerGen = totalBusKW / runningGens.length;
    const targetGenLoad = Math.min(100, (kwPerGen / GENERATOR_RATED_KW) * 100);

    for (const gen of runningGens) {
      gen.load = approach(gen.load || 0, targetGenLoad, 25, dt);
      gen.speed = 1500;
    }
  }

  for (const gen of systemState.generators) {
    if (gen.status !== 'running') {
      gen.load = approach(gen.load || 0, 0, 40, dt);
      gen.speed = approach(gen.speed || 0, 0, 600, dt);
    }
  }

  // 3. Lube Oil Standby Auto-Start & Pump/Compressor dynamics (per-second rates scaled by dt)
  if (
    (systemState.mainEngine.status === 'running' || systemState.mainEngine.status === 'starting') &&
    systemState.lubeOilPump.status !== 'running' &&
    systemState.lubeOilStandbyPump.autoMode &&
    (systemState.lubeOilStandbyPump.status === 'standby' ||
      systemState.lubeOilStandbyPump.status === 'stopped') &&
    runningGens.length > 0
  ) {
    systemState.lubeOilStandbyPump.status = 'starting';
    systemState.lubeOilStandbyPump.transitionRemainingSec = 1.0;
    systemState.lubeOilStandbyPump.pressure = Math.max(
      systemState.lubeOilStandbyPump.pressure || 0,
      Math.min(2.2, (systemState.lubeOilPump.pressure || 0) * 0.85)
    );
    eventLog = appendLog(
      eventLog,
      'warning',
      'Lube Oil Standby Pump',
      'Standby Lube Oil Pump AUTO-STARTED due to main lube oil pump loss!',
      now
    );
  }

  const updatePump = (
    pump: EquipmentState,
    targetPressure: number,
    pUpRate: number,
    pDownRate: number,
    targetFlow: number,
    fUpRate: number,
    fDownRate: number
  ) => {
    if (pump.status === 'running') {
      pump.pressure = approach(pump.pressure || 0, targetPressure, pUpRate, dt);
      pump.flow = approach(pump.flow || 0, targetFlow, fUpRate, dt);
    } else if (pump.status === 'starting') {
      // Hold primed pressure while contactor closes
    } else {
      pump.pressure = approach(pump.pressure || 0, 0, pDownRate, dt);
      pump.flow = approach(pump.flow || 0, 0, fDownRate, dt);
    }
  };

  updatePump(systemState.lubeOilPump, 2.7, 0.09, 0.5, 250, 8.5, 30);
  updatePump(systemState.lubeOilStandbyPump, 2.7, 0.2, 0.5, 250, 20, 30);
  updatePump(systemState.htCoolingPump, 2.5, 0.125, 0.5, 180, 9, 30);
  updatePump(systemState.ltCoolingPump, 2.2, 0.5, 1.0, 200, 50, 80);
  updatePump(systemState.fuelOilPump, 6.5, 0.26, 1.0, 120, 4.8, 20);

  if (systemState.fuelTransferPump.status === 'running') {
    systemState.fuelTransferPump.flow = approach(systemState.fuelTransferPump.flow || 0, 80, 15, dt);
  } else {
    systemState.fuelTransferPump.flow = approach(systemState.fuelTransferPump.flow || 0, 0, 25, dt);
  }

  if (systemState.ballastPump.status === 'running') {
    systemState.ballastPump.flow = approach(systemState.ballastPump.flow || 0, 350, 45, dt);
  } else {
    systemState.ballastPump.flow = approach(systemState.ballastPump.flow || 0, 0, 60, dt);
  }

  if (systemState.firePump.status === 'running') {
    systemState.firePump.pressure = approach(systemState.firePump.pressure || 0, 7.5, 1.5, dt);
  } else {
    systemState.firePump.pressure = approach(systemState.firePump.pressure || 0, 0, 2.0, dt);
  }

  // Starting Air Compressor auto-recharge when autoMode & electrical power available
  const hasPower = runningGens.length > 0;
  const airPressure = systemState.startingAirCompressor.pressure || 0;
  if (
    hasPower &&
    systemState.startingAirCompressor.autoMode &&
    systemState.startingAirCompressor.status === 'standby' &&
    airPressure < 25
  ) {
    systemState.startingAirCompressor.status = 'running';
    eventLog = appendLog(
      eventLog,
      'info',
      'Starting Air Compressor',
      'Auto-started to recharge starting air receiver (< 25 bar)',
      now
    );
  }

  if (systemState.startingAirCompressor.status === 'running') {
    const nextAir = approach(airPressure, 30, 0.4, dt);
    systemState.startingAirCompressor.pressure = nextAir;
    if (systemState.startingAirCompressor.autoMode && nextAir >= 29.95) {
      systemState.startingAirCompressor.pressure = 30;
      systemState.startingAirCompressor.status = 'standby';
    }
  }

  // 4. Main Engine speed & load dynamics
  const nextElapsed = prev.simElapsedSeconds + dt;
  let desiredRpm = 0;

  if (systemState.mainEngine.status === 'running') {
    switch (prev.operatingMode) {
      case 'maneuvering':
        desiredRpm = 58 + Math.sin(nextElapsed * 0.25) * 14;
        break;
      case 'efficiency':
        desiredRpm = 75;
        break;
      case 'fault':
        desiredRpm = Math.max(prev.targetRpm || 85, 90);
        break;
      case 'normal':
      default:
        desiredRpm = prev.targetRpm > 0 ? prev.targetRpm : 85;
        break;
    }
    if (protectionStatus === 'slowdown') {
      desiredRpm = Math.min(desiredRpm, 45);
    }
  }

  let rpm = systemState.mainEngine.speed || 0;
  if (systemState.mainEngine.status === 'running') {
    rpm = approach(rpm, desiredRpm, rpm < desiredRpm ? 0.7 : 2.0, dt);
  } else {
    rpm = approach(rpm, 0, 2.5, dt);
  }

  // Apply RPM override if present
  if (prev.overrides.rpm !== undefined) {
    rpm = Math.max(0, Math.min(ENGINE_SPECS.maxRPM, prev.overrides.rpm));
  }

  rpm = Math.max(0, Math.min(ENGINE_SPECS.maxRPM, rpm));
  const load = (rpm / ENGINE_SPECS.maxRPM) * 100;
  systemState.mainEngine.speed = Math.round(rpm * 10) / 10;
  systemState.mainEngine.load = Math.round(load * 10) / 10;

  const power = rpm > 0.5 ? ENGINE_SPECS.maxPower * Math.pow(rpm / ENGINE_SPECS.maxRPM, 3) : 0;
  const sfoc = 170 + (load < 70 ? (70 - load) * 0.45 : 0);
  const fuelConsumption = power > 1 ? (power * sfoc) / 1000 : 0;

  // 5. Smooth thermal & telemetry model
  const isEngineWarm = rpm > 1 || systemState.mainEngine.status === 'running';
  const htRunning = systemState.htCoolingPump.status === 'running';
  const ltRunning = systemState.ltCoolingPump.status === 'running';

  const targetCylinderTemps = prev.vesselData.mainEngine.cylinderTemps.map((cur, idx) => {
    if (prev.overrides.cylinderTemp !== undefined) {
      const jitter = Math.sin(nextElapsed * 1.7 + idx) * 2.5;
      return Math.round(prev.overrides.cylinderTemp + jitter);
    }
    let target = AMBIENT_TEMP_C;
    if (isEngineWarm) {
      const coolingPenalty = htRunning ? 0 : 65;
      const coolerFoulingPenalty = activeFaults['ht-cooler-fouling'] ? 20 : 0;
      const modeFaultPenalty = prev.operatingMode === 'fault' && idx === 2 ? 85 : 0;
      const injectorFaultPenalty = activeFaults['cyl-3-injector-fault'] && idx === 2 ? 108 : 0;
      const jitter = Math.sin(nextElapsed * 0.9 + idx * 1.3) * 3.5;
      target =
        315 +
        load * 1.35 +
        coolingPenalty +
        coolerFoulingPenalty +
        modeFaultPenalty +
        injectorFaultPenalty +
        jitter;
    }
    return Math.round(smoothBlend(cur, target, isEngineWarm ? 0.35 : 0.15, dt));
  });

  const injectorExhaustPenalty =
    isEngineWarm && activeFaults['cyl-3-injector-fault'] ? 25 : 0;
  const targetExhaustTemp = isEngineWarm
    ? 240 + load * 1.6 + injectorExhaustPenalty + Math.sin(nextElapsed * 0.8) * 3
    : AMBIENT_TEMP_C;
  const exhaustTemp = Math.round(
    smoothBlend(prev.vesselData.mainEngine.exhaustTemp, targetExhaustTemp, isEngineWarm ? 0.35 : 0.15, dt)
  );

  const targetTurboRPM = isEngineWarm ? 4500 + (rpm / ENGINE_SPECS.maxRPM) * 16500 : 0;
  const turboRPM = Math.round(
    smoothBlend(prev.vesselData.mainEngine.turboRPM, targetTurboRPM, 0.45, dt)
  );

  const targetTurboTemp = isEngineWarm ? 260 + load * 1.1 : AMBIENT_TEMP_C;
  const turboTemp = Math.round(
    smoothBlend(prev.vesselData.mainEngine.turboTemp, targetTurboTemp, 0.3, dt)
  );

  const targetScavengePressure = isEngineWarm ? 1.8 + (load / 100) * 1.65 : 0;
  const scavengeAirPressure = Number(
    smoothBlend(
      prev.vesselData.mainEngine.scavengeAirPressure,
      targetScavengePressure,
      0.5,
      dt
    ).toFixed(2)
  );

  const targetScavengeTemp = isEngineWarm ? (ltRunning ? 34 + load * 0.15 : 58 + load * 0.25) : AMBIENT_LT_TEMP_C;
  const scavengeAirTemp = Math.round(
    smoothBlend(prev.vesselData.mainEngine.scavengeAirTemp, targetScavengeTemp, 0.3, dt)
  );

  // Cooling water temperatures
  let targetHtOutlet = AMBIENT_TEMP_C;
  let targetHtInlet = SEA_WATER_TEMP_C + 1;
  if (prev.overrides.coolingWaterTemp !== undefined) {
    targetHtOutlet = prev.overrides.coolingWaterTemp;
    targetHtInlet = targetHtOutlet - 8;
  } else if (htRunning) {
    const faultHeat = prev.operatingMode === 'fault' ? 8 : 0;
    const foulingHeat = activeFaults['ht-cooler-fouling'] ? 15 : 0;
    targetHtOutlet = isEngineWarm ? 74 + load * 0.12 + faultHeat + foulingHeat : 68;
    targetHtInlet = targetHtOutlet - 9;
  } else if (isEngineWarm) {
    // Running engine without HT pump -> rapid overheating
    targetHtOutlet = 98 + load * 0.12;
    targetHtInlet = 86;
  }

  const htOutletTemp =
    prev.overrides.coolingWaterTemp !== undefined
      ? Math.round(prev.overrides.coolingWaterTemp * 10) / 10
      : Math.round(smoothBlend(prev.vesselData.cooling.htOutletTemp, targetHtOutlet, 0.25, dt) * 10) / 10;
  const htInletTemp =
    Math.round(smoothBlend(prev.vesselData.cooling.htInletTemp, targetHtInlet, 0.25, dt) * 10) / 10;

  const targetLtOutlet = ltRunning ? (isEngineWarm ? 35 + load * 0.08 : 32) : AMBIENT_LT_TEMP_C;
  const ltOutletTemp =
    Math.round(smoothBlend(prev.vesselData.cooling.ltOutletTemp, targetLtOutlet, 0.25, dt) * 10) / 10;
  const ltInletTemp = Math.round((ltOutletTemp - (ltRunning ? 5 : 1)) * 10) / 10;

  // Lube oil telemetry
  let lubePressure = getEffectiveLubeOilPressure(systemState);
  if (prev.overrides.lubeOilPressure !== undefined) {
    lubePressure = prev.overrides.lubeOilPressure;
  } else if (prev.operatingMode === 'fault' && lubePressure > 0.5) {
    lubePressure = Math.max(1.4, lubePressure - 0.9);
  }
  lubePressure = Math.round(lubePressure * 100) / 100;

  const lubeRunning =
    systemState.lubeOilPump.status === 'running' ||
    systemState.lubeOilStandbyPump.status === 'running';
  const lubeFlow = Math.round(
    Math.max(systemState.lubeOilPump.flow || 0, systemState.lubeOilStandbyPump.flow || 0) * 10
  ) / 10;
  const targetLubeTemp = isEngineWarm ? 45 + load * 0.12 : lubeRunning ? 40 : 30;
  const lubeTemp =
    Math.round(smoothBlend(prev.vesselData.lubeOil.temperature, targetLubeTemp, 0.25, dt) * 10) / 10;

  // Generator telemetry (apply generatorLoad override if present)
  const auxGenerators = systemState.generators.map((gen, idx) => {
    let genLoad = gen.load || 0;
    if (idx === 0 && gen.status === 'running' && prev.overrides.generatorLoad !== undefined) {
      genLoad = prev.overrides.generatorLoad;
    }
    const isRunning = gen.status === 'running';
    const baseFreq = 60 + Math.sin(nextElapsed * 1.5 + idx) * 0.05;
    const overloadDroop = genLoad > 90 ? ((genLoad - 90) / 10) * 0.5 : 0;
    return {
      id: idx + 1,
      running: isRunning,
      load: Math.round(genLoad * 10) / 10,
      power: isRunning ? Math.round((genLoad / 100) * GENERATOR_RATED_KW) : 0,
      frequency: isRunning ? Math.round((baseFreq - overloadDroop) * 10) / 10 : 0,
      voltage: isRunning ? Math.round((440 + Math.cos(nextElapsed * 1.2 + idx) * 0.8) * 10) / 10 : 0,
      runningHours: Math.round(gen.runningHours * 10) / 10,
    };
  });

  // Environmental metrics (EEOI safe from division by zero)
  const fuelSulfurContent = prev.overrides.fuelSulfurContent ?? 0.1;
  const roundedPower = Math.round(power);
  const roundedFuel = Math.round(fuelConsumption * 10) / 10;
  const nox = isEngineWarm ? Math.round((14.2 + Math.sin(nextElapsed) * 0.2) * 100) / 100 : 0;
  const sox = isEngineWarm ? Math.round(fuelSulfurContent * 20 * 100) / 100 : 0;
  const eeoi =
    roundedPower > 1
      ? Math.round(((roundedFuel * 3.114) / (roundedPower * 0.001)) * 100) / 100
      : 0;

  // 6. Increment running hours for active equipment
  for (const eq of allEquip) {
    if (eq.status === 'running') {
      eq.runningHours = Math.round((eq.runningHours + dt / 3600) * 10000) / 10000;
    }
  }

  const vesselData: VesselData = {
    mainEngine: {
      rpm: Math.round(rpm * 10) / 10,
      power: roundedPower,
      load: Math.round(load * 10) / 10,
      fuelConsumption: roundedFuel,
      cylinderTemps: targetCylinderTemps,
      exhaustTemp,
      turboRPM,
      turboTemp,
      scavengeAirPressure,
      scavengeAirTemp,
      timestamp: now,
    },
    auxiliary: {
      generators: auxGenerators,
      timestamp: now,
    },
    cooling: {
      htInletTemp,
      htOutletTemp,
      ltInletTemp,
      ltOutletTemp,
      seaWaterTemp: SEA_WATER_TEMP_C,
      flowRate: Math.round((systemState.htCoolingPump.flow || 0) * 10) / 10,
      timestamp: now,
    },
    lubeOil: {
      pressure: lubePressure,
      temperature: lubeTemp,
      condition: prev.vesselData.lubeOil.condition,
      flowRate: lubeFlow,
      timestamp: now,
    },
    environmental: {
      nox,
      sox,
      fuelSulfurContent: Math.round(fuelSulfurContent * 1000) / 1000,
      eeoi,
      timestamp: now,
    },
    alarms: [],
  };

  // 6b. Fuel starvation & Auto-Slowdown / Auto-Shutdown Engine Protection
  if (systemState.mainEngine.status === 'running') {
    if (
      systemState.fuelOilPump.status !== 'running' &&
      (systemState.fuelOilPump.pressure || 0) < 1.0
    ) {
      systemState.mainEngine.status = 'stopped';
      delete systemState.mainEngine.transitionRemainingSec;
      protectionStatus = 'shutdown';
      protectionReason = 'Fuel oil supply pressure lost';
      telegraphOrder = 'STOP';
      targetRpm = 0;
      eventLog = appendLog(
        eventLog,
        'critical',
        'Main Engine',
        'AUTO-SHUTDOWN: Main Engine stopped due to fuel oil supply loss!',
        now
      );
    } else {
      lubeOilLowDurationSec = lubePressure < 1.8 ? lubeOilLowDurationSec + dt : 0;
      const maxCylTemp = Math.max(...targetCylinderTemps);
      overheatDurationSec =
        htOutletTemp > 96 || maxCylTemp > 545 ? overheatDurationSec + dt : 0;

      if (lubeOilLowDurationSec >= 4.0) {
        systemState.mainEngine.status = 'stopped';
        delete systemState.mainEngine.transitionRemainingSec;
        protectionStatus = 'shutdown';
        protectionReason = 'Critical low lube oil pressure (< 1.8 bar)';
        telegraphOrder = 'STOP';
        targetRpm = 0;
        eventLog = appendLog(
          eventLog,
          'critical',
          'Main Engine',
          'AUTO-SHUTDOWN TRIP: Critical low lube oil pressure (< 1.8 bar)!',
          now
        );
      } else if (overheatDurationSec >= 6.0) {
        systemState.mainEngine.status = 'stopped';
        delete systemState.mainEngine.transitionRemainingSec;
        protectionStatus = 'shutdown';
        protectionReason = 'Critical engine overheat';
        telegraphOrder = 'STOP';
        targetRpm = 0;
        eventLog = appendLog(
          eventLog,
          'critical',
          'Main Engine',
          'AUTO-SHUTDOWN TRIP: Critical engine overheat sustained!',
          now
        );
      } else if (htOutletTemp > 90 || maxCylTemp > 500) {
        if (protectionStatus !== 'slowdown') {
          eventLog = appendLog(
            eventLog,
            'warning',
            'Main Engine',
            'AUTO-SLOWDOWN engaged: Engine limited to 45 RPM due to high temperature',
            now
          );
        }
        protectionStatus = 'slowdown';
        protectionReason =
          maxCylTemp > 500
            ? 'High cylinder temperature (> 500°C)'
            : 'High HT cooling temperature (> 90°C)';
      } else if (protectionStatus === 'slowdown' && htOutletTemp < 85 && maxCylTemp < 465) {
        protectionStatus = 'normal';
        protectionReason = null;
        eventLog = appendLog(
          eventLog,
          'success',
          'Main Engine',
          'AUTO-SLOWDOWN cleared: Temperatures returned to normal',
          now
        );
      }
    }
  } else {
    lubeOilLowDurationSec = 0;
    overheatDurationSec = 0;
  }

  // 7. Evaluate alarms
  const alarmResult = evaluateAlarms(
    vesselData,
    systemState,
    prev.vesselData.alarms,
    prev.alarmHistory,
    prev.vesselData,
    blackoutActive,
    protectionStatus,
    protectionReason
  );
  vesselData.alarms = alarmResult.alarms;

  for (const alarm of alarmResult.newlyTriggered) {
    eventLog = appendLog(
      eventLog,
      alarm.severity === 'critical' ? 'critical' : 'warning',
      alarm.system,
      alarm.message,
      now
    );
  }

  // 8. Append telemetry history once per simulated second (keep last 180)
  let history = prev.history;
  const prevSec = Math.floor(prev.simElapsedSeconds);
  const nextSec = Math.floor(nextElapsed);
  if (nextSec > prevSec || history.length === 0) {
    const avgCylTemp = Math.round(
      targetCylinderTemps.reduce((a, b) => a + b, 0) / targetCylinderTemps.length
    );
    const point: TelemetryHistoryPoint = {
      timestamp: now,
      rpm: vesselData.mainEngine.rpm,
      load: vesselData.mainEngine.load,
      power: vesselData.mainEngine.power,
      exhaustTemp,
      avgCylTemp,
      lubeOilPressure: lubePressure,
      htOutletTemp,
      totalBusKW: Math.round(totalBusKW),
    };
    history = [...history, point].slice(-180);
  }

  const next: SimulationState = {
    ...prev,
    systemState,
    vesselData,
    alarmHistory: alarmResult.alarmHistory,
    eventLog,
    history,
    blackoutActive,
    protectionStatus,
    protectionReason,
    lubeOilLowDurationSec,
    overheatDurationSec,
    telegraphOrder,
    targetRpm,
    simElapsedSeconds: nextElapsed,
    lastUpdatedAt: now,
    hornSilenced: alarmResult.newlyTriggered.length > 0 ? false : prev.hornSilenced,
  };

  return { next, newlyTriggeredAlarms: alarmResult.newlyTriggered };
}

// ============================================================================
// Pure State Command Functions
// ============================================================================

export function commandStartEquipment(
  state: SimulationState,
  equipmentId: string
): { next: SimulationState; result: ReturnType<typeof checkCanStartEquipment> } {
  const check = checkCanStartEquipment(state, equipmentId);
  if (!check.success) {
    return { next: state, result: check };
  }

  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const eq = findEquipmentInState(systemState, equipmentId);
  if (!eq) {
    return { next: state, result: { success: false, message: 'Equipment not found' } };
  }

  eq.status = 'starting';
  eq.transitionRemainingSec = 2.0;

  let telegraphOrder = state.telegraphOrder;
  let targetRpm = state.targetRpm;
  let protectionStatus = state.protectionStatus;
  let protectionReason = state.protectionReason;
  let lubeOilLowDurationSec = state.lubeOilLowDurationSec;
  let overheatDurationSec = state.overheatDurationSec;

  if (equipmentId === 'main-engine') {
    const currentAir = systemState.startingAirCompressor.pressure || 0;
    systemState.startingAirCompressor.pressure = Math.max(0, Math.round((currentAir - 3.5) * 10) / 10);
    if (telegraphOrder === 'STOP' || targetRpm <= 0) {
      telegraphOrder = 'FULL';
      targetRpm = TELEGRAPH_RPM_MAP.FULL;
    }
    protectionStatus = 'normal';
    protectionReason = null;
    lubeOilLowDurationSec = 0;
    overheatDurationSec = 0;
  }

  const eventLog = appendLog(
    state.eventLog,
    'info',
    eq.name,
    `Start command issued for ${eq.name}`,
    now
  );

  return {
    next: {
      ...state,
      systemState,
      telegraphOrder,
      targetRpm,
      protectionStatus,
      protectionReason,
      lubeOilLowDurationSec,
      overheatDurationSec,
      eventLog,
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: { success: true, message: `${eq.name} starting...` },
  };
}

export function commandStopEquipment(
  state: SimulationState,
  equipmentId: string
): { next: SimulationState; result: { success: boolean; message: string } } {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const eq = findEquipmentInState(systemState, equipmentId);

  if (!eq) {
    return { next: state, result: { success: false, message: 'Equipment not found' } };
  }

  if (eq.status === 'stopped' || eq.status === 'standby') {
    return { next: state, result: { success: false, message: `${eq.name} is already stopped` } };
  }

  if (eq.localControl) {
    return {
      next: state,
      result: { success: false, message: `${eq.name} is in LOCAL control - switch to REMOTE first` },
    };
  }

  eq.status = 'stopping';
  eq.transitionRemainingSec = 1.5;

  let telegraphOrder = state.telegraphOrder;
  let targetRpm = state.targetRpm;
  if (equipmentId === 'main-engine') {
    telegraphOrder = 'STOP';
    targetRpm = 0;
  }

  const eventLog = appendLog(
    state.eventLog,
    'info',
    eq.name,
    `Stop command issued for ${eq.name}`,
    now
  );

  return {
    next: {
      ...state,
      systemState,
      telegraphOrder,
      targetRpm,
      eventLog,
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: { success: true, message: `${eq.name} stopping...` },
  };
}

export function commandEmergencyStop(
  state: SimulationState
): { next: SimulationState; stoppedCount: number } {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const allEquip = getAllEquipmentList(systemState);

  let stoppedCount = 0;
  for (const eq of allEquip) {
    if (eq.status === 'running' || eq.status === 'starting' || eq.status === 'stopping') {
      eq.status = 'stopped';
      delete eq.transitionRemainingSec;
      stoppedCount += 1;
    }
  }

  const eventLog = appendLog(
    state.eventLog,
    'critical',
    'Emergency Stop',
    `EMERGENCY SHUTDOWN executed - immediately halted ${stoppedCount} active unit(s)`,
    now
  );

  return {
    next: {
      ...state,
      systemState,
      telegraphOrder: 'STOP',
      targetRpm: 0,
      eventLog,
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    stoppedCount,
  };
}

export function commandAcknowledgeAlarm(state: SimulationState, alarmId: string): SimulationState {
  const now = Date.now();
  const alarms = state.vesselData.alarms.map(a =>
    a.id === alarmId ? { ...a, acknowledged: true } : a
  );
  const alarmHistory = state.alarmHistory.map(a =>
    a.id === alarmId ? { ...a, acknowledged: true } : a
  );
  const target = state.vesselData.alarms.find(a => a.id === alarmId);
  const eventLog = target
    ? appendLog(state.eventLog, 'info', 'Alarms', `Acknowledged: ${target.message}`, now)
    : state.eventLog;

  return {
    ...state,
    vesselData: {
      ...state.vesselData,
      alarms,
    },
    alarmHistory,
    eventLog,
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandAcknowledgeAllAlarms(state: SimulationState): SimulationState {
  const now = Date.now();
  const unacked = state.vesselData.alarms.filter(a => !a.acknowledged).length;
  if (unacked === 0) return state;

  const alarms = state.vesselData.alarms.map(a => ({ ...a, acknowledged: true }));
  const alarmHistory = state.alarmHistory.map(a => ({ ...a, acknowledged: true }));
  const eventLog = appendLog(
    state.eventLog,
    'info',
    'Alarms',
    `Acknowledged all ${unacked} active alarm(s)`,
    now
  );

  return {
    ...state,
    vesselData: {
      ...state.vesselData,
      alarms,
    },
    alarmHistory,
    hornSilenced: true,
    eventLog,
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandSilenceHorn(state: SimulationState): SimulationState {
  return {
    ...state,
    hornSilenced: true,
    lastUpdatedAt: Date.now(),
    version: state.version + 1,
  };
}

export function commandSetMode(state: SimulationState, mode: OperatingMode): SimulationState {
  const now = Date.now();
  return {
    ...state,
    operatingMode: mode,
    eventLog: appendLog(
      state.eventLog,
      mode === 'fault' ? 'warning' : 'info',
      'Operating Mode',
      `Switched operating mode to ${mode.toUpperCase()}`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandSetOverride(
  state: SimulationState,
  override: ParameterOverride
): SimulationState {
  return {
    ...state,
    overrides: { ...state.overrides, ...override },
    lastUpdatedAt: Date.now(),
    version: state.version + 1,
  };
}

export function commandClearOverrides(state: SimulationState): SimulationState {
  const now = Date.now();
  return {
    ...state,
    overrides: {},
    eventLog: appendLog(
      state.eventLog,
      'info',
      'Parameter Controls',
      'Cleared all parameter overrides (returned to physics simulation)',
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandSetSimSpeed(state: SimulationState, simSpeed: SimSpeed): SimulationState {
  return {
    ...state,
    simSpeed,
    lastUpdatedAt: Date.now(),
    version: state.version + 1,
  };
}

export function commandTogglePaused(state: SimulationState): SimulationState {
  return {
    ...state,
    paused: !state.paused,
    lastUpdatedAt: Date.now(),
    version: state.version + 1,
  };
}

export function commandToggleAutoMode(state: SimulationState, equipmentId: string): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const eq = findEquipmentInState(systemState, equipmentId);
  if (!eq) return state;

  eq.autoMode = !eq.autoMode;
  return {
    ...state,
    systemState,
    eventLog: appendLog(
      state.eventLog,
      'info',
      eq.name,
      `${eq.name} switched to ${eq.autoMode ? 'AUTO' : 'MANUAL'} mode`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandToggleLocalControl(
  state: SimulationState,
  equipmentId: string
): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const eq = findEquipmentInState(systemState, equipmentId);
  if (!eq) return state;

  eq.localControl = !eq.localControl;
  return {
    ...state,
    systemState,
    eventLog: appendLog(
      state.eventLog,
      'info',
      eq.name,
      `${eq.name} switched to ${eq.localControl ? 'LOCAL' : 'REMOTE'} control`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandSetTelegraph(
  state: SimulationState,
  order: TelegraphOrder,
  customRpm?: number
): SimulationState {
  const now = Date.now();
  const targetRpm =
    customRpm !== undefined
      ? Math.max(0, Math.min(ENGINE_SPECS.maxRPM, customRpm))
      : TELEGRAPH_RPM_MAP[order];

  return {
    ...state,
    telegraphOrder: order,
    targetRpm,
    eventLog: appendLog(
      state.eventLog,
      'info',
      'Telegraph',
      `Engine Order Telegraph set to ${order.replace('_', ' ')} (${targetRpm} RPM)`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandInjectFault(state: SimulationState, faultId: FaultId): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const activeFaults = { ...state.activeFaults, [faultId]: true };
  let blackoutActive = state.blackoutActive;
  let eventLog = state.eventLog;

  if (faultId === 'lube-oil-pump-trip') {
    systemState.lubeOilPump.status = 'fault';
    delete systemState.lubeOilPump.transitionRemainingSec;
    eventLog = appendLog(
      eventLog,
      'critical',
      'Lube Oil Pump',
      'FAULT INJECTED: Main Lube Oil Pump tripped!',
      now
    );
  } else if (faultId === 'generator-blackout') {
    for (const gen of systemState.generators) {
      if (gen.status === 'running' || gen.status === 'starting') {
        gen.status = 'fault';
        delete gen.transitionRemainingSec;
      }
    }
    for (const auxId of AUXILIARY_EQUIPMENT_IDS) {
      const aux = findEquipmentInState(systemState, auxId);
      if (aux && (aux.status === 'running' || aux.status === 'starting')) {
        aux.status = 'stopped';
        delete aux.transitionRemainingSec;
      }
    }
    blackoutActive = true;
    eventLog = appendLog(
      eventLog,
      'critical',
      'Electrical Bus',
      'FAULT INJECTED: Main Switchboard Blackout - all generators tripped!',
      now
    );
  } else if (faultId === 'cyl-3-injector-fault') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Main Engine',
      'FAULT INJECTED: Cylinder #3 fuel injector malfunction',
      now
    );
  } else if (faultId === 'ht-cooler-fouling') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Cooling System',
      'FAULT INJECTED: HT jacket water cooler fouling',
      now
    );
  }

  return {
    ...state,
    systemState,
    activeFaults,
    blackoutActive,
    eventLog,
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandClearFault(state: SimulationState, faultId: FaultId): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const activeFaults = { ...state.activeFaults, [faultId]: false };

  if (faultId === 'lube-oil-pump-trip' && systemState.lubeOilPump.status === 'fault') {
    systemState.lubeOilPump.status = 'stopped';
  }
  if (faultId === 'generator-blackout') {
    for (const gen of systemState.generators) {
      if (gen.status === 'fault') {
        gen.status = 'stopped';
      }
    }
  }

  return {
    ...state,
    systemState,
    activeFaults,
    eventLog: appendLog(
      state.eventLog,
      'info',
      'Fault Control',
      `Cleared fault: ${faultId.replace(/-/g, ' ')}`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandClearAllFaults(state: SimulationState): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));

  for (const eq of getAllEquipmentList(systemState)) {
    if (eq.status === 'fault') {
      eq.status = 'stopped';
    }
  }

  const protectionStatus: ProtectionStatus =
    systemState.mainEngine.status === 'stopped' ? 'normal' : state.protectionStatus;
  const protectionReason =
    protectionStatus === 'normal' ? null : state.protectionReason;

  return {
    ...state,
    systemState,
    activeFaults: {
      'lube-oil-pump-trip': false,
      'cyl-3-injector-fault': false,
      'ht-cooler-fouling': false,
      'generator-blackout': false,
    },
    protectionStatus,
    protectionReason,
    eventLog: appendLog(
      state.eventLog,
      'info',
      'Fault Control',
      'Cleared all active faults and reset faulted equipment',
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandResetEquipmentFault(
  state: SimulationState,
  equipmentId: string
): SimulationState {
  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  const eq = findEquipmentInState(systemState, equipmentId);
  if (!eq || eq.status !== 'fault') return state;

  eq.status = 'stopped';
  delete eq.transitionRemainingSec;

  const activeFaults = { ...state.activeFaults };
  if (equipmentId === 'lube-oil-pump') {
    activeFaults['lube-oil-pump-trip'] = false;
  } else if (equipmentId.startsWith('generator-')) {
    const anyGenFaulted = systemState.generators.some(g => g.status === 'fault');
    if (!anyGenFaulted) {
      activeFaults['generator-blackout'] = false;
    }
  }

  return {
    ...state,
    systemState,
    activeFaults,
    eventLog: appendLog(
      state.eventLog,
      'info',
      eq.name,
      `Reset fault on ${eq.name} (ready to restart)`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}
