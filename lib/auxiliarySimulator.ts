import {
  AuxiliaryEngineData,
  CoolingSystemData,
  LubeOilData,
  EnvironmentalData,
  ParameterOverride,
  OperatingMode,
} from '@/types/vessel';

export class AuxiliarySimulator {
  private mode: OperatingMode = 'normal';
  private overrides: ParameterOverride = {};
  private time = 0;
  private generatorRunningHours = [12450, 11230, 13890];

  setMode(mode: OperatingMode) {
    this.mode = mode;
  }

  setOverride(overrides: ParameterOverride) {
    this.overrides = { ...this.overrides, ...overrides };
  }

  clearOverrides() {
    this.overrides = {};
  }

  generateAuxiliaryData(mainEngineLoad: number): AuxiliaryEngineData {
    this.time += 1;

    // Determine which generators are running based on load
    const totalPowerNeeded = 800 + (mainEngineLoad / 100) * 400; // Base + variable load
    
    const generators = [
      {
        id: 1,
        running: true,
        load: Math.min(85, (totalPowerNeeded / 1000) * 100 + (Math.random() * 5 - 2.5)),
        power: Math.round(totalPowerNeeded * 0.6),
        frequency: 60 + (Math.random() * 0.2 - 0.1),
        voltage: 440 + (Math.random() * 2 - 1),
        runningHours: this.generatorRunningHours[0] + this.time / 3600,
      },
      {
        id: 2,
        running: totalPowerNeeded > 800,
        load: totalPowerNeeded > 800 ? Math.min(75, ((totalPowerNeeded - 800) / 1000) * 100) : 0,
        power: totalPowerNeeded > 800 ? Math.round((totalPowerNeeded - 800) * 0.4) : 0,
        frequency: 60 + (Math.random() * 0.2 - 0.1),
        voltage: 440 + (Math.random() * 2 - 1),
        runningHours: this.generatorRunningHours[1],
      },
      {
        id: 3,
        running: false,
        load: 0,
        power: 0,
        frequency: 0,
        voltage: 0,
        runningHours: this.generatorRunningHours[2],
      },
    ];

    // Apply generator load override if present
    if (this.overrides.generatorLoad !== undefined) {
      generators[0].load = this.overrides.generatorLoad;
      generators[0].power = Math.round((this.overrides.generatorLoad / 100) * 1000);
    }

    return {
      generators: generators.map(g => ({
        ...g,
        load: Math.round(g.load * 10) / 10,
        frequency: Math.round(g.frequency * 10) / 10,
        voltage: Math.round(g.voltage * 10) / 10,
        runningHours: Math.round(g.runningHours * 10) / 10,
      })),
      timestamp: Date.now(),
    };
  }

  generateCoolingData(mainEngineLoad: number): CoolingSystemData {
    const baseTemp = 75;
    const loadFactor = mainEngineLoad / 100;

    let htOutletTemp = baseTemp + (loadFactor * 10) + (Math.random() * 2 - 1);
    
    // Apply override if present
    if (this.overrides.coolingWaterTemp !== undefined) {
      htOutletTemp = this.overrides.coolingWaterTemp;
    }

    // Fault mode: cooling system degraded
    if (this.mode === 'fault') {
      htOutletTemp += 8;
    }

    const htInletTemp = htOutletTemp - 5 - (Math.random() * 1);
    const ltOutletTemp = 36 + (loadFactor * 6) + (Math.random() * 1.5 - 0.75);
    const ltInletTemp = ltOutletTemp - 4 - (Math.random() * 0.5);
    const seaWaterTemp = 22 + (Math.random() * 1 - 0.5);
    const flowRate = 180 + (loadFactor * 40) + (Math.random() * 5 - 2.5);

    return {
      htInletTemp: Math.round(htInletTemp * 10) / 10,
      htOutletTemp: Math.round(htOutletTemp * 10) / 10,
      ltInletTemp: Math.round(ltInletTemp * 10) / 10,
      ltOutletTemp: Math.round(ltOutletTemp * 10) / 10,
      seaWaterTemp: Math.round(seaWaterTemp * 10) / 10,
      flowRate: Math.round(flowRate * 10) / 10,
      timestamp: Date.now(),
    };
  }

  generateLubeOilData(mainEngineLoad: number): LubeOilData {
    const loadFactor = mainEngineLoad / 100;

    let pressure = 3.8 + (loadFactor * 0.7) + (Math.random() * 0.2 - 0.1);
    
    // Apply override if present
    if (this.overrides.lubeOilPressure !== undefined) {
      pressure = this.overrides.lubeOilPressure;
    }

    // Fault mode: low lube oil pressure
    if (this.mode === 'fault') {
      pressure -= 1.2;
    }

    const temperature = 45 + (loadFactor * 8) + (Math.random() * 2 - 1);
    const condition = Math.max(0, Math.min(100, 92 - (this.time / 10000) + (Math.random() * 2 - 1)));
    const flowRate = 450 + (loadFactor * 100) + (Math.random() * 10 - 5);

    return {
      pressure: Math.round(pressure * 100) / 100,
      temperature: Math.round(temperature * 10) / 10,
      condition: Math.round(condition),
      flowRate: Math.round(flowRate * 10) / 10,
      timestamp: Date.now(),
    };
  }

  generateEnvironmentalData(fuelConsumption: number, power: number): EnvironmentalData {
    const fuelSulfurContent = this.overrides.fuelSulfurContent ?? 0.1; // 0.1% default (compliant)

    // NOx emissions (Tier II: ~14-15 g/kWh, Tier III: ~3.4 g/kWh)
    const nox = 14.2 + (Math.random() * 0.5 - 0.25);

    // SOx emissions depend on fuel sulfur content
    const sox = fuelSulfurContent * 20 + (Math.random() * 0.2 - 0.1);

    // EEOI calculation (simplified)
    const eeoi = (fuelConsumption * 3.114) / (power * 0.001); // Simplified formula

    return {
      nox: Math.round(nox * 100) / 100,
      sox: Math.round(sox * 100) / 100,
      fuelSulfurContent: Math.round(fuelSulfurContent * 1000) / 1000,
      eeoi: Math.round(eeoi * 100) / 100,
      timestamp: Date.now(),
    };
  }
}
