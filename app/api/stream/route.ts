import { NextRequest } from 'next/server';
import { EngineSimulator } from '@/lib/engineSimulator';
import { AuxiliarySimulator } from '@/lib/auxiliarySimulator';
import { AlertEngine } from '@/lib/alertEngine';
import { VesselData, OperatingMode, ParameterOverride } from '@/types/vessel';
import { equipmentManager } from '@/lib/equipmentManagerSingleton';

const engineSim = new EngineSimulator();
const auxSim = new AuxiliarySimulator();
const alertEngine = new AlertEngine();

// Store current mode and overrides
let currentMode: OperatingMode = 'normal';
let currentOverrides: ParameterOverride = {};

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  // Check for mode and override parameters
  const searchParams = request.nextUrl.searchParams;
  const mode = searchParams.get('mode') as OperatingMode | null;
  const overrideParam = searchParams.get('override');

  if (mode) {
    currentMode = mode;
    engineSim.setMode(mode);
    auxSim.setMode(mode);
  }

  if (overrideParam) {
    try {
      currentOverrides = JSON.parse(overrideParam);
      engineSim.setOverride(currentOverrides);
      auxSim.setOverride(currentOverrides);
    } catch (e) {
      console.error('Failed to parse override:', e);
    }
  }

  const stream = new ReadableStream({
    async start(controller) {
      const sendData = () => {
        try {
          // Get equipment state
          const equipmentState = equipmentManager.getSystemState();
          console.log('[SSE Stream] Lube oil pump status:', equipmentState.lubeOilPump.status, 'pressure:', equipmentState.lubeOilPump.pressure);

          // Generate base data from simulators
          const mainEngine = engineSim.generateData();
          const auxiliary = auxSim.generateAuxiliaryData(mainEngine.load);
          const cooling = auxSim.generateCoolingData(mainEngine.load);
          const lubeOil = auxSim.generateLubeOilData(mainEngine.load);
          const environmental = auxSim.generateEnvironmentalData(
            mainEngine.fuelConsumption,
            mainEngine.power
          );

          // INTEGRATE EQUIPMENT STATE WITH VESSEL DATA
          // Override simulated values with actual equipment state
          
          // Lube oil - use actual pump pressure and flow
          if (equipmentState.lubeOilPump.status === 'running') {
            lubeOil.pressure = equipmentState.lubeOilPump.pressure || 0;
            lubeOil.flowRate = equipmentState.lubeOilPump.flow || 0;
          } else {
            lubeOil.pressure = equipmentState.lubeOilPump.pressure || 0;
            lubeOil.flowRate = 0;
          }

          // Cooling - use actual pump flow and maintain ambient temperature when off
          if (equipmentState.htCoolingPump.status === 'running') {
            cooling.flowRate = equipmentState.htCoolingPump.flow || 0;
            // HT outlet temp rises when running (75-85°C normal)
            cooling.htOutletTemp = 76 + (equipmentState.mainEngine.load || 0) * 0.12;
            cooling.htInletTemp = 65;
          } else {
            cooling.flowRate = 0;
            // When stopped, water stays at ambient/sea water temperature (not zero!)
            cooling.htOutletTemp = 28; // Ambient sea water temperature
            cooling.htInletTemp = 25;  // Sea water inlet temperature
          }

          if (equipmentState.ltCoolingPump.status === 'running') {
            cooling.ltOutletTemp = 36 + (equipmentState.mainEngine.load || 0) * 0.08;
          } else {
            // LT also stays at ambient when stopped
            cooling.ltOutletTemp = 26; // Ambient temperature
          }

          // Main engine - use actual RPM and load from equipment state
          if (equipmentState.mainEngine.status === 'running') {
            mainEngine.rpm = equipmentState.mainEngine.speed || 0;
            mainEngine.load = equipmentState.mainEngine.load || 0;
            // Recalculate power based on actual RPM
            mainEngine.power = (equipmentState.mainEngine.speed || 0) * 100;
            mainEngine.fuelConsumption = (equipmentState.mainEngine.load || 0) * 15;
          } else {
            mainEngine.rpm = 0;
            mainEngine.load = 0;
            mainEngine.power = 0;
            mainEngine.fuelConsumption = 0;
          }

          // Generators - use actual equipment state
          auxiliary.generators = equipmentState.generators.map((gen, index) => ({
            id: index + 1,
            running: gen.status === 'running',
            load: gen.load || 0,
            power: Math.round((gen.load || 0) * 7.5), // 750kW max per generator
            voltage: gen.status === 'running' ? 440 : 0,
            frequency: gen.status === 'running' ? 60 : 0,
            runningHours: gen.runningHours,
          }));

          const vesselData: VesselData = {
            mainEngine,
            auxiliary,
            cooling,
            lubeOil,
            environmental,
            alarms: [],
          };

          // Check for alarms
          const alarms = alertEngine.checkAlarms(vesselData);
          vesselData.alarms = alarms;

          // Send data as SSE
          const data = `data: ${JSON.stringify(vesselData)}\n\n`;
          controller.enqueue(encoder.encode(data));
        } catch (error) {
          console.error('Error generating data:', error);
        }
      };

      // Send data every second
      const interval = setInterval(sendData, 1000);

      // Send initial data immediately
      sendData();

      // Cleanup on close
      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (body.mode) {
    currentMode = body.mode;
    engineSim.setMode(body.mode);
    auxSim.setMode(body.mode);
  }

  if (body.override) {
    currentOverrides = { ...currentOverrides, ...body.override };
    engineSim.setOverride(currentOverrides);
    auxSim.setOverride(currentOverrides);
  }

  if (body.clearOverrides) {
    currentOverrides = {};
    engineSim.clearOverrides();
    auxSim.clearOverrides();
  }

  return Response.json({ success: true, mode: currentMode, overrides: currentOverrides });
}
