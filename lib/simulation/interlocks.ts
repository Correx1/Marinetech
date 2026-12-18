import { EquipmentState, Interlock, SystemState } from '@/types/equipment';
import { EquipmentActionResult, SimulationState } from '@/types/simulation';
import { AUXILIARY_EQUIPMENT_IDS } from '@/lib/simulation/scenarios';

export function hasElectricalPower(systemState: SystemState): boolean {
  return systemState.generators.some(g => g.status === 'running');
}

export function getEffectiveLubeOilPressure(systemState: SystemState): number {
  const mainP = systemState.lubeOilPump.status === 'running' ? systemState.lubeOilPump.pressure || 0 : 0;
  const standbyP =
    systemState.lubeOilStandbyPump.status === 'running'
      ? systemState.lubeOilStandbyPump.pressure || 0
      : 0;
  return Math.max(mainP, standbyP, systemState.lubeOilPump.pressure || 0);
}

export function evaluateMainEngineInterlocks(systemState: SystemState): Interlock[] {
  const lubePumpRunning =
    systemState.lubeOilPump.status === 'running' ||
    systemState.lubeOilStandbyPump.status === 'running';
  const lubeOilPressure = getEffectiveLubeOilPressure(systemState);
  const startingAirPressure = systemState.startingAirCompressor.pressure || 0;
  const fuelPressure = systemState.fuelOilPump.pressure || 0;

  return [
    {
      id: 'me-lube-oil',
      equipment: 'main-engine',
      condition: 'Lube oil pressure must be >= 2.5 bar',
      active: !lubePumpRunning || lubeOilPressure < 2.5,
      reason: `Lube oil pump ${lubePumpRunning ? 'running' : 'stopped'} (${lubeOilPressure.toFixed(2)} / 2.50 bar)`,
      severity: 'critical',
    },
    {
      id: 'me-cooling',
      equipment: 'main-engine',
      condition: 'HT & LT cooling water pumps must be running',
      active:
        systemState.htCoolingPump.status !== 'running' ||
        systemState.ltCoolingPump.status !== 'running',
      reason: `HT: ${systemState.htCoolingPump.status.toUpperCase()}, LT: ${systemState.ltCoolingPump.status.toUpperCase()}`,
      severity: 'critical',
    },
    {
      id: 'me-starting-air',
      equipment: 'main-engine',
      condition: 'Starting air pressure must be >= 25 bar',
      active: startingAirPressure < 25,
      reason: `Starting air receiver at ${startingAirPressure.toFixed(1)} bar (min 25.0 bar)`,
      severity: 'critical',
    },
    {
      id: 'me-turning-gear',
      equipment: 'main-engine',
      condition: 'Turning gear must be disengaged',
      active: systemState.turningGear.status === 'running' || systemState.turningGear.status === 'starting',
      reason:
        systemState.turningGear.status === 'running'
          ? 'Turning gear is currently engaged'
          : 'Turning gear is disengaged',
      severity: 'critical',
    },
    {
      id: 'me-fuel',
      equipment: 'main-engine',
      condition: 'Fuel oil pump running with pressure >= 4.0 bar',
      active: systemState.fuelOilPump.status !== 'running' || fuelPressure < 4.0,
      reason: `Fuel oil pump ${systemState.fuelOilPump.status} (${fuelPressure.toFixed(1)} / 4.0 bar)`,
      severity: 'critical',
    },
  ];
}

export function findEquipmentInState(systemState: SystemState, equipmentId: string): EquipmentState | null {
  if (systemState.mainEngine.id === equipmentId) return systemState.mainEngine;
  if (systemState.lubeOilPump.id === equipmentId) return systemState.lubeOilPump;
  if (systemState.lubeOilStandbyPump.id === equipmentId) return systemState.lubeOilStandbyPump;
  if (systemState.htCoolingPump.id === equipmentId) return systemState.htCoolingPump;
  if (systemState.ltCoolingPump.id === equipmentId) return systemState.ltCoolingPump;
  if (systemState.fuelOilPump.id === equipmentId) return systemState.fuelOilPump;
  if (systemState.startingAirCompressor.id === equipmentId) return systemState.startingAirCompressor;
  if (systemState.turningGear.id === equipmentId) return systemState.turningGear;
  if (systemState.fuelTransferPump.id === equipmentId) return systemState.fuelTransferPump;
  if (systemState.hfoPurifier.id === equipmentId) return systemState.hfoPurifier;
  if (systemState.ballastPump.id === equipmentId) return systemState.ballastPump;
  if (systemState.firePump.id === equipmentId) return systemState.firePump;

  const generator = systemState.generators.find(g => g.id === equipmentId);
  return generator || null;
}

export function checkCanStartEquipment(
  state: SimulationState,
  equipmentId: string
): EquipmentActionResult {
  const equipment = findEquipmentInState(state.systemState, equipmentId);
  if (!equipment) {
    return { success: false, message: 'Equipment not found' };
  }

  if (equipment.status === 'running' || equipment.status === 'starting') {
    return { success: false, message: `${equipment.name} is already ${equipment.status}` };
  }

  if (equipment.localControl) {
    return {
      success: false,
      message: `${equipment.name} is in LOCAL control - switch to REMOTE first`,
    };
  }

  if (equipmentId === 'turning-gear') {
    if (
      state.systemState.mainEngine.status === 'running' ||
      state.systemState.mainEngine.status === 'starting' ||
      (state.systemState.mainEngine.speed || 0) > 1
    ) {
      return {
        success: false,
        message: 'Cannot engage Turning Gear while Main Engine is running or spinning',
      };
    }
  }

  if (AUXILIARY_EQUIPMENT_IDS.includes(equipmentId) && !hasElectricalPower(state.systemState)) {
    return {
      success: false,
      message:
        'Cannot start auxiliary equipment - No generator running. Start at least one generator first for electrical power.',
    };
  }

  if (
    equipmentId === 'starting-air-compressor' &&
    equipment.autoMode &&
    (equipment.pressure || 0) >= 29.9
  ) {
    return {
      success: false,
      message:
        'Starting Air Receiver is already full (30.0 bar) in AUTO mode - auto-recharges below 25 bar. Switch to MANUAL to run continuously.',
    };
  }

  if (
    equipmentId === 'fuel-oil-pump' &&
    state.fuelSystem.serviceTankPct < 1
  ) {
    return {
      success: false,
      message:
        'HFO Service Tank is EMPTY (< 1%) - start Fuel Transfer Pump & HFO Purifier to refill day tank!',
    };
  }

  if (equipmentId === 'main-engine') {
    const interlocks = evaluateMainEngineInterlocks(state.systemState);
    const activeCritical = interlocks.filter(i => i.active && i.severity === 'critical');
    if (activeCritical.length > 0) {
      return {
        success: false,
        message: 'Cannot start Main Engine - safety interlocks active',
        interlocks: activeCritical,
      };
    }
  }

  return { success: true, message: `Starting ${equipment.name}` };
}
