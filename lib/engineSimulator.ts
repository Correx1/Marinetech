import {
  MainEngineData,
  ParameterOverride,
  OperatingMode,
} from '@/types/vessel';

// MAN B&W 6S50ME-C Specifications
const ENGINE_SPECS = {
  cylinders: 6,
  maxRPM: 127,
  maxPower: 9480, // kW at 100% MCR
  bore: 500, // mm
  stroke: 2000, // mm
};

export class EngineSimulator {
  private mode: OperatingMode = 'normal';
  private overrides: ParameterOverride = {};
  private baseRPM = 85; // Default to ~67% MCR for sea passage
  private time = 0;

  setMode(mode: OperatingMode) {
    this.mode = mode;
    
    // Adjust base RPM based on mode
    switch (mode) {
      case 'maneuvering':
        this.baseRPM = 40 + Math.random() * 40; // Variable 40-80 RPM
        break;
      case 'normal':
        this.baseRPM = 85; // Steady sea passage
        break;
      case 'efficiency':
        this.baseRPM = 75; // Optimized for fuel efficiency
        break;
      case 'fault':
        this.baseRPM = 90; // Higher load when fault occurs
        break;
    }
  }

  setOverride(overrides: ParameterOverride) {
    this.overrides = { ...this.overrides, ...overrides };
  }

  clearOverrides() {
    this.overrides = {};
  }

  generateData(): MainEngineData {
    this.time += 1;

    // Calculate base RPM with slight variation
    let rpm = this.baseRPM;
    if (this.mode === 'maneuvering') {
      rpm += Math.sin(this.time * 0.1) * 15;
    } else {
      rpm += Math.sin(this.time * 0.05) * 2;
    }

    // Apply override if present
    if (this.overrides.rpm !== undefined) {
      rpm = this.overrides.rpm;
    }

    rpm = Math.max(0, Math.min(ENGINE_SPECS.maxRPM, rpm));

    // Calculate load percentage (RPM relative to max)
    const load = (rpm / ENGINE_SPECS.maxRPM) * 100;

    // Calculate power output (cubic relationship with RPM)
    const power = ENGINE_SPECS.maxPower * Math.pow(rpm / ENGINE_SPECS.maxRPM, 3);

    // Fuel consumption (SFOC ~170 g/kWh at optimal load)
    const sfoc = 170 + (load < 70 ? (70 - load) * 0.5 : 0); // Worse efficiency at low load
    const fuelConsumption = (power * sfoc) / 1000; // kg/h

    // Cylinder temperatures (affected by load and cooling)
    const baseCylinderTemp = 320 + (load * 1.3);
    const cylinderTemps = Array.from({ length: ENGINE_SPECS.cylinders }, (_, i) => {
      let temp = baseCylinderTemp + (Math.random() * 20 - 10);
      
      // Apply override to all cylinders if present
      if (this.overrides.cylinderTemp !== undefined) {
        temp = this.overrides.cylinderTemp + (Math.random() * 10 - 5);
      }
      
      // Fault mode: cylinder 3 runs hot
      if (this.mode === 'fault' && i === 2) {
        temp += 80;
      }
      
      return Math.round(temp);
    });

    // Exhaust temperature
    const exhaustTemp = Math.round(250 + (load * 1.5) + (Math.random() * 10 - 5));

    // Turbocharger
    const turboRPM = Math.round(8000 + (rpm / ENGINE_SPECS.maxRPM) * 12000);
    const turboTemp = Math.round(280 + (load * 0.8) + (Math.random() * 8 - 4));

    // Scavenge air
    const scavengeAirPressure = Number((2.0 + (load / 100) * 1.5 + (Math.random() * 0.1 - 0.05)).toFixed(2));
    const scavengeAirTemp = Math.round(35 + (load * 0.3) + (Math.random() * 3 - 1.5));

    return {
      rpm: Math.round(rpm * 10) / 10,
      power: Math.round(power),
      load: Math.round(load * 10) / 10,
      fuelConsumption: Math.round(fuelConsumption * 10) / 10,
      cylinderTemps,
      exhaustTemp,
      turboRPM,
      turboTemp,
      scavengeAirPressure,
      scavengeAirTemp,
      timestamp: Date.now(),
    };
  }
}
