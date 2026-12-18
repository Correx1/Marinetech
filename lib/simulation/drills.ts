import { DrillId, FaultId, ScenarioId, SimulationState } from '@/types/simulation';

export interface DrillObjective {
  id: string;
  label: string;
  done: boolean;
}

export interface DrillDefinition {
  id: DrillId;
  title: string;
  description: string;
  durationSeconds: number;
  initialScenario: ScenarioId;
  initialFaults: FaultId[];
}

export const DRILL_CATALOG: DrillDefinition[] = [
  {
    id: 'blackout-recovery',
    title: 'Blackout Recovery Drill',
    description: 'Restore 440V switchboard power and restart essential propulsion pumps before deadline.',
    durationSeconds: 120,
    initialScenario: 'emergency-blackout',
    initialFaults: [],
  },
  {
    id: 'scavenge-fire-drill',
    title: 'Scavenge Air Box Fire',
    description: 'Reduce Main Engine < 45 RPM, discharge Scavenge CO₂, and cool scavenge receiver below 65°C.',
    durationSeconds: 90,
    initialScenario: 'sea-passage',
    initialFaults: ['scavenge-air-fire'],
  },
  {
    id: 'cold-start-challenge',
    title: 'Cold Ship Start Challenge',
    description: 'Energize bus, perform Air Blow-Through, clear all ME safety locks, and reach >= 60 RPM.',
    durationSeconds: 180,
    initialScenario: 'cold-ship',
    initialFaults: [],
  },
  {
    id: 'lo-crisis-drill',
    title: 'LO Trip & Cooler Fouling',
    description: 'Stabilize LO >= 2.5 bar, clear both active faults, keep HT < 88°C, with zero Auto-Shutdown.',
    durationSeconds: 120,
    initialScenario: 'sea-passage',
    initialFaults: ['lube-oil-pump-trip', 'ht-cooler-fouling'],
  },
];

export function evaluateDrillObjectives(
  drillId: DrillId,
  state: SimulationState
): { objectives: DrillObjective[]; allDone: boolean } {
  const { systemState, vesselData, activeFaults, operations, blackoutActive, activeDrill } = state;
  const hasPower = systemState.generators.some(g => g.status === 'running');
  const lubeOk =
    (systemState.lubeOilPump.status === 'running' ||
      systemState.lubeOilStandbyPump.status === 'running') &&
    vesselData.lubeOil.pressure >= 2.5;
  const coolingOk =
    systemState.htCoolingPump.status === 'running' &&
    systemState.ltCoolingPump.status === 'running';
  const fuelOk =
    systemState.fuelOilPump.status === 'running' && (systemState.fuelOilPump.pressure || 0) >= 4.0;

  let objectives: DrillObjective[] = [];

  if (drillId === 'blackout-recovery') {
    objectives = [
      { id: 'bus', label: 'Restore 440V Bus Power', done: hasPower && !blackoutActive },
      { id: 'lo', label: 'Lube Oil >= 2.5 bar', done: lubeOk },
      { id: 'cool', label: 'HT & LT Cooling Running', done: coolingOk },
      { id: 'fuel', label: 'Fuel Oil >= 4.0 bar', done: fuelOk },
    ];
  } else if (drillId === 'scavenge-fire-drill') {
    objectives = [
      {
        id: 'slow',
        label: 'Reduce ME < 45 RPM',
        done: vesselData.mainEngine.rpm < 45 || systemState.mainEngine.status !== 'running',
      },
      {
        id: 'co2',
        label: 'Fire Extinguished (Scavenge CO₂)',
        done: !activeFaults['scavenge-air-fire'],
      },
      {
        id: 'cool',
        label: 'Scavenge Air < 65°C',
        done: vesselData.mainEngine.scavengeAirTemp < 65,
      },
    ];
  } else if (drillId === 'cold-start-challenge') {
    objectives = [
      { id: 'bus', label: 'Energize 440V Bus', done: hasPower },
      { id: 'blow', label: 'Air Blow-Through Completed', done: operations.blowThroughCompleted },
      { id: 'pumps', label: 'All Aux Pumps Ready', done: lubeOk && coolingOk && fuelOk },
      {
        id: 'rpm',
        label: 'Main Engine >= 60 RPM',
        done: systemState.mainEngine.status === 'running' && vesselData.mainEngine.rpm >= 60,
      },
    ];
  } else {
    const noTrip = !(activeDrill?.hadAutoShutdown ?? false) && state.protectionStatus !== 'shutdown';
    objectives = [
      { id: 'lo', label: 'Lube Oil >= 2.5 bar', done: lubeOk },
      {
        id: 'faults',
        label: 'Clear LO Trip & Cooler Fouling',
        done: !activeFaults['lube-oil-pump-trip'] && !activeFaults['ht-cooler-fouling'],
      },
      { id: 'ht', label: 'HT Cooling < 88°C', done: vesselData.cooling.htOutletTemp < 88 },
      { id: 'notrip', label: 'Zero Auto-Shutdown Trip', done: noTrip },
    ];
  }

  return {
    objectives,
    allDone: objectives.every(o => o.done),
  };
}
