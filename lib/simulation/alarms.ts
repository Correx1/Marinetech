import { SystemState } from '@/types/equipment';
import { ActiveFaults, FuelSystemState, ProtectionStatus } from '@/types/simulation';
import { AlarmData, VesselData } from '@/types/vessel';
import { getSeverityLevel, SAFETY_THRESHOLDS } from '@/lib/thresholds';

export interface AlarmEvaluationResult {
  alarms: AlarmData[];
  alarmHistory: AlarmData[];
  newlyTriggered: AlarmData[];
}

export function evaluateAlarms(
  data: VesselData,
  systemState: SystemState,
  prevAlarms: AlarmData[],
  prevHistory: AlarmData[],
  prevData: VesselData | null,
  blackoutActive: boolean,
  protectionStatus: ProtectionStatus = 'normal',
  protectionReason: string | null = null,
  activeFaults?: ActiveFaults,
  fuelSystem?: FuelSystemState
): AlarmEvaluationResult {
  const prevById = new Map<string, AlarmData>(prevAlarms.map(a => [a.id, a]));
  const activeById = new Map<string, AlarmData>();
  const newlyTriggered: AlarmData[] = [];
  const now = Date.now();

  const registerAlarm = (
    id: string,
    severity: 'critical' | 'warning' | 'caution',
    message: string,
    system: string,
    value?: number,
    threshold?: number
  ) => {
    const existing = prevById.get(id);
    if (existing) {
      activeById.set(id, {
        ...existing,
        severity,
        message,
        value,
        threshold,
      });
    } else {
      const created: AlarmData = {
        id,
        severity,
        message,
        system,
        timestamp: now,
        acknowledged: false,
        value,
        threshold,
      };
      activeById.set(id, created);
      newlyTriggered.push(created);
    }
  };

  const evaluateThreshold = (
    paramKey: string,
    value: number,
    label: string,
    system: string,
    customIdPrefix?: string
  ) => {
    const severity = getSeverityLevel(paramKey, value);
    const threshold = SAFETY_THRESHOLDS[paramKey];
    if (severity === 'normal' || !threshold) return;

    const prefix = customIdPrefix || paramKey;
    const alarmId = `${prefix}-${severity}`;
    const roundedValue = Math.round(value * 100) / 100;
    let message = '';
    let thresholdValue = 0;

    switch (severity) {
      case 'caution':
        message = `CAUTION: ${label} (${roundedValue}) entering caution zone`;
        thresholdValue = value > threshold.normal.max ? threshold.normal.max : threshold.normal.min;
        break;
      case 'warning':
        message = `WARNING: ${label} (${roundedValue}) in warning zone`;
        thresholdValue = value > threshold.caution.max ? threshold.caution.max : threshold.caution.min;
        break;
      case 'critical':
        message = `CRITICAL: ${label} (${roundedValue}) exceeds critical limit!`;
        thresholdValue = value > threshold.warning.max ? threshold.warning.max : threshold.warning.min;
        break;
    }

    registerAlarm(alarmId, severity, message, system, roundedValue, thresholdValue);
  };

  const isEngineActive =
    systemState.mainEngine.status === 'running' ||
    systemState.mainEngine.status === 'starting' ||
    data.mainEngine.rpm > 5;

  // Blackout alarm when bus has no power
  const hasPower = systemState.generators.some(g => g.status === 'running');
  if (blackoutActive && !hasPower) {
    registerAlarm(
      'bus-blackout',
      'critical',
      'CRITICAL: Main Switchboard Blackout - Zero electrical bus power!',
      'Electrical Bus'
    );
  }

  // Generator overload alarms
  data.auxiliary.generators.forEach(gen => {
    if (gen.running && gen.load > 98) {
      registerAlarm(
        `gen-${gen.id}-overload`,
        'critical',
        `CRITICAL: Generator ${gen.id} overload (${gen.load.toFixed(1)}%) - Shed load or start standby generator!`,
        'Electrical Bus',
        gen.load,
        98
      );
    } else if (gen.running && gen.load > 90) {
      registerAlarm(
        `gen-${gen.id}-overload`,
        'warning',
        `WARNING: Generator ${gen.id} load ${gen.load.toFixed(1)}% > 90% - Start standby generator!`,
        'Electrical Bus',
        gen.load,
        90
      );
    }
  });

  // Equipment fault alarms
  if (systemState.lubeOilPump.status === 'fault') {
    registerAlarm(
      'equip-lube-oil-fault',
      'critical',
      'CRITICAL: Main Lube Oil Pump FAULT / TRIPPED',
      'Lubrication System'
    );
  }
  systemState.generators.forEach(gen => {
    if (gen.status === 'fault') {
      registerAlarm(
        `equip-${gen.id}-fault`,
        'critical',
        `CRITICAL: ${gen.name} FAULT / TRIPPED`,
        'Electrical Bus'
      );
    }
  });

  if (systemState.ltCoolingPump.status === 'fault') {
    registerAlarm(
      'equip-lt-cooling-fault',
      'critical',
      'CRITICAL: LT / Sea Water Cooling Pump FAULT / TRIPPED',
      'Cooling System'
    );
  }

  // Scavenge fire, turbocharger surge, and low starting air alarms
  if (activeFaults?.['scavenge-air-fire'] || data.mainEngine.scavengeAirTemp > 90) {
    registerAlarm(
      'scavenge-air-fire',
      'critical',
      `CRITICAL: SCAVENGE AIR BOX FIRE (${data.mainEngine.scavengeAirTemp}°C) — Reduce ME < 45 RPM & discharge Scavenge CO₂!`,
      'Main Engine',
      data.mainEngine.scavengeAirTemp,
      90
    );
  } else if (data.mainEngine.scavengeAirTemp > 62) {
    registerAlarm(
      'scavenge-air-temp-high',
      'warning',
      `WARNING: High scavenge air receiver temperature (${data.mainEngine.scavengeAirTemp}°C)`,
      'Main Engine',
      data.mainEngine.scavengeAirTemp,
      62
    );
  }

  if (activeFaults?.['turbocharger-surge'] && isEngineActive) {
    registerAlarm(
      'turbocharger-surge',
      'warning',
      'WARNING: Turbocharger surging — Reduce Main Engine load below 50%!',
      'Main Engine'
    );
  }

  const airPressure = systemState.startingAirCompressor.pressure || 0;
  if (airPressure < 24) {
    registerAlarm(
      'starting-air-low',
      'warning',
      `WARNING: Low starting air receiver pressure (${airPressure.toFixed(1)} bar)`,
      'Starting Air',
      airPressure,
      24
    );
  }

  // Fuel starvation, cooling pump shutdown while running, and internal ME faults
  const fuelPressure = systemState.fuelOilPump.pressure || 0;
  if (isEngineActive && (systemState.fuelOilPump.status !== 'running' || fuelPressure < 4.0)) {
    registerAlarm(
      'fuel-oil-starvation',
      'critical',
      `CRITICAL: Fuel Oil Pressure Low (${fuelPressure.toFixed(1)} bar) — Main Engine Starving!`,
      'Fuel System',
      fuelPressure,
      4.0
    );
  }

  if (
    isEngineActive &&
    (systemState.htCoolingPump.status !== 'running' ||
      systemState.ltCoolingPump.status !== 'running')
  ) {
    registerAlarm(
      'cooling-loss-running',
      'critical',
      'CRITICAL: HT/LT Cooling Pump Stopped while Main Engine Running — Overheat Imminent!',
      'Cooling System'
    );
  }

  if (activeFaults?.['exhaust-valve-leak'] && isEngineActive) {
    registerAlarm(
      'me-exhaust-valve-leak',
      'warning',
      'WARNING: Cylinder #5 Exhaust Valve Blow-By — High Cyl #5 & Exhaust Temp',
      'Main Engine'
    );
  }

  if (activeFaults?.['main-bearing-overheat']) {
    registerAlarm(
      'me-omd-bearing-overheat',
      'critical',
      'CRITICAL: Crankcase Oil Mist High (OMD) — Main Bearing Overheat Detected!',
      'Main Engine'
    );
  }

  if (activeFaults?.['fuel-rack-sticking'] && isEngineActive) {
    registerAlarm(
      'me-fuel-rack-hunting',
      'warning',
      'WARNING: Main Engine Governor / Fuel Rack Hunting — Unstable RPM',
      'Main Engine'
    );
  }

  // HFO Purifier & Fuel Oil Transfer Tank alarms
  if (systemState.hfoPurifier?.status === 'fault') {
    registerAlarm(
      'equip-hfo-purifier-fault',
      'critical',
      'CRITICAL: HFO Purifier Bowl Vibration / Sludge Choke Trip!',
      'Fuel System'
    );
  }

  if (fuelSystem) {
    if (fuelSystem.serviceTankPct < 8) {
      registerAlarm(
        'fuel-service-tank-critical',
        'critical',
        `CRITICAL: HFO Service Tank Low (${fuelSystem.serviceTankPct.toFixed(1)}%) — Start HFO Purifier!`,
        'Fuel System',
        fuelSystem.serviceTankPct,
        8
      );
    } else if (fuelSystem.serviceTankPct < 20) {
      registerAlarm(
        'fuel-service-tank-low',
        'warning',
        `WARNING: HFO Service Tank Low (${fuelSystem.serviceTankPct.toFixed(1)}%) — Start HFO Purifier`,
        'Fuel System',
        fuelSystem.serviceTankPct,
        20
      );
    }

    if (fuelSystem.settlingTankPct < 15) {
      registerAlarm(
        'fuel-settling-tank-low',
        'warning',
        `WARNING: HFO Settling Tank Low (${fuelSystem.settlingTankPct.toFixed(1)}%) — Start Fuel Transfer Pump`,
        'Fuel System',
        fuelSystem.settlingTankPct,
        15
      );
    }

    if (fuelSystem.sludgeTankPct > 85) {
      registerAlarm(
        'fuel-sludge-tank-high',
        'warning',
        `WARNING: HFO Sludge Tank High (${fuelSystem.sludgeTankPct.toFixed(0)}%) — Drain Sludge Tank!`,
        'Fuel System',
        fuelSystem.sludgeTankPct,
        85
      );
    }
  }

  // Engine protection alarms
  if (protectionStatus === 'slowdown') {
    registerAlarm(
      'me-auto-slowdown',
      'warning',
      `WARNING: AUTO-SLOWDOWN active - ${protectionReason || 'High temperature'}`,
      'Main Engine'
    );
  } else if (protectionStatus === 'shutdown') {
    registerAlarm(
      'me-auto-shutdown',
      'critical',
      `CRITICAL: AUTO-SHUTDOWN TRIP - ${protectionReason || 'Engine protection triggered'}`,
      'Main Engine'
    );
  }

  // Main engine RPM
  evaluateThreshold('rpm', data.mainEngine.rpm, 'Main Engine RPM', 'Main Engine');

  // Cylinder temperatures
  data.mainEngine.cylinderTemps.forEach((temp, index) => {
    evaluateThreshold(
      'cylinderTemp',
      temp,
      `Cylinder ${index + 1} Temperature`,
      'Main Engine',
      `cyl-${index + 1}`
    );
  });

  // Exhaust temperature
  evaluateThreshold('exhaustTemp', data.mainEngine.exhaustTemp, 'Exhaust Temperature', 'Main Engine');

  // Cooling water temperature
  evaluateThreshold(
    'coolingWaterTemp',
    data.cooling.htOutletTemp,
    'HT Cooling Water Temperature',
    'Cooling System'
  );

  // State-aware suppression: only alarm on low lube oil or low scavenge pressure when engine is active
  if (isEngineActive) {
    evaluateThreshold(
      'lubeOilPressure',
      data.lubeOil.pressure,
      'Lube Oil Pressure',
      'Lubrication System'
    );

    if (data.mainEngine.rpm > 20) {
      evaluateThreshold(
        'scavengeAirPressure',
        data.mainEngine.scavengeAirPressure,
        'Scavenge Air Pressure',
        'Main Engine'
      );
    }

    // Correlation alarms
    if (data.mainEngine.rpm > 108 && data.mainEngine.cylinderTemps.some(t => t > 480)) {
      registerAlarm(
        'correlation-rpm-temp',
        'critical',
        'CRITICAL: High RPM combined with elevated cylinder temperatures - Reduce load immediately!',
        'Main Engine'
      );
    }

    if (data.mainEngine.load > 85 && data.cooling.htOutletTemp > 88) {
      registerAlarm(
        'correlation-load-cooling',
        'warning',
        'WARNING: High load with insufficient cooling - Risk of overheating',
        'Cooling System'
      );
    }

    if (data.lubeOil.pressure < 2.5 && data.mainEngine.rpm > 40) {
      registerAlarm(
        'correlation-lube-rpm',
        'critical',
        'CRITICAL: Low lube oil pressure while engine running - Bearing damage risk!',
        'Lubrication System',
        data.lubeOil.pressure,
        2.5
      );
    }
  }

  // Rate-of-change alarms
  if (prevData) {
    const avgCurrentTemp =
      data.mainEngine.cylinderTemps.reduce((a, b) => a + b, 0) /
      data.mainEngine.cylinderTemps.length;
    const avgPreviousTemp =
      prevData.mainEngine.cylinderTemps.reduce((a, b) => a + b, 0) /
      prevData.mainEngine.cylinderTemps.length;

    if (avgCurrentTemp - avgPreviousTemp > 25) {
      registerAlarm(
        'rate-temp-increase',
        'warning',
        `WARNING: Rapid cylinder temperature spike (+${Math.round(avgCurrentTemp - avgPreviousTemp)}°C)`,
        'Main Engine'
      );
    }

    if (isEngineActive && prevData.lubeOil.pressure - data.lubeOil.pressure > 0.6) {
      registerAlarm(
        'rate-pressure-drop',
        'critical',
        'CRITICAL: Rapid lube oil pressure drop detected - Check pumps and piping!',
        'Lubrication System'
      );
    }
  }

  const alarms = Array.from(activeById.values());
  const nextHistory =
    newlyTriggered.length > 0
      ? [...prevHistory, ...newlyTriggered].slice(-100)
      : prevHistory;

  return {
    alarms,
    alarmHistory: nextHistory,
    newlyTriggered,
  };
}
