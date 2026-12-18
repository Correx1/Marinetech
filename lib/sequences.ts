import { OperationalSequence, SystemState } from '@/types/equipment';
import { VesselData } from '@/types/vessel';

export const MAIN_ENGINE_STARTUP_SEQUENCE: OperationalSequence = {
  id: 'main-engine-startup',
  name: 'Main Engine Startup Procedure',
  description: 'Step-by-step guided procedure for safely starting the main engine',
  steps: [
    {
      id: 1,
      title: 'Pre-Start Checks',
      description: 'Verify all systems are ready for engine start',
      action: 'Check engine room is manned and all personnel are clear',
      completed: false,
      required: true,
      educationalNote: 'Always ensure the engine room is properly manned before starting the main engine. This is a critical safety requirement.',
      consequences: 'Starting without proper manning can lead to delayed response in case of emergencies.',
    },
    {
      id: 2,
      title: 'Start Lube Oil Pump',
      description: 'Start the main lube oil pump and verify pressure builds up',
      action: 'Start lube oil pump and wait for pressure to reach minimum 2.5 bar',
      completed: false,
      required: true,
      educationalNote: 'Lubrication is CRITICAL before starting the engine. The lube oil creates a protective film between moving parts, preventing metal-to-metal contact.',
      consequences: 'Starting without lube oil pressure will cause immediate bearing seizure, resulting in catastrophic engine damage costing millions of dollars and potentially leaving the vessel dead in the water.',
    },
    {
      id: 3,
      title: 'Start Cooling Water Pumps',
      description: 'Start HT and LT cooling water pumps',
      action: 'Start both HT and LT cooling water pumps and verify flow',
      completed: false,
      required: true,
      educationalNote: 'Cooling water removes heat from the engine. The HT (High Temperature) circuit cools the engine block, while the LT (Low Temperature) circuit cools the charge air.',
      consequences: 'Running without cooling will cause rapid temperature rise, leading to thermal stress, warped components, and automatic shutdown. Repeated thermal cycling reduces engine life.',
    },
    {
      id: 4,
      title: 'Check Starting Air Pressure',
      description: 'Verify starting air pressure is sufficient',
      action: 'Confirm starting air pressure is above 25 bar',
      completed: false,
      required: true,
      educationalNote: 'Large marine diesel engines use compressed air to turn the engine for starting. Insufficient pressure means the engine won\'t turn over.',
      consequences: 'Low starting air pressure will result in failed start attempts. If pressure drops too low, you may need to wait for the compressor to rebuild pressure, delaying operations.',
    },
    {
      id: 5,
      title: 'Disengage Turning Gear',
      description: 'Ensure turning gear is disengaged',
      action: 'Verify turning gear is disengaged and indicator shows "disengaged"',
      completed: false,
      required: true,
      educationalNote: 'The turning gear slowly rotates the engine for maintenance or to prevent bearing damage during long stops. It MUST be disengaged before starting.',
      consequences: 'Attempting to start with turning gear engaged will damage the turning gear mechanism and may prevent engine start. This is a critical safety interlock.',
    },
    {
      id: 6,
      title: 'Start Fuel Oil Pump',
      description: 'Start fuel oil pump and prime the system',
      action: 'Start fuel oil pump and verify fuel pressure builds up',
      completed: false,
      required: true,
      educationalNote: 'The fuel oil pump supplies pressurized fuel to the injection system. Proper fuel pressure ensures complete combustion and smooth running.',
      consequences: 'Insufficient fuel pressure will cause misfiring, rough running, or failed start. Air in the fuel system can cause the engine to stop unexpectedly.',
    },
    {
      id: 7,
      title: 'Start Main Engine',
      description: 'Initiate main engine start sequence',
      action: 'Press START button and monitor engine cranking',
      completed: false,
      required: true,
      educationalNote: 'The engine control system will automatically manage the starting sequence, including air valve timing and fuel injection. Monitor all parameters during start.',
      consequences: 'If the engine doesn\'t start within 30 seconds, stop the attempt and investigate. Prolonged cranking can overheat the starting air system.',
    },
    {
      id: 8,
      title: 'Warm-Up Period',
      description: 'Allow engine to warm up at low load',
      action: 'Run engine at idle (40-50 RPM) for 5 minutes minimum',
      completed: false,
      required: true,
      educationalNote: 'Warming up allows thermal expansion to occur gradually and oil to reach all bearings. Cold metal is brittle and thermal shock can cause cracks.',
      consequences: 'Applying load to a cold engine causes thermal stress, uneven expansion, and accelerated wear. This significantly reduces engine life and increases maintenance costs.',
    },
    {
      id: 9,
      title: 'Final Checks',
      description: 'Verify all parameters are normal',
      action: 'Check all temperatures, pressures, and flows are within normal range',
      completed: false,
      required: true,
      educationalNote: 'Before taking load, confirm all systems are operating normally. Look for any unusual noises, vibrations, or parameter deviations.',
      consequences: 'Taking load with abnormal parameters can lead to equipment damage or failure. Always investigate and correct anomalies before proceeding.',
    },
    {
      id: 10,
      title: 'Ready for Service',
      description: 'Engine is ready to accept load',
      action: 'Engine is now ready for normal operation',
      completed: false,
      required: false,
      educationalNote: 'The engine can now be loaded gradually. Avoid sudden load changes and monitor parameters continuously during operation.',
      consequences: 'Proper operation and monitoring ensures safe, efficient, and reliable engine performance throughout the voyage.',
    },
  ],
  currentStep: 0,
  completed: false,
  active: false,
};

export const MAIN_ENGINE_SHUTDOWN_SEQUENCE: OperationalSequence = {
  id: 'main-engine-shutdown',
  name: 'Main Engine Shutdown Procedure',
  description: 'Step-by-step guided procedure for safely shutting down the main engine',
  steps: [
    {
      id: 1,
      title: 'Reduce Load',
      description: 'Gradually reduce engine load to minimum',
      action: 'Reduce RPM to idle speed (40-50 RPM)',
      completed: false,
      required: true,
      educationalNote: 'Gradual load reduction allows the engine to cool down evenly, preventing thermal shock.',
      consequences: 'Sudden load reduction can cause thermal stress and uneven cooling.',
    },
    {
      id: 2,
      title: 'Cool Down Period',
      description: 'Run at idle for cool down',
      action: 'Run at idle for 5 minutes minimum to allow gradual cooling',
      completed: false,
      required: true,
      educationalNote: 'The cool-down period allows hot components to gradually return to lower temperatures while maintaining lubrication and cooling.',
      consequences: 'Immediate shutdown after high load can cause hot spots, thermal stress, and potential damage to turbocharger bearings.',
    },
    {
      id: 3,
      title: 'Stop Main Engine',
      description: 'Shut down the main engine',
      action: 'Press STOP button to shut down engine',
      completed: false,
      required: true,
      educationalNote: 'The engine control system will cut fuel supply and the engine will coast to a stop.',
      consequences: 'Normal consequence of shutdown procedure.',
    },
    {
      id: 4,
      title: 'Continue Cooling',
      description: 'Keep cooling pumps running',
      action: 'Allow cooling water pumps to run for 10 minutes after engine stop',
      completed: false,
      required: true,
      educationalNote: 'Continued cooling prevents heat soak-back and ensures even cooling of all components.',
      consequences: 'Stopping cooling immediately can cause localized overheating and thermal stress.',
    },
    {
      id: 5,
      title: 'Continue Lubrication',
      description: 'Keep lube oil pump running',
      action: 'Allow lube oil pump to run for 5 minutes after engine stop',
      completed: false,
      required: true,
      educationalNote: 'Continued lubrication ensures all bearings remain protected during cool-down.',
      consequences: 'Stopping lubrication too early can leave bearings unprotected during thermal contraction.',
    },
    {
      id: 6,
      title: 'Stop Auxiliary Systems',
      description: 'Shut down fuel and auxiliary pumps',
      action: 'Stop fuel oil pump and other auxiliary systems',
      completed: false,
      required: false,
      educationalNote: 'Auxiliary systems can now be safely stopped as the engine is no longer running.',
      consequences: 'Normal shutdown procedure.',
    },
    {
      id: 7,
      title: 'Engage Turning Gear (if required)',
      description: 'Engage turning gear for long stops',
      action: 'If engine will be stopped for extended period, engage turning gear',
      completed: false,
      required: false,
      educationalNote: 'Turning gear slowly rotates the engine to prevent bearing damage from static loads during long stops.',
      consequences: 'Not using turning gear during long stops can cause bearing indentation and damage.',
    },
    {
      id: 8,
      title: 'Final Checks',
      description: 'Verify all systems secured',
      action: 'Check all systems are properly secured and log the shutdown',
      completed: false,
      required: true,
      educationalNote: 'Proper logging and verification ensures the engine room is left in a safe condition.',
      consequences: 'Incomplete shutdown procedures can lead to safety hazards or equipment damage.',
    },
  ],
  currentStep: 0,
  completed: false,
  active: false,
};

export const EMERGENCY_BLACKOUT_RECOVERY: OperationalSequence = {
  id: 'emergency-blackout-recovery',
  name: 'Emergency Blackout Recovery',
  description: 'Emergency procedure for recovering from total power loss',
  steps: [
    {
      id: 1,
      title: 'Emergency Generator Auto-Start',
      description: 'Verify emergency generator has started',
      action: 'Confirm emergency generator running and supplying emergency switchboard',
      completed: false,
      required: true,
      educationalNote: 'The emergency generator should start automatically within 45 seconds of blackout. It provides power to essential services.',
      consequences: 'If emergency generator fails, the vessel is in total darkness with no power for critical systems.',
    },
    {
      id: 2,
      title: 'Assess Situation',
      description: 'Determine cause of blackout',
      action: 'Check for tripped breakers, generator faults, or load issues',
      completed: false,
      required: true,
      educationalNote: 'Understanding the cause prevents recurrence. Common causes: overload, generator fault, short circuit, or loss of prime mover.',
      consequences: 'Restarting without identifying the cause may result in immediate re-blackout.',
    },
    {
      id: 3,
      title: 'Start First Generator',
      description: 'Start a main generator',
      action: 'Start Generator 1 and verify it reaches rated speed and voltage',
      completed: false,
      required: true,
      educationalNote: 'Start generators one at a time to avoid overloading the starting air system.',
      consequences: 'Multiple simultaneous starts can deplete starting air pressure.',
    },
    {
      id: 4,
      title: 'Connect to Switchboard',
      description: 'Connect generator to main switchboard',
      action: 'Close generator breaker to energize main switchboard',
      completed: false,
      required: true,
      educationalNote: 'This restores power to the main distribution system.',
      consequences: 'Normal recovery procedure.',
    },
    {
      id: 5,
      title: 'Start Essential Services',
      description: 'Restart critical pumps and systems',
      action: 'Start cooling pumps, lube oil pumps, and other essential services',
      completed: false,
      required: true,
      educationalNote: 'Prioritize systems needed for safe operation and main engine restart.',
      consequences: 'Delaying essential services can prevent main engine restart.',
    },
    {
      id: 6,
      title: 'Start Second Generator',
      description: 'Start additional generator for redundancy',
      action: 'Start Generator 2 and synchronize with Generator 1',
      completed: false,
      required: true,
      educationalNote: 'Running multiple generators provides redundancy and load sharing capability.',
      consequences: 'Single generator operation leaves no backup if that generator fails.',
    },
    {
      id: 7,
      title: 'Restore Main Engine',
      description: 'Restart main engine if stopped',
      action: 'Follow main engine startup procedure to restore propulsion',
      completed: false,
      required: true,
      educationalNote: 'Restoring propulsion is critical for vessel safety and maneuverability.',
      consequences: 'Vessel remains dead in water until propulsion restored.',
    },
    {
      id: 8,
      title: 'Log Incident',
      description: 'Document the blackout and recovery',
      action: 'Record time, cause, duration, and actions taken in engine log',
      completed: false,
      required: true,
      educationalNote: 'Proper documentation is required for safety management and investigation.',
      consequences: 'Incomplete records can lead to regulatory issues and prevent learning from incidents.',
    },
  ],
  currentStep: 0,
  completed: false,
  active: false,
};

export const ALL_SEQUENCES = [
  MAIN_ENGINE_STARTUP_SEQUENCE,
  MAIN_ENGINE_SHUTDOWN_SEQUENCE,
  EMERGENCY_BLACKOUT_RECOVERY,
];

/**
 * Evaluates live plant telemetry for a training step.
 * Returns true/false for telemetry-verifiable steps, or null for manual check/log steps.
 */
export function verifyStepCondition(
  sequenceId: string,
  stepId: number,
  systemState: SystemState,
  vesselData: VesselData
): boolean | null {
  const hasGen = systemState.generators.some(g => g.status === 'running');
  const lubePressure = vesselData.lubeOil.pressure;
  const htRunning = systemState.htCoolingPump.status === 'running';
  const ltRunning = systemState.ltCoolingPump.status === 'running';
  const airPressure = systemState.startingAirCompressor.pressure || 0;
  const turningDisengaged = systemState.turningGear.status !== 'running';
  const fuelRunning = systemState.fuelOilPump.status === 'running';
  const fuelPressure = systemState.fuelOilPump.pressure || 0;
  const meRunning = systemState.mainEngine.status === 'running';
  const rpm = vesselData.mainEngine.rpm;

  if (sequenceId === 'main-engine-startup') {
    switch (stepId) {
      case 1:
        return hasGen; // Verify generator online for power
      case 2:
        return (
          (systemState.lubeOilPump.status === 'running' ||
            systemState.lubeOilStandbyPump.status === 'running') &&
          lubePressure >= 2.5
        );
      case 3:
        return htRunning && ltRunning;
      case 4:
        return airPressure >= 25;
      case 5:
        return turningDisengaged;
      case 6:
        return fuelRunning && fuelPressure >= 4.0;
      case 7:
        return meRunning;
      case 8:
        return meRunning && rpm >= 40;
      case 9:
        return (
          meRunning &&
          lubePressure >= 2.5 &&
          vesselData.cooling.htOutletTemp <= 88 &&
          vesselData.alarms.filter(a => a.severity === 'critical').length === 0
        );
      case 10:
        return meRunning && rpm >= 60;
      default:
        return null;
    }
  }

  if (sequenceId === 'main-engine-shutdown') {
    switch (stepId) {
      case 1:
        return !meRunning || rpm <= 55;
      case 2:
        return !meRunning || rpm <= 55;
      case 3:
        return systemState.mainEngine.status === 'stopped';
      case 4:
        return systemState.mainEngine.status === 'stopped' && htRunning && ltRunning;
      case 5:
        return (
          systemState.mainEngine.status === 'stopped' &&
          (systemState.lubeOilPump.status === 'running' ||
            systemState.lubeOilStandbyPump.status === 'running')
        );
      case 6:
        return (
          systemState.mainEngine.status === 'stopped' &&
          !fuelRunning &&
          !htRunning &&
          !ltRunning &&
          systemState.lubeOilPump.status !== 'running'
        );
      case 7:
        return systemState.mainEngine.status === 'stopped';
      case 8:
        return null;
      default:
        return null;
    }
  }

  if (sequenceId === 'emergency-blackout-recovery') {
    switch (stepId) {
      case 1:
        return null;
      case 2:
        return null;
      case 3:
        return systemState.generators[0]?.status === 'running';
      case 4:
        return hasGen;
      case 5:
        return (
          hasGen &&
          htRunning &&
          ltRunning &&
          (systemState.lubeOilPump.status === 'running' ||
            systemState.lubeOilStandbyPump.status === 'running')
        );
      case 6:
        return systemState.generators.filter(g => g.status === 'running').length >= 2;
      case 7:
        return meRunning;
      case 8:
        return null;
      default:
        return null;
    }
  }

  return null;
}
