import { EquipmentState, SystemState } from '@/types/equipment';
import {
  ActiveDrillState,
  DrillId,
  EnvironmentalConditions,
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
import { DRILL_CATALOG, evaluateDrillObjectives } from '@/lib/simulation/drills';
import {
  checkCanStartEquipment,
  findEquipmentInState,
  getEffectiveLubeOilPressure,
} from '@/lib/simulation/interlocks';
import {
  AUXILIARY_EQUIPMENT_IDS,
  createDefaultFaults,
  createInitialSimulationState,
  TELEGRAPH_RPM_MAP,
} from '@/lib/simulation/scenarios';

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
    systemState.hfoPurifier,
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
  const activeFaults = { ...prev.activeFaults };
  const conditions = prev.conditions;
  const operations = { ...prev.operations };
  const fuelSystem = { ...prev.fuelSystem };
  const activeDrill = prev.activeDrill ? { ...prev.activeDrill } : null;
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
    totalBusKW =
      BASE_SHIP_LOAD_KW +
      auxDemandKW +
      (operations.jacketPreheatActive ? 18 : 0) +
      (fuelSystem.purifierHeaterActive ? 15 : 0);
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

  if (fuelSystem.serviceTankPct <= 0.5) {
    systemState.fuelOilPump.pressure = approach(systemState.fuelOilPump.pressure || 0, 0, 2.0, dt);
    systemState.fuelOilPump.flow = approach(systemState.fuelOilPump.flow || 0, 0, 40, dt);
  }

  // Fuel Oil Transfer Pump (Bunker 400m³ -> Settling 40m³)
  if (
    systemState.fuelTransferPump.status === 'running' &&
    fuelSystem.bunkerTankPct > 1 &&
    fuelSystem.settlingTankPct < 96
  ) {
    fuelSystem.settlingTankPct = Math.min(96, fuelSystem.settlingTankPct + 0.9 * dt);
    fuelSystem.bunkerTankPct = Math.max(0, fuelSystem.bunkerTankPct - 0.09 * dt);
    if (systemState.fuelTransferPump.autoMode && fuelSystem.settlingTankPct >= 95) {
      systemState.fuelTransferPump.status = 'stopped';
      eventLog = appendLog(
        eventLog,
        'info',
        'Fuel Transfer Pump',
        'HFO Settling Tank reached 95% — transfer pump auto-stopped.',
        now
      );
    }
  }

  // HFO Purifier (Separator bowl RPM, heater, desludge, Settling -> Service 30m³)
  const purifierRunning = systemState.hfoPurifier.status === 'running';
  const targetBowlRpm = purifierRunning ? 7200 : 0;
  systemState.hfoPurifier.speed = Math.round(
    approach(systemState.hfoPurifier.speed || 0, targetBowlRpm, purifierRunning ? 900 : 650, dt)
  );

  const heaterOn = runningGens.length > 0 && fuelSystem.purifierHeaterActive;
  fuelSystem.purifierHeaterTempC =
    Math.round(
      smoothBlend(fuelSystem.purifierHeaterTempC, heaterOn ? 98 : 32, heaterOn ? 0.2 : 0.08, dt) * 10
    ) / 10;
  fuelSystem.settlingTempC =
    Math.round(
      smoothBlend(fuelSystem.settlingTempC, heaterOn ? 65 : 28, 0.12, dt) * 10
    ) / 10;
  fuelSystem.serviceTempC =
    Math.round(
      smoothBlend(fuelSystem.serviceTempC, heaterOn ? 85 : 28, 0.14, dt) * 10
    ) / 10;
  systemState.hfoPurifier.temperature = fuelSystem.purifierHeaterTempC;

  if (fuelSystem.desludgeRemainingSec > 0) {
    const nextShoot = fuelSystem.desludgeRemainingSec - dt;
    if (nextShoot <= 0) {
      fuelSystem.desludgeRemainingSec = 0;
      fuelSystem.desludgeCooldownSec = 45;
    } else {
      fuelSystem.desludgeRemainingSec = nextShoot;
    }
  }

  const bowlReady = purifierRunning && (systemState.hfoPurifier.speed || 0) >= 6500;
  if (bowlReady && fuelSystem.settlingTankPct > 3 && fuelSystem.serviceTankPct < 96) {
    if (fuelSystem.desludgeRemainingSec <= 0) {
      fuelSystem.serviceTankPct = Math.min(96, fuelSystem.serviceTankPct + 0.65 * dt);
      fuelSystem.settlingTankPct = Math.max(0, fuelSystem.settlingTankPct - 0.5 * dt);
      fuelSystem.sludgeTankPct = Math.min(100, fuelSystem.sludgeTankPct + 0.03 * dt);
      systemState.hfoPurifier.flow = approach(systemState.hfoPurifier.flow || 0, 4.2, 1.5, dt);

      fuelSystem.desludgeCooldownSec -= dt;
      if (fuelSystem.desludgeCooldownSec <= 0) {
        fuelSystem.desludgeRemainingSec = 3.5;
        fuelSystem.desludgeCooldownSec = 45;
        fuelSystem.sludgeTankPct = Math.min(100, fuelSystem.sludgeTankPct + 2.2);
        eventLog = appendLog(
          eventLog,
          'info',
          'HFO Purifier',
          'HFO Purifier automatic desludge shoot completed -> Sludge Tank.',
          now
        );
      }
    } else {
      systemState.hfoPurifier.flow = 0;
    }

    if (systemState.hfoPurifier.autoMode && fuelSystem.serviceTankPct >= 95.8) {
      systemState.hfoPurifier.status = 'standby';
      eventLog = appendLog(
        eventLog,
        'info',
        'HFO Purifier',
        'HFO Service Tank reached 96% — HFO Purifier switched to STANDBY.',
        now
      );
    }
  } else {
    systemState.hfoPurifier.flow = approach(systemState.hfoPurifier.flow || 0, 0, 2.0, dt);
    if (
      purifierRunning &&
      systemState.hfoPurifier.autoMode &&
      fuelSystem.settlingTankPct <= 3
    ) {
      systemState.hfoPurifier.status = 'standby';
      eventLog = appendLog(
        eventLog,
        'warning',
        'HFO Purifier',
        'HFO Settling Tank low (<= 3%) — HFO Purifier paused in STANDBY.',
        now
      );
    }
  }

  fuelSystem.viscometerCst =
    conditions.fuelGrade === 'MGO'
      ? 4.2
      : Math.round(
          Math.max(
            11.5,
            Math.min(38, 12.6 + Math.max(0, 82 - fuelSystem.serviceTempC) * 0.42)
          ) * 10
        ) / 10;

  // Starting Air leak & Compressor auto-recharge when autoMode & electrical power available
  const hasPower = runningGens.length > 0;
  let airPressure = systemState.startingAirCompressor.pressure || 0;
  if (activeFaults['starting-air-leak']) {
    airPressure = Math.max(0, airPressure - 0.7 * dt);
    systemState.startingAirCompressor.pressure = Math.round(airPressure * 10) / 10;
  }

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
    // Realistic charging rate: 0.08 bar/s (~12.5s per bar at 1x speed; use 5x/10x to fast-forward)
    const nextAir = approach(airPressure, 30, 0.08, dt);
    systemState.startingAirCompressor.pressure = nextAir;
    if (systemState.startingAirCompressor.autoMode && nextAir >= 29.95) {
      systemState.startingAirCompressor.pressure = 30;
      systemState.startingAirCompressor.status = 'standby';
      eventLog = appendLog(
        eventLog,
        'success',
        'Starting Air Compressor',
        'Air receiver charged to 30.0 bar — auto cut-out to STANDBY.',
        now
      );
    }
  }

  // Timed Operations: Blow-Through, Jacket Pre-Heat & Scavenge CO2
  if (operations.blowThroughRemainingSec > 0) {
    const nextBlow = operations.blowThroughRemainingSec - dt;
    if (nextBlow <= 0) {
      operations.blowThroughRemainingSec = 0;
      operations.blowThroughCompleted = true;
      eventLog = appendLog(
        eventLog,
        'success',
        'Air Blow-Through',
        'Air Blow-Through complete — cylinder combustion spaces clear of moisture.',
        now
      );
    } else {
      operations.blowThroughRemainingSec = nextBlow;
    }
  }

  if (operations.jacketPreheatActive && (!hasPower || systemState.mainEngine.status === 'running')) {
    operations.jacketPreheatActive = false;
  }

  // 4. Main Engine speed & load dynamics (including sea state & fuel grade physics)
  const nextElapsed = prev.simElapsedSeconds + dt;
  const seaStateTorquePct =
    conditions.seaState === 'heavy' ? 14 : conditions.seaState === 'moderate' ? 6 : 0;
  const seaStateHeatC =
    conditions.seaState === 'heavy' ? 22 : conditions.seaState === 'moderate' ? 8 : 0;
  const seaStateSfocFactor =
    conditions.seaState === 'heavy' ? 1.06 : conditions.seaState === 'moderate' ? 1.025 : 1.0;
  const fuelSfocFactor =
    conditions.fuelGrade === 'HFO' ? 1.05 : conditions.fuelGrade === 'VLSFO' ? 1.02 : 1.0;
  const fuelSulfurDefault =
    conditions.fuelGrade === 'HFO' ? 3.5 : conditions.fuelGrade === 'VLSFO' ? 0.5 : 0.1;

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
    if (conditions.seaState === 'heavy') {
      desiredRpm += Math.sin(nextElapsed * 0.85) * 3.5;
    } else if (conditions.seaState === 'moderate') {
      desiredRpm += Math.sin(nextElapsed * 0.7) * 1.6;
    }
    if (activeFaults['fuel-rack-sticking']) {
      desiredRpm += Math.sin(nextElapsed * 2.6) * 11 + Math.sin(nextElapsed * 6.3) * 4;
    }
    if (protectionStatus === 'slowdown') {
      desiredRpm = Math.min(desiredRpm, 45);
    }
    // Coupled fuel starvation: engine stumbles & loses RPM before flameout trip
    const curFuelP = systemState.fuelOilPump.pressure || 0;
    if (curFuelP < 4.0) {
      const ratio = Math.max(0.25, curFuelP / 4.0);
      desiredRpm = Math.max(0, desiredRpm * ratio + Math.sin(nextElapsed * 14) * 5.5);
    }
    desiredRpm = Math.max(0, desiredRpm);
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

  // Resolve Scavenge CO2 discharge countdown now that post-step rpm is known
  if (operations.scavengeCo2RemainingSec > 0) {
    const nextCo2 = operations.scavengeCo2RemainingSec - dt;
    if (nextCo2 <= 0) {
      operations.scavengeCo2RemainingSec = 0;
      if (activeFaults['scavenge-air-fire']) {
        if (rpm < 45 || systemState.mainEngine.status !== 'running') {
          activeFaults['scavenge-air-fire'] = false;
          eventLog = appendLog(
            eventLog,
            'success',
            'CO₂ Fire Suppression',
            'Scavenge Air Box Fire EXTINGUISHED via CO₂ discharge!',
            now
          );
        } else {
          eventLog = appendLog(
            eventLog,
            'warning',
            'CO₂ Fire Suppression',
            'CO₂ depleted — fire reignited because Main Engine stayed above 45 RPM! Slow ME before discharging.',
            now
          );
        }
      }
    } else {
      operations.scavengeCo2RemainingSec = nextCo2;
    }
  }

  const baseLoad = (rpm / ENGINE_SPECS.maxRPM) * 100;
  const load =
    rpm > 0.5 ? Math.min(100, baseLoad + (seaStateTorquePct * rpm) / 85) : 0;
  systemState.mainEngine.speed = Math.round(rpm * 10) / 10;
  systemState.mainEngine.load = Math.round(load * 10) / 10;

  const power =
    rpm > 0.5
      ? ENGINE_SPECS.maxPower *
        Math.pow(rpm / ENGINE_SPECS.maxRPM, 3) *
        (activeFaults['exhaust-valve-leak'] ? 0.92 : 1)
      : 0;
  const sfoc =
    (170 + (load < 70 ? (70 - load) * 0.45 : 0)) * fuelSfocFactor * seaStateSfocFactor;
  const fuelConsumption = power > 1 ? (power * sfoc) / 1000 : 0;

  // 5. Smooth thermal & telemetry model
  const isEngineWarm = rpm > 1 || systemState.mainEngine.status === 'running';
  const htRunning = systemState.htCoolingPump.status === 'running';
  const ltRunning = systemState.ltCoolingPump.status === 'running';
  const swDelta = conditions.seaWaterTemp - 22;
  const surgeActive = isEngineWarm && activeFaults['turbocharger-surge'] && load > 48;
  const scavengeFireActive = activeFaults['scavenge-air-fire'];
  const co2Dumping = operations.scavengeCo2RemainingSec > 0;

  const targetCylinderTemps = prev.vesselData.mainEngine.cylinderTemps.map((cur, idx) => {
    if (prev.overrides.cylinderTemp !== undefined) {
      const jitter = Math.sin(nextElapsed * 1.7 + idx) * 2.5;
      return Math.round(prev.overrides.cylinderTemp + jitter);
    }
    let target = operations.jacketPreheatActive ? 48 : AMBIENT_TEMP_C;
    if (isEngineWarm) {
      const coolingPenalty = (htRunning ? 0 : 65) + (ltRunning ? 0 : 30);
      const coolerFoulingPenalty = activeFaults['ht-cooler-fouling'] ? 20 : 0;
      const modeFaultPenalty = prev.operatingMode === 'fault' && idx === 2 ? 85 : 0;
      const injectorFaultPenalty = activeFaults['cyl-3-injector-fault'] && idx === 2 ? 108 : 0;
      const exhaustValvePenalty = activeFaults['exhaust-valve-leak'] && idx === 4 ? 120 : 0;
      const scavengeFirePenalty = scavengeFireActive && !co2Dumping ? 55 : 0;
      const rackJitter = activeFaults['fuel-rack-sticking'] ? Math.sin(nextElapsed * 3.4) * 14 : 0;
      const jitter = Math.sin(nextElapsed * 0.9 + idx * 1.3) * 3.5;
      target =
        315 +
        load * 1.35 +
        coolingPenalty +
        coolerFoulingPenalty +
        modeFaultPenalty +
        injectorFaultPenalty +
        exhaustValvePenalty +
        scavengeFirePenalty +
        seaStateHeatC +
        rackJitter +
        jitter;
    }
    return Math.round(smoothBlend(cur, target, isEngineWarm ? 0.35 : 0.15, dt));
  });

  const injectorExhaustPenalty =
    isEngineWarm && activeFaults['cyl-3-injector-fault'] ? 25 : 0;
  const exhaustValveBlowByPenalty =
    isEngineWarm && activeFaults['exhaust-valve-leak'] ? 55 : 0;
  const surgeExhaustPenalty = surgeActive ? 38 : 0;
  const fireExhaustPenalty = isEngineWarm && scavengeFireActive && !co2Dumping ? 45 : 0;
  const targetExhaustTemp = isEngineWarm
    ? 240 +
      load * 1.6 +
      injectorExhaustPenalty +
      exhaustValveBlowByPenalty +
      surgeExhaustPenalty +
      fireExhaustPenalty +
      Math.sin(nextElapsed * 0.8) * 3
    : AMBIENT_TEMP_C;
  const exhaustTemp = Math.round(
    smoothBlend(prev.vesselData.mainEngine.exhaustTemp, targetExhaustTemp, isEngineWarm ? 0.35 : 0.15, dt)
  );

  const surgeRpmWave = surgeActive ? Math.sin(nextElapsed * 7) * 2600 : 0;
  const targetTurboRPM = isEngineWarm
    ? Math.max(0, 4500 + (rpm / ENGINE_SPECS.maxRPM) * 16500 + surgeRpmWave)
    : 0;
  const turboRPM = Math.round(
    smoothBlend(prev.vesselData.mainEngine.turboRPM, targetTurboRPM, surgeActive ? 3.5 : 0.45, dt)
  );

  const targetTurboTemp = isEngineWarm ? 260 + load * 1.1 + surgeExhaustPenalty : AMBIENT_TEMP_C;
  const turboTemp = Math.round(
    smoothBlend(prev.vesselData.mainEngine.turboTemp, targetTurboTemp, 0.3, dt)
  );

  const surgeBoostWave = surgeActive ? Math.sin(nextElapsed * 7) * 0.65 : 0;
  const targetScavengePressure = isEngineWarm
    ? Math.max(0.2, 1.8 + (load / 100) * 1.65 + surgeBoostWave)
    : 0;
  const scavengeAirPressure = Number(
    smoothBlend(
      prev.vesselData.mainEngine.scavengeAirPressure,
      targetScavengePressure,
      surgeActive ? 3.5 : 0.5,
      dt
    ).toFixed(2)
  );

  let targetScavengeTemp = isEngineWarm
    ? (ltRunning ? 34 + load * 0.15 : 58 + load * 0.25) + swDelta * 0.6
    : AMBIENT_LT_TEMP_C + Math.max(0, swDelta * 0.2);
  if (co2Dumping) {
    targetScavengeTemp = 38;
  } else if (scavengeFireActive) {
    targetScavengeTemp = 148;
  }
  const scavengeAirTemp = Math.round(
    smoothBlend(
      prev.vesselData.mainEngine.scavengeAirTemp,
      targetScavengeTemp,
      co2Dumping || scavengeFireActive ? 0.55 : 0.3,
      dt
    )
  );

  // Cooling water temperatures
  let targetHtOutlet = operations.jacketPreheatActive ? 65 : AMBIENT_TEMP_C;
  let targetHtInlet = Math.max(conditions.seaWaterTemp, targetHtOutlet - 8);
  if (prev.overrides.coolingWaterTemp !== undefined) {
    targetHtOutlet = prev.overrides.coolingWaterTemp;
    targetHtInlet = targetHtOutlet - 8;
  } else if (htRunning) {
    const faultHeat = prev.operatingMode === 'fault' ? 8 : 0;
    const foulingHeat = activeFaults['ht-cooler-fouling'] ? 15 : 0;
    const ltLossHeat = isEngineWarm && !ltRunning ? 19 : 0;
    const swWarmup = Math.max(0, swDelta) * 0.35;
    targetHtOutlet = isEngineWarm
      ? 74 + load * 0.12 + faultHeat + foulingHeat + ltLossHeat + swWarmup
      : 68;
    targetHtInlet = targetHtOutlet - 9;
  } else if (isEngineWarm) {
    // Running engine without HT pump -> rapid overheating
    targetHtOutlet = 98 + load * 0.12;
    targetHtInlet = 86;
  }

  const htOutletTemp =
    prev.overrides.coolingWaterTemp !== undefined
      ? Math.round(prev.overrides.coolingWaterTemp * 10) / 10
      : Math.round(
          smoothBlend(
            prev.vesselData.cooling.htOutletTemp,
            targetHtOutlet,
            operations.jacketPreheatActive ? 0.18 : 0.25,
            dt
          ) * 10
        ) / 10;
  const htInletTemp =
    Math.round(smoothBlend(prev.vesselData.cooling.htInletTemp, targetHtInlet, 0.25, dt) * 10) / 10;

  const targetLtOutlet = ltRunning
    ? (isEngineWarm ? 35 + load * 0.08 : 32) + swDelta * 0.7
    : AMBIENT_LT_TEMP_C + Math.max(0, swDelta * 0.25);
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
  const bearingHeat = activeFaults['main-bearing-overheat'] ? 22 : 0;
  const targetLubeTemp = (isEngineWarm ? 45 + load * 0.12 : lubeRunning ? 40 : 30) + bearingHeat;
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
  const fuelSulfurContent = prev.overrides.fuelSulfurContent ?? fuelSulfurDefault;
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
      seaWaterTemp: conditions.seaWaterTemp,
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
      } else if (htOutletTemp > 90 || maxCylTemp > 500 || activeFaults['main-bearing-overheat']) {
        if (protectionStatus !== 'slowdown') {
          eventLog = appendLog(
            eventLog,
            'warning',
            'Main Engine',
            activeFaults['main-bearing-overheat']
              ? 'AUTO-SLOWDOWN engaged: Crankcase Oil Mist / Main Bearing Overheat (45 RPM max)'
              : 'AUTO-SLOWDOWN engaged: Engine limited to 45 RPM due to high temperature',
            now
          );
        }
        protectionStatus = 'slowdown';
        protectionReason = activeFaults['main-bearing-overheat']
          ? 'Crankcase Oil Mist / Main Bearing Overheat'
          : maxCylTemp > 500
            ? 'High cylinder temperature (> 500°C)'
            : 'High HT cooling temperature (> 90°C)';
      } else if (
        protectionStatus === 'slowdown' &&
        htOutletTemp < 85 &&
        maxCylTemp < 465 &&
        !activeFaults['main-bearing-overheat']
      ) {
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

  // Main Engine fuel draw from HFO Service (Day) Tank
  if (systemState.mainEngine.status === 'running' && fuelConsumption > 1) {
    fuelSystem.serviceTankPct = Math.max(
      0,
      fuelSystem.serviceTankPct - (fuelConsumption / 1200) * 0.28 * dt
    );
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
    protectionReason,
    activeFaults,
    fuelSystem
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

  // 9. Advance active timed STCW drill (runs on real wall-clock dtSeconds)
  if (activeDrill && activeDrill.status === 'active') {
    const drillStepDt = Math.max(0.01, Math.min(dtSeconds, 0.5));
    if (protectionStatus === 'shutdown') {
      activeDrill.hadAutoShutdown = true;
    }
    const candidateState: SimulationState = {
      ...prev,
      systemState,
      vesselData,
      activeFaults,
      operations,
      fuelSystem,
      blackoutActive,
      protectionStatus,
      activeDrill,
    };
    const { objectives, allDone } = evaluateDrillObjectives(activeDrill.id, candidateState);
    if (allDone) {
      const bonus = Math.round((activeDrill.remainingSeconds / activeDrill.totalSeconds) * 40);
      activeDrill.status = 'passed';
      activeDrill.score = Math.min(100, 60 + bonus);
      activeDrill.summary = `Completed ${objectives.length}/${objectives.length} objectives with ${Math.ceil(activeDrill.remainingSeconds)}s left.`;
      eventLog = appendLog(
        eventLog,
        'success',
        'STCW Drill',
        `PASSED ${activeDrill.title} — Score: ${activeDrill.score}/100`,
        now
      );
    } else {
      const nextRemaining = Math.max(0, activeDrill.remainingSeconds - drillStepDt);
      activeDrill.remainingSeconds = nextRemaining;
      if (nextRemaining <= 0) {
        const doneCount = objectives.filter(o => o.done).length;
        activeDrill.status = 'failed';
        activeDrill.score = 0;
        activeDrill.summary = `Time expired (${doneCount}/${objectives.length} objectives met).`;
        eventLog = appendLog(
          eventLog,
          'critical',
          'STCW Drill',
          `FAILED ${activeDrill.title} — Time expired (${doneCount}/${objectives.length} objectives met).`,
          now
        );
      }
    }
  }

  const next: SimulationState = {
    ...prev,
    systemState,
    vesselData,
    activeFaults,
    operations,
    fuelSystem,
    activeDrill,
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
  } else if (faultId === 'scavenge-air-fire') {
    eventLog = appendLog(
      eventLog,
      'critical',
      'Scavenge Receiver',
      'FAULT INJECTED: SCAVENGE AIR BOX FIRE! Reduce ME < 45 RPM & discharge Scavenge CO₂!',
      now
    );
  } else if (faultId === 'turbocharger-surge') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Turbocharger',
      'FAULT INJECTED: Turbocharger surging — Reduce load below 50%!',
      now
    );
  } else if (faultId === 'starting-air-leak') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Starting Air',
      'FAULT INJECTED: Starting air receiver leak (-0.7 bar/s)',
      now
    );
  } else if (faultId === 'lt-cooling-trip') {
    systemState.ltCoolingPump.status = 'fault';
    delete systemState.ltCoolingPump.transitionRemainingSec;
    eventLog = appendLog(
      eventLog,
      'critical',
      'LT Cooling Pump',
      'FAULT INJECTED: LT / Sea Water Cooling Pump tripped!',
      now
    );
  } else if (faultId === 'exhaust-valve-leak') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Main Engine',
      'FAULT INJECTED: Cylinder #5 exhaust valve blow-by detected',
      now
    );
  } else if (faultId === 'main-bearing-overheat') {
    eventLog = appendLog(
      eventLog,
      'critical',
      'Main Engine OMD',
      'FAULT INJECTED: Crankcase Oil Mist High — Main Bearing Overheat!',
      now
    );
  } else if (faultId === 'fuel-rack-sticking') {
    eventLog = appendLog(
      eventLog,
      'warning',
      'Main Engine Governor',
      'FAULT INJECTED: Fuel rack sticking — governor RPM hunting!',
      now
    );
  } else if (faultId === 'purifier-bowl-trip') {
    systemState.hfoPurifier.status = 'fault';
    delete systemState.hfoPurifier.transitionRemainingSec;
    eventLog = appendLog(
      eventLog,
      'critical',
      'HFO Purifier',
      'FAULT INJECTED: HFO Purifier tripped on bowl vibration / sludge choke!',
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
  if (faultId === 'lt-cooling-trip' && systemState.ltCoolingPump.status === 'fault') {
    systemState.ltCoolingPump.status = 'stopped';
  }
  if (faultId === 'purifier-bowl-trip' && systemState.hfoPurifier.status === 'fault') {
    systemState.hfoPurifier.status = 'stopped';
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
    activeFaults: createDefaultFaults(),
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
  } else if (equipmentId === 'lt-cooling-pump') {
    activeFaults['lt-cooling-trip'] = false;
  } else if (equipmentId === 'hfo-purifier') {
    activeFaults['purifier-bowl-trip'] = false;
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

export function commandSetConditions(
  state: SimulationState,
  partial: Partial<EnvironmentalConditions>
): SimulationState {
  const now = Date.now();
  const conditions: EnvironmentalConditions = {
    ...state.conditions,
    ...partial,
  };
  return {
    ...state,
    conditions,
    eventLog: appendLog(
      state.eventLog,
      'info',
      'Conditions',
      `Environment updated: SW ${conditions.seaWaterTemp}°C · ${conditions.seaState.toUpperCase()} sea · ${conditions.fuelGrade}`,
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandStartBlowThrough(
  state: SimulationState
): { next: SimulationState; result: { success: boolean; message: string } } {
  if (
    state.systemState.mainEngine.status === 'running' ||
    state.systemState.mainEngine.status === 'starting'
  ) {
    return {
      next: state,
      result: { success: false, message: 'Stop Main Engine before performing Air Blow-Through' },
    };
  }
  if (state.systemState.turningGear.status === 'running') {
    return {
      next: state,
      result: { success: false, message: 'Disengage Turning Gear before Air Blow-Through' },
    };
  }
  const airPressure = state.systemState.startingAirCompressor.pressure || 0;
  if (airPressure < 25) {
    return {
      next: state,
      result: { success: false, message: 'Starting Air >= 25.0 bar required for Air Blow-Through' },
    };
  }
  if (state.operations.blowThroughRemainingSec > 0) {
    return {
      next: state,
      result: { success: false, message: 'Air Blow-Through already in progress' },
    };
  }

  const now = Date.now();
  const systemState: SystemState = JSON.parse(JSON.stringify(state.systemState));
  systemState.startingAirCompressor.pressure = Math.max(
    0,
    Math.round((airPressure - 1.2) * 10) / 10
  );

  return {
    next: {
      ...state,
      systemState,
      operations: {
        ...state.operations,
        blowThroughRemainingSec: 5.0,
        blowThroughCompleted: false,
      },
      eventLog: appendLog(
        state.eventLog,
        'info',
        'Air Blow-Through',
        'Initiated 5s starting-air cylinder blow-through (indicator cocks open).',
        now
      ),
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: { success: true, message: 'Air Blow-Through running (5s)...' },
  };
}

export function commandToggleJacketPreheat(
  state: SimulationState
): { next: SimulationState; result: { success: boolean; message: string } } {
  const hasPower = state.systemState.generators.some(g => g.status === 'running');
  if (!state.operations.jacketPreheatActive && !hasPower) {
    return {
      next: state,
      result: {
        success: false,
        message: 'Cannot enable Jacket Pre-Heat - No generator running (440V bus dead).',
      },
    };
  }

  const now = Date.now();
  const nextActive = !state.operations.jacketPreheatActive;
  return {
    next: {
      ...state,
      operations: {
        ...state.operations,
        jacketPreheatActive: nextActive,
      },
      eventLog: appendLog(
        state.eventLog,
        'info',
        'Jacket Pre-Heater',
        nextActive
          ? 'Jacket Water Pre-Heater ON (warming cylinder liners toward 65°C)'
          : 'Jacket Water Pre-Heater switched OFF',
        now
      ),
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: {
      success: true,
      message: nextActive ? 'Jacket Pre-Heater ON (target 65°C)' : 'Jacket Pre-Heater OFF',
    },
  };
}

export function commandDischargeScavengeCo2(
  state: SimulationState
): { next: SimulationState; result: { success: boolean; message: string } } {
  if (state.operations.scavengeCo2RemainingSec > 0) {
    return {
      next: state,
      result: { success: false, message: 'Scavenge CO₂ flood already discharging' },
    };
  }

  const now = Date.now();
  return {
    next: {
      ...state,
      operations: {
        ...state.operations,
        scavengeCo2RemainingSec: 8.0,
      },
      eventLog: appendLog(
        state.eventLog,
        'warning',
        'CO₂ Fire Suppression',
        'Discharging Scavenge Space CO₂ flooding bank (8s)...',
        now
      ),
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: { success: true, message: 'Scavenge CO₂ discharging (8s)...' },
  };
}

export function commandStartDrill(state: SimulationState, drillId: DrillId): SimulationState {
  const def = DRILL_CATALOG.find(d => d.id === drillId) ?? DRILL_CATALOG[0];
  let next = createInitialSimulationState(def.initialScenario);
  next.version = state.version + 1;
  next.simSpeed = 1;
  next.conditions = { ...state.conditions };

  for (const faultId of def.initialFaults) {
    next = commandInjectFault(next, faultId);
  }

  const now = Date.now();
  const activeDrill: ActiveDrillState = {
    id: def.id,
    title: def.title,
    totalSeconds: def.durationSeconds,
    remainingSeconds: def.durationSeconds,
    status: 'active',
    hadAutoShutdown: false,
    score: null,
    summary: null,
  };

  return {
    ...next,
    activeDrill,
    eventLog: appendLog(
      next.eventLog,
      'warning',
      'STCW Drill',
      `STARTED TIMED DRILL: ${def.title} (${def.durationSeconds}s limit)`,
      now
    ),
    lastUpdatedAt: now,
    version: next.version + 1,
  };
}

export function commandStopDrill(state: SimulationState): SimulationState {
  const now = Date.now();
  return {
    ...state,
    activeDrill: null,
    eventLog: appendLog(state.eventLog, 'info', 'STCW Drill', 'Exited timed drill mode.', now),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandTriggerDesludge(
  state: SimulationState
): { next: SimulationState; result: { success: boolean; message: string } } {
  if (state.systemState.hfoPurifier.status !== 'running') {
    return {
      next: state,
      result: { success: false, message: 'Start HFO Purifier before triggering a desludge shoot' },
    };
  }
  if ((state.systemState.hfoPurifier.speed || 0) < 5000) {
    return {
      next: state,
      result: { success: false, message: 'Wait for HFO Purifier bowl >= 5,000 RPM before desludging' },
    };
  }
  if (state.fuelSystem.desludgeRemainingSec > 0) {
    return {
      next: state,
      result: { success: false, message: 'Purifier desludge shoot already in progress' },
    };
  }

  const now = Date.now();
  return {
    next: {
      ...state,
      fuelSystem: {
        ...state.fuelSystem,
        desludgeRemainingSec: 3.5,
        desludgeCooldownSec: 45,
        sludgeTankPct: Math.min(100, state.fuelSystem.sludgeTankPct + 2.2),
      },
      eventLog: appendLog(
        state.eventLog,
        'info',
        'HFO Purifier',
        'Manual desludge shoot fired -> discharging sludge to Sludge Tank.',
        now
      ),
      lastUpdatedAt: now,
      version: state.version + 1,
    },
    result: { success: true, message: 'Purifier desludge shoot firing (3.5s)...' },
  };
}

export function commandTogglePurifierHeater(state: SimulationState): SimulationState {
  const now = Date.now();
  const nextActive = !state.fuelSystem.purifierHeaterActive;
  return {
    ...state,
    fuelSystem: {
      ...state.fuelSystem,
      purifierHeaterActive: nextActive,
    },
    eventLog: appendLog(
      state.eventLog,
      'info',
      'HFO Purifier Heater',
      nextActive
        ? 'HFO Purifier steam/electric heater switched ON (target 98°C)'
        : 'HFO Purifier heater switched OFF',
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}

export function commandDrainSludgeTank(state: SimulationState): SimulationState {
  const now = Date.now();
  return {
    ...state,
    fuelSystem: {
      ...state.fuelSystem,
      sludgeTankPct: 8,
    },
    eventLog: appendLog(
      state.eventLog,
      'success',
      'Sludge Tank',
      'Pumped Sludge Tank down to shore reception / incinerator tank (8%).',
      now
    ),
    lastUpdatedAt: now,
    version: state.version + 1,
  };
}
