/* eslint-disable @typescript-eslint/no-explicit-any */
import { SystemState, EquipmentState, Interlock } from '@/types/equipment';

export const INITIAL_SYSTEM_STATE: SystemState = {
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
  },
  turningGear: {
    id: 'turning-gear',
    name: 'Turning Gear',
    type: 'engine',
    status: 'stopped',
    runningHours: 450.5,
    autoMode: false,
    localControl: true,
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
  },
};

export class EquipmentManager {
  private systemState: SystemState;
  private interlocks: Map<string, Interlock[]> = new Map();
  private listeners: Set<(state: SystemState) => void> = new Set();
  private simulationInterval: NodeJS.Timeout | null = null;
  private totalElectricalLoad: number = 450; // Base ship load in kW

  constructor(initialState: SystemState = INITIAL_SYSTEM_STATE) {
    this.systemState = JSON.parse(JSON.stringify(initialState));
    this.initializeInterlocks();
    this.startSimulation();
  }

  private initializeInterlocks() {
    this.interlocks.set('main-engine', [
      {
        id: 'me-lube-oil',
        equipment: 'main-engine',
        condition: 'Lube oil pressure must be > 2.5 bar',
        active: true,
        reason: 'Lube oil pump not running or pressure too low',
        severity: 'critical',
      },
      {
        id: 'me-cooling',
        equipment: 'main-engine',
        condition: 'Cooling water pumps must be running',
        active: true,
        reason: 'HT or LT cooling pump not running',
        severity: 'critical',
      },
      {
        id: 'me-starting-air',
        equipment: 'main-engine',
        condition: 'Starting air pressure must be > 25 bar',
        active: true,
        reason: 'Starting air pressure too low',
        severity: 'critical',
      },
      {
        id: 'me-turning-gear',
        equipment: 'main-engine',
        condition: 'Turning gear must be disengaged',
        active: true,
        reason: 'Turning gear is engaged',
        severity: 'critical',
      },
      {
        id: 'me-fuel',
        equipment: 'main-engine',
        condition: 'Fuel oil pump must be running',
        active: true,
        reason: 'Fuel oil pump not running',
        severity: 'critical',
      },
    ]);
  }

  private startSimulation() {
    // Run simulation every 100ms for smooth parameter changes
    this.simulationInterval = setInterval(() => {
      this.updateDynamicParameters();
    }, 100);
  }

  private updateDynamicParameters() {
    let stateChanged = false;

    // Lube Oil Pump - pressure builds gradually (realistic: ~30 seconds to reach 2.7 bar)
    // Corrected range: 2.5-2.8 bar (not 3.8 bar)
    // 0.009 bar per 100ms = 0.09 bar/second = 2.7 bar in ~30 seconds
    if (this.systemState.lubeOilPump.status === 'running') {
      if ((this.systemState.lubeOilPump.pressure || 0) < 2.7) {
        this.systemState.lubeOilPump.pressure = Math.min(2.7, (this.systemState.lubeOilPump.pressure || 0) + 0.009);
        this.systemState.lubeOilPump.flow = Math.min(250, (this.systemState.lubeOilPump.flow || 0) + 0.85);
        stateChanged = true;
      }
    } else if (this.systemState.lubeOilPump.status === 'stopped') {
      if ((this.systemState.lubeOilPump.pressure || 0) > 0) {
        this.systemState.lubeOilPump.pressure = Math.max(0, (this.systemState.lubeOilPump.pressure || 0) - 0.05);
        this.systemState.lubeOilPump.flow = Math.max(0, (this.systemState.lubeOilPump.flow || 0) - 3);
        stateChanged = true;
      }
    }

    // HT Cooling Pump (realistic: ~20 seconds to reach full flow)
    if (this.systemState.htCoolingPump.status === 'running') {
      if ((this.systemState.htCoolingPump.flow || 0) < 180) {
        this.systemState.htCoolingPump.flow = Math.min(180, (this.systemState.htCoolingPump.flow || 0) + 0.9);
        this.systemState.htCoolingPump.pressure = Math.min(2.5, (this.systemState.htCoolingPump.pressure || 0) + 0.0125);
        stateChanged = true;
      }
    } else if (this.systemState.htCoolingPump.status === 'stopped') {
      if ((this.systemState.htCoolingPump.flow || 0) > 0) {
        this.systemState.htCoolingPump.flow = Math.max(0, (this.systemState.htCoolingPump.flow || 0) - 3);
        this.systemState.htCoolingPump.pressure = Math.max(0, (this.systemState.htCoolingPump.pressure || 0) - 0.05);
        stateChanged = true;
      }
    }

    // LT Cooling Pump
    if (this.systemState.ltCoolingPump.status === 'running') {
      if ((this.systemState.ltCoolingPump.flow || 0) < 200) {
        this.systemState.ltCoolingPump.flow = Math.min(200, (this.systemState.ltCoolingPump.flow || 0) + 5);
        this.systemState.ltCoolingPump.pressure = Math.min(2.2, (this.systemState.ltCoolingPump.pressure || 0) + 0.05);
        stateChanged = true;
      }
    } else if (this.systemState.ltCoolingPump.status === 'stopped') {
      if ((this.systemState.ltCoolingPump.flow || 0) > 0) {
        this.systemState.ltCoolingPump.flow = Math.max(0, (this.systemState.ltCoolingPump.flow || 0) - 8);
        this.systemState.ltCoolingPump.pressure = Math.max(0, (this.systemState.ltCoolingPump.pressure || 0) - 0.1);
        stateChanged = true;
      }
    }

    // Fuel Oil Pump (realistic: ~25 seconds to reach 6.5 bar)
    if (this.systemState.fuelOilPump.status === 'running') {
      if ((this.systemState.fuelOilPump.pressure || 0) < 6.5) {
        this.systemState.fuelOilPump.pressure = Math.min(6.5, (this.systemState.fuelOilPump.pressure || 0) + 0.026);
        this.systemState.fuelOilPump.flow = Math.min(120, (this.systemState.fuelOilPump.flow || 0) + 0.48);
        stateChanged = true;
      }
    } else if (this.systemState.fuelOilPump.status === 'stopped') {
      if ((this.systemState.fuelOilPump.pressure || 0) > 0) {
        this.systemState.fuelOilPump.pressure = Math.max(0, (this.systemState.fuelOilPump.pressure || 0) - 0.1);
        this.systemState.fuelOilPump.flow = Math.max(0, (this.systemState.fuelOilPump.flow || 0) - 2);
        stateChanged = true;
      }
    }

    // Main Engine - RPM and load build gradually (realistic: ~2 minutes to reach 85 RPM)
    // 0.07 RPM per 100ms = 0.7 RPM/second = 85 RPM in ~121 seconds (2 minutes)
    if (this.systemState.mainEngine.status === 'running') {
      if ((this.systemState.mainEngine.speed || 0) < 85) {
        this.systemState.mainEngine.speed = Math.min(85, (this.systemState.mainEngine.speed || 0) + 0.07);
        this.systemState.mainEngine.load = Math.min(75, (this.systemState.mainEngine.load || 0) + 0.06);
        stateChanged = true;
      }
    } else if (this.systemState.mainEngine.status === 'stopped') {
      if ((this.systemState.mainEngine.speed || 0) > 0) {
        this.systemState.mainEngine.speed = Math.max(0, (this.systemState.mainEngine.speed || 0) - 0.5);
        this.systemState.mainEngine.load = Math.max(0, (this.systemState.mainEngine.load || 0) - 0.5);
        stateChanged = true;
      }
    }

    // Generators - Load sharing logic
    const runningGenerators = this.systemState.generators.filter(g => g.status === 'running');
    if (runningGenerators.length > 0) {
      const loadPerGenerator = this.totalElectricalLoad / runningGenerators.length;
      
      runningGenerators.forEach(gen => {
        const targetLoad = (loadPerGenerator / 750) * 100; // 750kW per generator
        const currentLoad = gen.load || 0;
        
        if (Math.abs(currentLoad - targetLoad) > 0.5) {
          gen.load = currentLoad + (targetLoad > currentLoad ? 0.5 : -0.5);
          gen.speed = 1500; // Constant speed for synchronous generator
          stateChanged = true;
        }
      });
    }

    // Stopped generators
    this.systemState.generators.forEach(gen => {
      if (gen.status === 'stopped' && (gen.load || 0) > 0) {
        gen.load = Math.max(0, (gen.load || 0) - 2);
        gen.speed = Math.max(0, (gen.speed || 0) - 50);
        stateChanged = true;
      }
    });

    if (stateChanged) {
      this.notifyListeners();
    }
  }

  getSystemState(): SystemState {
    return JSON.parse(JSON.stringify(this.systemState));
  }

  subscribe(listener: (state: SystemState) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.getSystemState()));
  }

  checkInterlocks(equipmentId: string, lubeOilPressure: number, startingAirPressure: number): Interlock[] {
    const interlocks = this.interlocks.get(equipmentId) || [];
    
    return interlocks.map(interlock => {
      let active = false;

      switch (interlock.id) {
        case 'me-lube-oil':
          active = this.systemState.lubeOilPump.status !== 'running' || lubeOilPressure < 2.5;
          break;
        case 'me-cooling':
          active = this.systemState.htCoolingPump.status !== 'running' || 
                   this.systemState.ltCoolingPump.status !== 'running';
          break;
        case 'me-starting-air':
          active = startingAirPressure < 25;
          break;
        case 'me-turning-gear':
          active = this.systemState.turningGear.status === 'running';
          break;
        case 'me-fuel':
          active = this.systemState.fuelOilPump.status !== 'running';
          break;
      }

      return { ...interlock, active };
    });
  }

  async startEquipment(equipmentId: string, lubeOilPressure: number = 0, startingAirPressure: number = 0): Promise<{ success: boolean; message: string; interlocks?: Interlock[] }> {
    // Check interlocks for main engine
    if (equipmentId === 'main-engine') {
      const activeInterlocks = this.checkInterlocks(equipmentId, lubeOilPressure, startingAirPressure);
      const criticalInterlocks = activeInterlocks.filter(i => i.active && i.severity === 'critical');
      
      if (criticalInterlocks.length > 0) {
        return {
          success: false,
          message: 'Cannot start main engine - safety interlocks active',
          interlocks: criticalInterlocks,
        };
      }
    }

    const equipment = this.findEquipment(equipmentId);
    if (!equipment) {
      return { success: false, message: 'Equipment not found' };
    }

    if (equipment.status === 'running') {
      return { success: false, message: 'Equipment already running' };
    }

    if (equipment.localControl) {
      return { success: false, message: 'Equipment in local control - cannot start remotely' };
    }

    // Check if auxiliary equipment requires generator power
    const auxiliaryEquipment = [
      'lube-oil-pump',
      'lube-oil-standby-pump', 
      'ht-cooling-pump',
      'lt-cooling-pump',
      'fuel-oil-pump',
      'starting-air-compressor',
      'fuel-transfer-pump',
      'ballast-pump',
      'fire-pump'
    ];

    if (auxiliaryEquipment.includes(equipmentId)) {
      const hasRunningGenerator = this.systemState.generators.some(g => g.status === 'running');
      if (!hasRunningGenerator) {
        return { 
          success: false, 
          message: 'Cannot start auxiliary equipment - No generator running. Start at least one generator first for electrical power.' 
        };
      }
    }

    equipment.status = 'starting';
    console.log(`[EquipmentManager] Starting ${equipmentId}, status: starting`);
    this.notifyListeners();

    await new Promise(resolve => setTimeout(resolve, 2000));

    equipment.status = 'running';
    console.log(`[EquipmentManager] ${equipmentId} now RUNNING, pressure: ${equipment.pressure}, flow: ${equipment.flow}`);
    this.notifyListeners();

    return { success: true, message: `${equipment.name} started successfully` };
  }

  async stopEquipment(equipmentId: string): Promise<{ success: boolean; message: string }> {
    const equipment = this.findEquipment(equipmentId);
    if (!equipment) {
      return { success: false, message: 'Equipment not found' };
    }

    if (equipment.status === 'stopped') {
      return { success: false, message: 'Equipment already stopped' };
    }

    if (equipment.localControl) {
      return { success: false, message: 'Equipment in local control - cannot stop remotely' };
    }

    equipment.status = 'stopping';
    this.notifyListeners();

    await new Promise(resolve => setTimeout(resolve, 1500));

    equipment.status = 'stopped';
    this.notifyListeners();

    return { success: true, message: `${equipment.name} stopped successfully` };
  }

  private findEquipment(equipmentId: string): EquipmentState | null {
    if (this.systemState.mainEngine.id === equipmentId) return this.systemState.mainEngine;
    if (this.systemState.lubeOilPump.id === equipmentId) return this.systemState.lubeOilPump;
    if (this.systemState.lubeOilStandbyPump.id === equipmentId) return this.systemState.lubeOilStandbyPump;
    if (this.systemState.htCoolingPump.id === equipmentId) return this.systemState.htCoolingPump;
    if (this.systemState.ltCoolingPump.id === equipmentId) return this.systemState.ltCoolingPump;
    if (this.systemState.fuelOilPump.id === equipmentId) return this.systemState.fuelOilPump;
    if (this.systemState.startingAirCompressor.id === equipmentId) return this.systemState.startingAirCompressor;
    if (this.systemState.turningGear.id === equipmentId) return this.systemState.turningGear;
    if (this.systemState.fuelTransferPump.id === equipmentId) return this.systemState.fuelTransferPump;
    if (this.systemState.ballastPump.id === equipmentId) return this.systemState.ballastPump;
    if (this.systemState.firePump.id === equipmentId) return this.systemState.firePump;
    
    const generator = this.systemState.generators.find(g => g.id === equipmentId);
    if (generator) return generator;

    return null;
  }

  updateEquipmentParameter(equipmentId: string, parameter: string, value: number) {
    const equipment = this.findEquipment(equipmentId);
    if (equipment) {
      (equipment as any)[parameter] = value;
      this.notifyListeners();
    }
  }

  // Add load to electrical system (simulates equipment turning on)
  addElectricalLoad(loadKW: number) {
    this.totalElectricalLoad += loadKW;
  }

  // Remove load from electrical system
  removeElectricalLoad(loadKW: number) {
    this.totalElectricalLoad = Math.max(450, this.totalElectricalLoad - loadKW);
  }

  cleanup() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
    }
  }
}
