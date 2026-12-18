import { Interlock } from '@/types/equipment';
import {
  QuickGuideChecklistItem,
  QuickGuideOutput,
  ScenarioId,
  SimulationState,
} from '@/types/simulation';
import { getEffectiveLubeOilPressure, hasElectricalPower } from '@/lib/simulation/interlocks';

const SCENARIO_LABELS: Record<ScenarioId, string> = {
  'cold-ship': 'COLD SHIP',
  'port-standby': 'PORT STANDBY',
  'sea-passage': 'SEA PASSAGE',
  'emergency-blackout': 'BLACKOUT RECOVERY',
};

function buildSteps(
  raw: { id: string; label: string; done: boolean }[],
  forcedCurrentIdx?: number
): { steps: QuickGuideChecklistItem[]; currentIdx: number } {
  const firstPending = raw.findIndex(s => !s.done);
  const currentIdx =
    forcedCurrentIdx !== undefined
      ? forcedCurrentIdx
      : firstPending === -1
        ? raw.length - 1
        : firstPending;

  const steps: QuickGuideChecklistItem[] = raw.map((s, idx) => ({
    id: s.id,
    label: s.label,
    done: s.done,
    current: idx === currentIdx && !raw.every(x => x.done),
  }));

  return { steps, currentIdx };
}

export function computeQuickGuide(
  state: SimulationState,
  interlocks: Interlock[]
): QuickGuideOutput {
  const { systemState, vesselData, currentScenario, protectionStatus, protectionReason } = state;
  const scenarioLabel = SCENARIO_LABELS[currentScenario] ?? 'SIMULATOR';

  const hasPower = hasElectricalPower(systemState);
  const runningGens = systemState.generators.filter(g => g.status === 'running');
  const faultedGens = systemState.generators.filter(g => g.status === 'fault');
  const lubePressure = getEffectiveLubeOilPressure(systemState);
  const lubeRunning =
    systemState.lubeOilPump.status === 'running' ||
    systemState.lubeOilStandbyPump.status === 'running';
  const htRunning = systemState.htCoolingPump.status === 'running';
  const ltRunning = systemState.ltCoolingPump.status === 'running';
  const fuelRunning = systemState.fuelOilPump.status === 'running';
  const fuelPressure = systemState.fuelOilPump.pressure || 0;
  const airPressure = systemState.startingAirCompressor.pressure || 0;
  const turningDisengaged = systemState.turningGear.status !== 'running';
  const meRunning = systemState.mainEngine.status === 'running';
  const meStarting = systemState.mainEngine.status === 'starting';
  const allInterlocksClear = interlocks.every(i => !i.active);
  const anyOverloadedGen = vesselData.auxiliary.generators.find(g => g.running && g.load > 90);

  // Build baseline scenario checklist so reactive safety alerts still show scenario progress
  const scenarioChecklist = buildScenarioChecklist(state, interlocks);

  // --------------------------------------------------------------------------
  // Priority 1: Reactive Safety & Fault Coaching
  // --------------------------------------------------------------------------
  if (
    systemState.lubeOilPump.status === 'fault' &&
    systemState.lubeOilStandbyPump.status !== 'running' &&
    !systemState.lubeOilStandbyPump.autoMode &&
    (meRunning || meStarting)
  ) {
    return {
      scenarioId: currentScenario,
      scenarioLabel,
      badge: 'URGENT PROTECTION',
      title: 'Main Lube Oil Pump Tripped — Standby is in MANUAL',
      action:
        'Immediately click START on Lube Oil Standby Pump (or toggle it to AUTO) in Control Room!',
      why: 'With no lubricating oil film, bearings overheat rapidly. If header pressure stays below 1.8 bar for 4 seconds, engine protection will auto-trip the Main Engine.',
      status: 'critical',
      progressText: `${lubePressure.toFixed(2)} bar`,
      targetRoute: '/control',
      targetRouteLabel: 'Open Control Room',
      steps: scenarioChecklist.steps,
    };
  }

  if (protectionStatus === 'shutdown') {
    return {
      scenarioId: currentScenario,
      scenarioLabel,
      badge: 'AUTO-TRIP RECOVERY',
      title: `Main Engine Protection Trip: ${protectionReason || 'Safety Trip'}`,
      action:
        'Clear active faults (Dashboard Controls or RESET FAULT on tripped pumps), restore support systems until all 5 interlocks turn green, then restart Main Engine.',
      why: 'Automatic engine shutdown prevents catastrophic bearing seizure, piston scuffing, or thermal cracking when critical lubrication, cooling, or fuel limits fail.',
      status: 'critical',
      targetRoute: '/control',
      targetRouteLabel: 'Open Control Room',
      steps: scenarioChecklist.steps,
    };
  }

  if (protectionStatus === 'slowdown') {
    return {
      scenarioId: currentScenario,
      scenarioLabel,
      badge: 'AUTO-SLOWDOWN (45 RPM)',
      title: `Engine Speed Capped: ${protectionReason || 'High Temperature'}`,
      action:
        'Check HT Cooling Pump is running and clear any Cylinder Injector or HT Cooler Fouling fault in Dashboard Controls. Speed unlocks once HT < 85°C and Cylinders < 465°C.',
      why: 'Reducing fuel/RPM during thermal overload lowers combustion heat release while keeping cooling circulation active to prevent cylinder liner distortion.',
      status: 'warning',
      progressText: `HT ${vesselData.cooling.htOutletTemp.toFixed(1)}°C`,
      targetRoute: '/dashboard',
      targetRouteLabel: 'Inspect Dashboard',
      steps: scenarioChecklist.steps,
    };
  }

  if (anyOverloadedGen) {
    return {
      scenarioId: currentScenario,
      scenarioLabel,
      badge: 'BUS OVERLOAD',
      title: `Generator ${anyOverloadedGen.id} Overloaded (${anyOverloadedGen.load.toFixed(0)}%)`,
      action: 'Start a second Diesel Generator in Auxiliary Switchboard for parallel load sharing.',
      why: 'Each generator is rated at 750 kW. Above 90% load, frequency droops and an additional pump start can trip the breaker and cause a blackout.',
      status: 'warning',
      progressText: `${anyOverloadedGen.load.toFixed(0)}% / 90%`,
      targetRoute: '/auxiliary',
      targetRouteLabel: 'Open Switchboard',
      steps: scenarioChecklist.steps,
    };
  }

  if (
    systemState.lubeOilPump.status === 'fault' &&
    systemState.lubeOilStandbyPump.status === 'running'
  ) {
    return {
      scenarioId: currentScenario,
      scenarioLabel,
      badge: 'STANDBY ACTIVE',
      title: 'Standby Lube Oil Pump Auto-Started & Protected the Engine',
      action:
        'Click RESET FAULT on Main Lube Oil Pump in Control Room (or clear the fault in Dashboard) to restore pump redundancy.',
      why: 'Because the standby pump was in AUTO mode, it cut in automatically when the main pump tripped. Restoring the main pump ensures backup protection remains available.',
      status: 'warning',
      progressText: `LO ${lubePressure.toFixed(2)} bar`,
      targetRoute: '/control',
      targetRouteLabel: 'Open Control Room',
      steps: scenarioChecklist.steps,
    };
  }

  // --------------------------------------------------------------------------
  // Priority 2: Scenario-Specific Step-by-Step Guided Flows
  // --------------------------------------------------------------------------
  if (currentScenario === 'cold-ship') {
    const step1 = hasPower;
    const step2 = step1 && lubeRunning && lubePressure >= 2.5;
    const step3 = step2 && htRunning && ltRunning;
    const step4 = step3 && fuelRunning && fuelPressure >= 4.0 && airPressure >= 25 && turningDisengaged;
    const step5 = step4 && meRunning;
    const step6 = step5 && vesselData.mainEngine.rpm >= 60;

    if (!step1) {
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 1 OF 6',
        title: 'Energize the 440V Main Switchboard',
        action:
          systemState.generators.some(g => g.status === 'starting')
            ? 'Generator 1 is cranking (~2s)... wait for BUS ENERGIZED status.'
            : 'Start Generator 1 in Auxiliary Switchboard or Control Room.',
        why: 'All engine room pumps and compressors are electrically driven (440V AC) and cannot start on a dead switchboard.',
        status: systemState.generators.some(g => g.status === 'starting') ? 'waiting' : 'guide',
        targetRoute: '/auxiliary',
        targetRouteLabel: 'Open Switchboard',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step2) {
      const pumpActive =
        systemState.lubeOilPump.status === 'running' ||
        systemState.lubeOilPump.status === 'starting' ||
        systemState.lubeOilStandbyPump.status === 'running';
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 2 OF 6',
        title: 'Establish Main Lube Oil Pressure',
        action: pumpActive
          ? 'Wait for Lube Oil pressure to build to 2.50 bar (tip: use 2x/5x speed in the top bar if studying).'
          : 'Click START on Lube Oil Pump (in Equipment Controls or directly on the Mimic).',
        why: 'Pressurized lube oil forms a hydrodynamic film between crankshaft & crosshead bearings before cranking, preventing catastrophic metal-to-metal contact.',
        status: pumpActive ? 'waiting' : 'guide',
        progressText: `${lubePressure.toFixed(2)} / 2.50 bar`,
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step3) {
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 3 OF 6',
        title: 'Start HT & LT Cooling Water Pumps',
        action:
          'Start both HT Cooling Water Pump and LT Cooling Water Pump in the Control Room.',
        why: 'HT water circulates through cylinder jackets to prevent thermal distortion; LT water cools charge air and lube oil.',
        status: 'guide',
        progressText: `${Number(htRunning) + Number(ltRunning)} / 2 pumps`,
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step4) {
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 4 OF 6',
        title: 'Prime Fuel Oil & Verify Start Readiness',
        action: !turningDisengaged
          ? 'Disengage the Turning Gear so the flywheel is free to rotate.'
          : airPressure < 25
            ? 'Start the Starting Air Compressor to recharge air receiver >= 25 bar.'
            : fuelRunning
              ? 'Wait for Fuel Oil pressure to build above 4.0 bar.'
              : 'Click START on Fuel Oil Pump and confirm Starting Air >= 25 bar.',
        why: 'Pressurized fuel ensures clean atomization during ignition, while >= 25 bar compressed air turns the crankshaft past top dead center.',
        status: fuelRunning && airPressure >= 25 && turningDisengaged ? 'waiting' : 'guide',
        progressText: `Fuel ${fuelPressure.toFixed(1)} / 4.0 bar`,
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step5) {
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 5 OF 6',
        title: 'All 5 Interlocks Clear — Start Main Engine',
        action: meStarting
          ? 'Main Engine is cranking on starting air (~2s)...'
          : 'Click START on Main Engine to initiate cranking and fuel injection!',
        why: 'With lubrication, cooling, fuel, air, and turning gear interlocks satisfied, the engine can safely fire and accelerate.',
        status: meStarting ? 'waiting' : 'guide',
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step6) {
      return {
        scenarioId: 'cold-ship',
        scenarioLabel,
        badge: 'STEP 6 OF 6',
        title: 'Monitor Engine Warm-Up & RPM Ramp',
        action:
          'Monitor RPM ramping toward your Telegraph setpoint and watch gauges & 3-minute trends on the Dashboard.',
        why: 'Gradual acceleration lets cylinder liners, pistons, and turbocharger expand evenly without thermal shock.',
        status: 'waiting',
        progressText: `${vesselData.mainEngine.rpm.toFixed(1)} / 60 RPM`,
        targetRoute: '/dashboard',
        targetRouteLabel: 'View Dashboard',
        steps: scenarioChecklist.steps,
      };
    }

    return {
      scenarioId: 'cold-ship',
      scenarioLabel,
      badge: 'STARTUP COMPLETE',
      title: 'Vessel Underway — Cold Ship Startup Completed',
      action:
        'Great job! Try adjusting Engine Order Telegraph orders or injecting a machinery fault on Dashboard to test automatic safety responses.',
      why: 'Full propulsion is online with healthy lubrication, cooling, and 440V electrical generation.',
      status: 'complete',
      targetRoute: '/dashboard',
      targetRouteLabel: 'View Dashboard',
      steps: scenarioChecklist.steps,
    };
  }

  if (currentScenario === 'port-standby') {
    const step1 = allInterlocksClear;
    const step2 = step1 && meRunning;
    const step3 = step2 && runningGens.length >= 2;
    const step4 = step3 && vesselData.mainEngine.rpm >= 35;

    if (!step1) {
      return {
        scenarioId: 'port-standby',
        scenarioLabel,
        badge: 'STEP 1 OF 4',
        title: 'Restore Missing Pre-Start Interlocks',
        action: 'Check the Pre-Start Interlocks strip in Control Room and clear any red condition.',
        why: 'All 5 interlocks must be green before the Main Engine start valve can open.',
        status: 'guide',
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step2) {
      return {
        scenarioId: 'port-standby',
        scenarioLabel,
        badge: 'STEP 2 OF 4',
        title: 'Start Main Engine from Port Standby',
        action: meStarting
          ? 'Main Engine cranking (~2s)...'
          : 'All support pumps are ready! Click START on Main Engine in Control Room.',
        why: 'Port Standby pre-warms cooling and lubrication so the bridge can request propulsion on short notice.',
        status: meStarting ? 'waiting' : 'guide',
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step3) {
      return {
        scenarioId: 'port-standby',
        scenarioLabel,
        badge: 'STEP 3 OF 4',
        title: 'Add Second Generator for Maneuvering Redundancy',
        action: 'Start Generator 2 on the Auxiliary Switchboard to share electrical load.',
        why: 'Harbor maneuvering requires redundant generators so losing one unit will not black out bow thrusters or essential engine pumps.',
        status: 'guide',
        progressText: `${runningGens.length} / 2 gens`,
        targetRoute: '/auxiliary',
        targetRouteLabel: 'Open Switchboard',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step4) {
      return {
        scenarioId: 'port-standby',
        scenarioLabel,
        badge: 'STEP 4 OF 4',
        title: 'Command Ahead Order on Telegraph',
        action: 'Select DEAD SLOW, SLOW, HALF, or FULL on the Engine Order Telegraph.',
        why: 'The Engine Order Telegraph bridges bridge-order speed requests to the governor fuel rack.',
        status: 'waiting',
        progressText: `${vesselData.mainEngine.rpm.toFixed(1)} / 35 RPM`,
        targetRoute: '/control',
        targetRouteLabel: 'Open Telegraph',
        steps: scenarioChecklist.steps,
      };
    }

    return {
      scenarioId: 'port-standby',
      scenarioLabel,
      badge: 'DEPARTURE READY',
      title: 'Vessel Departing — Propulsion & Redundant Bus Online',
      action: 'Monitor thermal trends on Dashboard or switch to Maneuvering mode to practice harbor speed swings.',
      why: 'Redundant generation and stabilized lube/cooling pressures keep the vessel safe during restricted-water maneuvers.',
      status: 'complete',
      targetRoute: '/dashboard',
      targetRouteLabel: 'View Dashboard',
      steps: scenarioChecklist.steps,
    };
  }

  if (currentScenario === 'emergency-blackout') {
    const noFaultedGens = faultedGens.length === 0;
    const step1 = noFaultedGens;
    const step2 = step1 && hasPower;
    const step3 = step2 && lubeRunning && lubePressure >= 2.5 && htRunning && ltRunning;
    const step4 = step3 && fuelRunning && fuelPressure >= 4.0 && runningGens.length >= 2;
    const step5 = step4 && meRunning;
    const step6 = step5 && vesselData.alarms.filter(a => !a.acknowledged).length === 0;

    if (!step1) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 1 OF 6',
        title: 'Reset Faulted Generators',
        action: 'Click RESET FAULT on tripped generator(s) in Auxiliary Switchboard (or clear the Blackout fault).',
        why: 'Air circuit breakers lock out after a trip until the fault relay is manually reset.',
        status: 'critical',
        targetRoute: '/auxiliary',
        targetRouteLabel: 'Open Switchboard',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step2) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 2 OF 6',
        title: 'Re-Energize the 440V Switchboard',
        action: 'Click START on Generator 1 to restore electrical bus power.',
        why: 'Restoring the main bus is priority #1 during blackout so cooling, lubrication, and steering auxiliaries can restart.',
        status: 'critical',
        targetRoute: '/auxiliary',
        targetRouteLabel: 'Open Switchboard',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step3) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 3 OF 6',
        title: 'Restart Essential Lube Oil & Cooling Pumps',
        action: 'Start Lube Oil Pump (wait >= 2.5 bar), HT Cooling Pump, and LT Cooling Pump.',
        why: 'Residual engine heat ("heat soak-back") must be removed immediately and bearings lubricated before restarting propulsion.',
        status: 'guide',
        progressText: `LO ${lubePressure.toFixed(2)} / 2.50 bar`,
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step4) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 4 OF 6',
        title: 'Prime Fuel Oil & Parallel Second Generator',
        action: !fuelRunning || fuelPressure < 4.0
          ? 'Start Fuel Oil Pump and wait for >= 4.0 bar.'
          : 'Start Generator 2 in Auxiliary Switchboard for N+1 redundancy.',
        why: 'Never go back to sea on a single generator after a blackout—parallel a second unit to prevent a repeat trip.',
        status: 'guide',
        progressText: `${runningGens.length}/2 gens • Fuel ${fuelPressure.toFixed(1)} bar`,
        targetRoute: runningGens.length < 2 ? '/auxiliary' : '/control',
        targetRouteLabel: runningGens.length < 2 ? 'Open Switchboard' : 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step5) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 5 OF 6',
        title: 'Restore Main Engine Propulsion',
        action: 'All interlocks are clear — click START on Main Engine in Control Room.',
        why: 'Restoring propulsion regains vessel steerageway and collision-avoidance capability.',
        status: 'guide',
        targetRoute: '/control',
        targetRouteLabel: 'Open Control Room',
        steps: scenarioChecklist.steps,
      };
    }

    if (!step6) {
      return {
        scenarioId: 'emergency-blackout',
        scenarioLabel,
        badge: 'STEP 6 OF 6',
        title: 'Acknowledge & Audit Post-Blackout Alarms',
        action: 'Open Alarm Management and acknowledge remaining alarms to log recovery.',
        why: 'Acknowledging and reviewing the alarm sequence confirms the root cause is resolved and logs the incident.',
        status: 'waiting',
        targetRoute: '/alarms',
        targetRouteLabel: 'Open Alarms',
        steps: scenarioChecklist.steps,
      };
    }

    return {
      scenarioId: 'emergency-blackout',
      scenarioLabel,
      badge: 'RECOVERY COMPLETE',
      title: 'Blackout Recovery Completed — Plant Stabilized',
      action: 'Bus power, redundant generators, essential pumps, and propulsion are all restored.',
      why: 'Proper sequential restoration prevents secondary overloads and protects main engine bearings.',
      status: 'complete',
      targetRoute: '/dashboard',
      targetRouteLabel: 'View Dashboard',
      steps: scenarioChecklist.steps,
    };
  }

  // --------------------------------------------------------------------------
  // Sea Passage Watchkeeping Guide
  // --------------------------------------------------------------------------
  const anyCritical = vesselData.alarms.some(a => a.severity === 'critical');
  const seaHealthy = meRunning && !anyCritical;

  return {
    scenarioId: 'sea-passage',
    scenarioLabel,
    badge: seaHealthy ? 'WATCHKEEPING' : 'CHECK PLANT',
    title: seaHealthy
      ? 'Normal Sea Passage — Monitor Trends & Practice Fault Drills'
      : 'Abnormal Condition Detected — Review Active Alarms or Interlocks',
    action: seaHealthy
      ? 'Watch live 3-minute trends on Dashboard, test Efficiency/Maneuvering modes, or inject a fault (e.g. Lube Oil Trip) to practice emergency response.'
      : 'Check Alarms or Control Room Pre-Start Interlocks to restore normal sea passage.',
    why: 'Continuous watchkeeping catches rising exhaust temperatures, cooler fouling, or oil pressure drops before an auto-shutdown occurs.',
    status: seaHealthy ? 'complete' : 'warning',
    progressText: `${vesselData.mainEngine.rpm.toFixed(1)} RPM • ${vesselData.mainEngine.load.toFixed(0)}% MCR`,
    targetRoute: seaHealthy ? '/dashboard' : '/alarms',
    targetRouteLabel: seaHealthy ? 'Open Dashboard' : 'Check Alarms',
    steps: scenarioChecklist.steps,
  };
}

function buildScenarioChecklist(
  state: SimulationState,
  interlocks: Interlock[]
): { steps: QuickGuideChecklistItem[] } {
  const { systemState, vesselData, currentScenario } = state;
  const hasPower = hasElectricalPower(systemState);
  const runningGens = systemState.generators.filter(g => g.status === 'running');
  const faultedGens = systemState.generators.filter(g => g.status === 'fault');
  const lubePressure = getEffectiveLubeOilPressure(systemState);
  const lubeRunning =
    systemState.lubeOilPump.status === 'running' ||
    systemState.lubeOilStandbyPump.status === 'running';
  const htRunning = systemState.htCoolingPump.status === 'running';
  const ltRunning = systemState.ltCoolingPump.status === 'running';
  const fuelRunning = systemState.fuelOilPump.status === 'running';
  const fuelPressure = systemState.fuelOilPump.pressure || 0;
  const airPressure = systemState.startingAirCompressor.pressure || 0;
  const turningDisengaged = systemState.turningGear.status !== 'running';
  const meRunning = systemState.mainEngine.status === 'running';
  const allInterlocksClear = interlocks.every(i => !i.active);

  if (currentScenario === 'cold-ship') {
    return buildSteps([
      { id: 'cs-1', label: 'Start Generator 1', done: hasPower },
      { id: 'cs-2', label: 'Lube Oil >= 2.5 bar', done: hasPower && lubeRunning && lubePressure >= 2.5 },
      { id: 'cs-3', label: 'HT & LT Cooling Running', done: htRunning && ltRunning },
      {
        id: 'cs-4',
        label: 'Fuel >= 4 bar & Air >= 25 bar',
        done: fuelRunning && fuelPressure >= 4.0 && airPressure >= 25 && turningDisengaged,
      },
      { id: 'cs-5', label: 'Start Main Engine', done: meRunning },
      { id: 'cs-6', label: 'Ramp >= 60 RPM', done: meRunning && vesselData.mainEngine.rpm >= 60 },
    ]);
  }

  if (currentScenario === 'port-standby') {
    return buildSteps([
      { id: 'ps-1', label: 'Verify 5 Interlocks Clear', done: allInterlocksClear },
      { id: 'ps-2', label: 'Start Main Engine', done: meRunning },
      { id: 'ps-3', label: 'Parallel Generator 2', done: runningGens.length >= 2 },
      { id: 'ps-4', label: 'Telegraph Ahead >= 35 RPM', done: meRunning && vesselData.mainEngine.rpm >= 35 },
    ]);
  }

  if (currentScenario === 'emergency-blackout') {
    return buildSteps([
      { id: 'eb-1', label: 'Reset Faulted Generators', done: faultedGens.length === 0 },
      { id: 'eb-2', label: 'Energize Bus (Gen 1)', done: hasPower },
      { id: 'eb-3', label: 'Lube Oil & Cooling Pumps', done: lubeRunning && lubePressure >= 2.5 && htRunning && ltRunning },
      { id: 'eb-4', label: 'Fuel Pump & Gen 2 Parallel', done: fuelRunning && fuelPressure >= 4.0 && runningGens.length >= 2 },
      { id: 'eb-5', label: 'Restart Main Engine', done: meRunning },
      { id: 'eb-6', label: 'Acknowledge Alarms', done: meRunning && vesselData.alarms.filter(a => !a.acknowledged).length === 0 },
    ]);
  }

  return buildSteps([
    { id: 'sp-1', label: 'Propulsion Online', done: meRunning },
    { id: 'sp-2', label: 'Zero Critical Alarms', done: vesselData.alarms.filter(a => a.severity === 'critical').length === 0 },
    { id: 'sp-3', label: 'Bus Redundancy (2+ Gens)', done: runningGens.length >= 2 },
  ]);
}
