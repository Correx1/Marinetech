export interface MainEngineData {
    rpm: number;
    power: number; // kW
    load: number; // percentage
    fuelConsumption: number; // kg/h
    cylinderTemps: number[]; // °C for each cylinder
    exhaustTemp: number; // °C
    turboRPM: number;
    turboTemp: number; // °C
    scavengeAirPressure: number; // bar
    scavengeAirTemp: number; // °C
    timestamp: number;
}

export interface AuxiliaryEngineData {
    generators: GeneratorData[];
    timestamp: number;
}

export interface GeneratorData {
    id: number;
    running: boolean;
    load: number; // percentage
    power: number; // kW
    frequency: number; // Hz
    voltage: number; // V
    runningHours: number;
}

export interface CoolingSystemData {
    htInletTemp: number; // °C
    htOutletTemp: number; // °C
    ltInletTemp: number; // °C
    ltOutletTemp: number; // °C
    seaWaterTemp: number; // °C
    flowRate: number; // m³/h
    timestamp: number;
}

export interface LubeOilData {
    pressure: number; // bar
    temperature: number; // °C
    condition: number; // 0-100 quality index
    flowRate: number; // L/min
    timestamp: number;
}

export interface AlarmData {
    id: string;
    severity: 'critical' | 'warning' | 'caution';
    message: string;
    system: string;
    timestamp: number;
    acknowledged: boolean;
    value?: number;
    threshold?: number;
}

export interface EnvironmentalData {
    nox: number; // g/kWh
    sox: number; // g/kWh
    fuelSulfurContent: number; // percentage
    eeoi: number; // Energy Efficiency Operational Indicator
    timestamp: number;
}

export interface VesselData {
    mainEngine: MainEngineData;
    auxiliary: AuxiliaryEngineData;
    cooling: CoolingSystemData;
    lubeOil: LubeOilData;
    environmental: EnvironmentalData;
    alarms: AlarmData[];
}

export interface ParameterOverride {
    rpm?: number;
    cylinderTemp?: number;
    lubeOilPressure?: number;
    coolingWaterTemp?: number;
    fuelSulfurContent?: number;
    generatorLoad?: number;
}

export type OperatingMode = 'normal' | 'maneuvering' | 'fault' | 'efficiency';

export interface SafetyThreshold {
    parameter: string;
    normal: {
        min: number;
        max: number
    };
    caution: {
        min: number;
        max: number
    };
    warning: {
        min: number;
        max: number
    };
    critical: {
        min: number;
        max: number
    };
}
