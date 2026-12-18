import { FaultId } from '@/types/simulation';

export type EducationCardId =
  | FaultId
  | 'fuel-starvation-shutdown'
  | 'cooling-loss-overheat'
  | 'lube-oil-auto-shutdown'
  | 'auto-slowdown-thermal'
  | 'service-tank-low'
  | 'sludge-tank-high'
  | 'air-blow-through-done'
  | 'purifier-desludge-done'
  | 'me-started-success'
  | 'drill-passed'
  | 'drill-failed';

export type EducationCardCategory = 'fault' | 'protection' | 'operation' | 'drill';

export type EducationCardSeverity = 'critical' | 'warning' | 'info' | 'success';

export interface EducationQuiz {
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface EducationCardData {
  id: EducationCardId;
  category: EducationCardCategory;
  severity: EducationCardSeverity;
  title: string;
  badge: string;
  tagline: string;
  whatHappened: string;
  whatToNotice: string[];
  immediateSteps: string[];
  realWorldExperience: string;
  prevention: string;
  relatedFaultId?: FaultId;
  quickCheck: EducationQuiz;
}

export interface EducationCardInstance {
  cardId: EducationCardId;
  phase: 'active' | 'resolved';
  triggeredAt: number;
  contextNote?: string;
}

export const EDUCATION_CARDS: Record<EducationCardId, EducationCardData> = {
  'cyl-3-injector-fault': {
    id: 'cyl-3-injector-fault',
    category: 'fault',
    severity: 'warning',
    title: 'Cylinder #3 Fuel Injector Fouling / Misfire',
    badge: 'FAULT · CYL #3 INJECTION',
    tagline: 'Uneven combustion, cylinder temp deviation, and engine throb imbalance.',
    whatHappened:
      'Fuel injector nozzle holes on Cylinder #3 have partially choked or the spindle needle is sticking. Less fuel atomizes cleanly (or injection lags into the expansion stroke), dropping Cylinder #3 power while unburnt droplets cause smoky late burning and a noticeable torsional knock.',
    whatToNotice: [
      'CYL 3 chip & bar diverge significantly from Cylinders 1, 2, 4, 5, 6',
      'Audio cues change to an uneven 5-and-a-half-cylinder thump / misfire knock',
      'Exhaust Gas Deviation alarm triggers when cylinder spread exceeds +/- 45 C',
    ],
    immediateSteps: [
      'Reduce Main Engine telegraph order to HALF or SLOW to protect piston rings and liner lubrication.',
      'Check HFO Fuel Oil Heater temp (keep ~125-135 C) and Purifier operation so fuel viscosity stays near 12-15 cSt.',
      'In the Faults drawer, clear the Cylinder #3 Injector Fault once conditions are stabilized (simulates swapping to an overhauled spare fuel valve at stop/slow speed).',
    ],
    realWorldExperience:
      'At sea, watchkeepers first catch a bad injector by checking the exhaust temperature bar graph and listening for a flat beat on the camshaft platform. Never keep running at Full Sea Speed with one cylinder cut or badly after-burning: the healthy cylinders carry extra thermal load while the faulty unit risks ring breakage and liner scuffing.',
    prevention:
      'Keep HFO purification temperature steady at 98 C, clean fuel filters on schedule, and track injector running hours (typically 1,500-3,000 hrs between nozzle tip checks).',
    relatedFaultId: 'cyl-3-injector-fault',
    quickCheck: {
      question:
        'Why is running at 100% NCR dangerous when one cylinder has a badly dripping or fouled injector?',
      options: [
        'The remaining cylinders absorb extra load while unburnt fuel washes away cylinder oil film',
        'It causes the Turning Gear to engage automatically at sea',
        'It raises starting air bottle pressure above 30 bar',
      ],
      correctIndex: 0,
      explanation:
        'Late burning or dripping fuel washes protective cylinder lube oil off the liner wall and overloads the healthy units thermally.',
    },
  },

  'exhaust-valve-leak': {
    id: 'exhaust-valve-leak',
    category: 'fault',
    severity: 'warning',
    title: 'Exhaust Valve Seat Blow-By / Wire Drawing',
    badge: 'FAULT · EXHAUST GAS',
    tagline: 'Hot combustion gas leaks past the valve seat during compression & firing.',
    whatHappened:
      'Exhaust valve spindle seating is damaged (often from burnt vanadium/sodium ash deposits). High-pressure, 1,400 C combustion gas jets past the slightly open lip during firing—acting like an oxy-acetylene torch ("wire drawing") and spiking that cylinder’s exhaust gas temperature.',
    whatToNotice: [
      'Exhaust temperature spikes high with a hissing blow-by acoustic signature',
      'Cylinder peak pressure drops slightly while manifold & turbine temperatures climb',
      '3D exhaust header turns hotter amber/red as gas escapes prematurely',
    ],
    immediateSteps: [
      'Immediately pull telegraph down (SLOW or DEAD SLOW) to drop cylinder firing pressure and slow seat erosion.',
      'Check exhaust valve hydraulic actuator air spring pressure (7 bar) and valve rotator marks in real plant checks.',
      'Prepare to stop the engine safely to change out the leaking exhaust valve cage; clear the fault once replaced.',
    ],
    realWorldExperience:
      'On a 2-stroke MAN B&W engine, once wire-drawing starts on an exhaust valve seat, the hot gas cuts a groove deeper every minute. Experienced Chief Engineers slow down early—a 1-hour valve cage swap saves a ruined valve seat, burnt piston crown, or turbocharger blade damage from broken metal fragments.',
    prevention:
      'Confirm exhaust valve rotators spin smoothly on every engine-room round and verify hydraulic oil & air spring pressures stay within spec.',
    relatedFaultId: 'exhaust-valve-leak',
    quickCheck: {
      question: 'What is "wire drawing" on a marine diesel exhaust valve?',
      options: [
        'Electrical interference on the ECR telemetry wiring',
        'High-velocity hot gas cutting channels across a leaking valve seat',
        'Pulling a new steel cable for the engine order telegraph',
      ],
      correctIndex: 1,
      explanation:
        'Wire drawing occurs when tiny seat leaks let supersonic combustion gas erode narrow grooves straight across the valve face.',
    },
  },

  'main-bearing-overheat': {
    id: 'main-bearing-overheat',
    category: 'fault',
    severity: 'critical',
    title: 'Main Bearing Overheat / Oil Mist Risk',
    badge: 'CRITICAL · CRANKCASE OMD',
    tagline: 'Boundary friction overheating white-metal bearing shell — explosion hazard.',
    whatHappened:
      'Oil film breakdown or debris at a main crankshaft bearing is causing metal-to-metal wiping. Frictional heat rapidly vaporizes lubricating oil into dense white oil mist inside the crankcase, triggering the Oil Mist Detector (OMD) and Main Bearing Temp High alarms.',
    whatToNotice: [
      'High-pitched dry bearing screech in the audio mix',
      'Lube oil return temperature rises sharply + crankcase safety alarm activates',
      'Slowdown / Auto-Trip protection countdown begins if not relieved promptly',
    ],
    immediateSteps: [
      'DO NOT OPEN CRANKCASE DOORS! Fresh air + hot bearing mist causes a fatal crankcase explosion.',
      'Pull telegraph to STOP immediately and keep Lube Oil Pump RUNNING to carry away heat.',
      'Wait at least 15-20 minutes at standstill until bearing temperatures drop near ambient before inspecting; clear fault after verification.',
    ],
    realWorldExperience:
      'Every marine engineer’s golden rule: when an Oil Mist Detector or bearing temperature alarm sounds, reduce speed or stop immediately and stand well clear of crankcase relief valves. Opening a hot crankcase door lets oxygen rush in and ignites the mist—keep cooling lube oil circulating and let it cool completely.',
    prevention:
      'Monitor lube oil purifier water separation, keep lube oil fine filters clean, and inspect splash/return oil temperatures daily.',
    relatedFaultId: 'main-bearing-overheat',
    quickCheck: {
      question: 'After an Oil Mist / Main Bearing Overheat shutdown, what must you NEVER do right away?',
      options: [
        'Keep the main lube oil pump running to cool the bearings',
        'Open the crankcase inspection doors while the engine is still hot',
        'Slow down the vessel and notify the Bridge watch officer',
      ],
      correctIndex: 1,
      explanation:
        'Opening a hot crankcase admits fresh oxygen into hot oil vapor, triggering a severe secondary crankcase explosion.',
    },
  },

  'fuel-rack-sticking': {
    id: 'fuel-rack-sticking',
    category: 'fault',
    severity: 'warning',
    title: 'Fuel Rack / Governor Hunting',
    badge: 'FAULT · GOVERNOR CONTROL',
    tagline: 'Sluggish fuel pump linkage causes rhythmic RPM surging and load swings.',
    whatHappened:
      'Heavy fuel sludge, cold fuel viscosity, or mechanical binding on the fuel pump regulating linkage prevents the governor from smoothly holding the ordered RPM. The engine overshoots and undershoots continuously ("hunting").',
    whatToNotice: [
      'Main Engine RPM & Power needle swing up and down rhythmically',
      'Audible cyclic surging of engine pitch and turbocharger whistle',
      'Fuel consumption and exhaust temperatures oscillate with every cycle',
    ],
    immediateSteps: [
      'Check fuel temperature & viscometer (12-15 cSt) — cold, thick HFO makes fuel pump plungers sluggish.',
      'Reduce load to HALF or SLOW ahead to lower governor oscillation amplitude and avoid overspeed trips in heavy swell.',
      'Free/lubricate linkage or adjust PID governor gain; clear fault once stable RPM tracking returns.',
    ],
    realWorldExperience:
      'In heavy seas, a sticky fuel rack combined with propeller racing can easily trigger an Overspeed Shutdown right when the Bridge needs propulsion. Switching temporarily to cleaner distillate (MGO) or stabilizing fuel heating often unsticks gummed racks until port arrival.',
    prevention:
      'Exercise the fuel linkage by hand during port standby and keep fuel heater steam/electric control tuned.',
    relatedFaultId: 'fuel-rack-sticking',
    quickCheck: {
      question: 'What happens if governor hunting combines with a propeller coming out of the water in heavy swell?',
      options: [
        'The engine can hit Overspeed Trip (>139 RPM) and shut down unexpectedly',
        'The Lube Oil tank fills up with seawater',
        'The starting air compressor drops to 0 bar',
      ],
      correctIndex: 0,
      explanation:
        'When the propeller loses water resistance while the fuel rack sticks at high index, RPM spikes rapidly into the overspeed trip zone.',
    },
  },

  'scavenge-air-fire': {
    id: 'scavenge-air-fire',
    category: 'fault',
    severity: 'critical',
    title: 'Scavenge Air Box Fire',
    badge: 'CRITICAL FIRE · SCAVENGE RECEIVER',
    tagline: 'Carbon & cylinder oil sludge burning inside the under-piston scavenge space.',
    whatHappened:
      'Hot blow-by sparks past worn piston rings have ignited unburnt cylinder oil and carbon deposits accumulated in the scavenge air receiver. Forced air from the turbocharger fans the fire like a blast furnace, threatening piston rod stuffing boxes and tie-bolts.',
    whatToNotice: [
      '3D engine scavenge box glows fiery orange-red with surging sparks & smoke',
      'Heavy roaring fire audio + Scavenge Temp High alarm (> 75 C) & sparks at drains',
      'Turbocharger may surge or whine erratically from hot back-pressure',
    ],
    immediateSteps: [
      '1. SLOW DOWN the Main Engine immediately below 45 RPM (SLOW / DEAD SLOW or STOP) to cut air flow fanning the fire!',
      '2. Activate "Scavenge CO2 (8s)" in ECR Ops to flood the scavenge receiver and starve the fire of oxygen.',
      '3. Keep Lube Oil and Jacket Cooling pumps running; inspect scavenge drains once extinguished and clear the fault.',
    ],
    realWorldExperience:
      'Never stop lube oil or jacket cooling during a scavenge fire—the piston rod and liner need cooling to prevent warping! Cutting speed first lowers scavenge air oxygen supply, and CO2 smothering (or steam drenching) kills the fire cleanly. Wait for scavenge box doors to cool completely before ever opening them for cleaning.',
    prevention:
      'Open scavenge space drain cocks every watch to drain accumulated oil/sludge, and clean scavenge spaces whenever ports allow.',
    relatedFaultId: 'scavenge-air-fire',
    quickCheck: {
      question: 'What is the very first engine command needed before discharging Scavenge CO2 effectively?',
      options: [
        'Slow the Main Engine down (< 45 RPM) or stop it to stop turbocharger air blasting the fire',
        'Increase to FULL SEA SPEED to blow the fire out the funnel',
        'Shut off all Cooling Water pumps immediately',
      ],
      correctIndex: 0,
      explanation:
        'At high RPM the turbocharger pumps massive fresh air through the scavenge receiver, blowing away CO2 and feeding the fire.',
    },
  },

  'turbocharger-surge': {
    id: 'turbocharger-surge',
    category: 'fault',
    severity: 'warning',
    title: 'Turbocharger Compressor Surging',
    badge: 'FAULT · AIR / EXHAUST',
    tagline: 'Aerodynamic stall reverses air flow violently through the compressor wheel.',
    whatHappened:
      'Air flow through the turbocharger compressor can no longer overcome scavenge receiver pressure (caused by fouled air cooler fins, dirty turbine nozzles, exhaust grid blockage, or sudden telegraph drops). Air violently reverses backward out of the blower intake with loud bangs ("chuff-cough").',
    whatToNotice: [
      'Distinct rhythmic turbo "woosh-cough-bang" surge sound & oscillating Turbo RPM',
      'Scavenge air pressure pulses erratically while exhaust temperatures climb',
      '3D turbocharger housing flashes amber warning on the right side of the engine',
    ],
    immediateSteps: [
      'Gradually REDUCE Main Engine RPM using the telegraph until surging stops (usually at HALF/SLOW load).',
      'Never hammer the telegraph straight from FULL to STOP at sea without stepping down if surge occurs.',
      'Check scavenge cooler air-side differential pressure, water washing schedule, and exhaust protective grid; clear fault when resolved.',
    ],
    realWorldExperience:
      'A turbocharger howling and banging in heavy weather scares the whole engine room—it sounds like cannon fire from the silencer intake. Pulling fuel back gently gets the compressor back inside its stable surge margin immediately. At the next port, water-wash both compressor and turbine sides and clean the scavenge air cooler.',
    prevention:
      'Carry out regular compressor & turbine water-washing and monitor air cooler ΔP across the fins.',
    relatedFaultId: 'turbocharger-surge',
    quickCheck: {
      question: 'What immediate action stops severe turbocharger surging at sea?',
      options: [
        'Slowly reduce Main Engine load/RPM to move off the compressor surge line',
        'Engage the Turning Gear while running ahead',
        'Drain the Main Lube Oil sump',
      ],
      correctIndex: 0,
      explanation:
        'Reducing engine fuel and RPM lowers exhaust energy and pressure ratio, bringing the compressor back into stable flow.',
    },
  },

  'lube-oil-pump-trip': {
    id: 'lube-oil-pump-trip',
    category: 'fault',
    severity: 'critical',
    title: 'Main Lube Oil Pump Trip',
    badge: 'CRITICAL · ISO ORANGE LUBE CIRCUIT',
    tagline: 'Loss of main bearing lubrication — standby auto-start or 5s auto-shutdown.',
    whatHappened:
      'The primary Main Lube Oil Pump has tripped (electrical overload, breaker trip, or shaft coupling failure). Header pressure immediately plummets below 2.5 bar—threatening instant dry-metal contact across main, crankpin, and crosshead bearings.',
    whatToNotice: [
      'Lube Oil pressure drops toward 0 bar (ISO Orange circuit turns red)',
      'LO Standby Pump starts automatically if left in AUTO mode',
      'If Standby does not restore pressure (>1.5 bar) within 5 seconds, Main Engine AUTO-SHUTS DOWN',
    ],
    immediateSteps: [
      'Verify "Lube Oil Standby Pump" starts right away (or click START manually in Controls / Mimic if it was in MANUAL).',
      'Check Main Lube Oil Pump fault indicator -> Reset Fault -> Restart once breaker & strainer ΔP are clear.',
      'If Standby Pump cannot recover pressure, ensure Main Engine stays stopped until lubrication > 2.5 bar is proven.',
    ],
    realWorldExperience:
      'That is exactly why Standby Pumps on real vessels MUST remain on AUTO/STANDBY at sea. A 5-second auto-shutdown timer is not a suggestion—on a 10,000 kW crosshead engine, starving bearings at Full Ahead melts white-metal shells in seconds. Always confirm Standby AUTO cut-in during pre-departure tests!',
    prevention:
      'Keep Standby Lube Oil Pump armed in AUTO mode, clean duplex LO auto-backwash filter, and maintain sump oil level.',
    relatedFaultId: 'lube-oil-pump-trip',
    quickCheck: {
      question: 'Why must the Standby Lube Oil Pump switch always be kept in AUTO while underway?',
      options: [
        'So it cuts in instantaneously if the duty pump trips, preventing bearing failure & ME auto-shutdown',
        'To pump fuel oil from the bunker tank to the settling tank',
        'To cool the starting air compressor intercooler directly',
      ],
      correctIndex: 0,
      explanation:
        'Hydrodynamic bearing film collapses within seconds; automatic standby cut-in maintains > 2.5 bar before metal-to-metal wiping happens.',
    },
  },

  'ht-cooler-fouling': {
    id: 'ht-cooler-fouling',
    category: 'fault',
    severity: 'warning',
    title: 'HT Jacket Cooler Fouling / Poor Heat Transfer',
    badge: 'FAULT · ISO BLUE HT COOLING',
    tagline: 'Scale & marine bio-fouling reduce cooling capacity, driving jacket temp up.',
    whatHappened:
      'Plates inside the Central/HT Cooling Water Cooler are fouled with marine growth, mud, or calcium scale (or thermostatic 3-way valve is stuck partly closed). Heat cannot reject efficiently to the LT circuit, especially in warm 32-36 C tropical seawater.',
    whatToNotice: [
      'HT Jacket Outlet Temp climbs steadily past 85 C toward 90 C (slowdown)',
      'Cooling steam/boil hiss intensifies if temp exceeds 90 C',
      'LT pump runs normally, yet HT return temperature refuses to drop at high load',
    ],
    immediateSteps: [
      'Reduce Main Engine load (HALF or SLOW) so heat rejection drops below the fouled cooler’s limit.',
      'Check Sea Water Temperature condition & confirm both HT and LT Cooling Pumps are running full flow.',
      'In real ships, backflush seawater strainers/coolers or switch to the clean standby plate cooler; clear fault once cleaned.',
    ],
    realWorldExperience:
      'Shallow river passages and warm ports load seawater coolers with silt and shells fast. Watching the spread between HT inlet and outlet lets a smart watchkeeper catch fouling days before the 85 C High Temp alarm ever rings during tropical sea passage.',
    prevention:
      'Clean seawater suction strainers every watch in coastal waters and inspect plate heat exchanger ΔP weekly.',
    relatedFaultId: 'ht-cooler-fouling',
    quickCheck: {
      question: 'When HT jacket water temperature hits 88-90 C due to cooler fouling, what helps fastest while cleaning?',
      options: [
        'Lowering engine RPM/load to reduce combustion heat input',
        'Engaging the Turning Gear',
        'Closing the Starting Air bottle valve',
      ],
      correctIndex: 0,
      explanation:
        'Halving engine power dramatically cuts thermal load on the jacket water, immediately pulling outlet temperatures down.',
    },
  },

  'lt-cooling-trip': {
    id: 'lt-cooling-trip',
    category: 'fault',
    severity: 'critical',
    title: 'LT / Seawater Cooling Pump Trip',
    badge: 'CRITICAL · ISO BLUE COOLING',
    tagline: 'Loss of seawater/LT heat sink overheats jacket water, scavenge air & lube oil.',
    whatHappened:
      'The Low-Temperature (LT) / Seawater Cooling Pump has stopped or lost suction. Without cold seawater rejecting heat from the central coolers, HT jacket water, lube oil cooler, and scavenge air cooler all overheat together—leading to thermal slowdown and auto-shutdown.',
    whatToNotice: [
      'LT Pump card shows FAULT / STOPPED and ISO Blue cooling pipes dim',
      'HT Jacket Temp rises rapidly past 85 C -> Auto-Slowdown -> 6s Auto-Trip',
      'Steam hiss sound starts above 90 C as engine approaches boiling limit',
    ],
    immediateSteps: [
      'Reset LT Cooling Pump fault and restart it immediately (or line up Standby LT / Seawater pump).',
      'Meanwhile, pull Main Engine telegraph down to STOP/SLOW so jacket temperatures do not reach thermal trip (> 92 C).',
      'Keep HT pump running to avoid localized hot spots inside cylinder heads while cooling flow is restored.',
    ],
    realWorldExperience:
      'Never panic and flood a red-hot overheated engine with cold water! Always keep circulation moving while gently restoring heat rejection. On real ships, rolling in heavy weather can also pull air into a high sea chest—switching suction from High Sea Chest to Low Sea Chest cures air-locked pumps immediately.',
    prevention:
      'Monitor sea chest vacuum/pressure, keep standby LT pump ready, and switch to Low Sea Chest in heavy seas.',
    relatedFaultId: 'lt-cooling-trip',
    quickCheck: {
      question: 'Why does an LT Cooling Pump trip heat up Lube Oil and Scavenge Air too, not just Cylinder Jackets?',
      options: [
        'In a Central Cooling System, the LT circuit removes heat from the HT, Lube Oil, and Scavenge Air coolers',
        'Because LT water mixes directly with Heavy Fuel Oil in the injectors',
        'Because the LT pump drives the Main Engine camshaft',
      ],
      correctIndex: 0,
      explanation:
        'Central LT freshwater cools the lube oil cooler, scavenge air cooler, and HT central cooler before dumping heat overboard via seawater.',
    },
  },

  'starting-air-leak': {
    id: 'starting-air-leak',
    category: 'fault',
    severity: 'warning',
    title: 'Starting Air Receiver / Line Leak',
    badge: 'FAULT · ISO GREY AIR SYSTEM',
    tagline: 'Bleed-down drains starting air pressure needed for engine start & reversing.',
    whatHappened:
      'A leaking starting air drain valve, relief valve, or cylinder starting valve seal is bleeding compressed air continuously from the 30 bar Air Receiver. Pressure falls steadily below the 25 bar start interlock minimum.',
    whatToNotice: [
      'Distinct sharp compressed-air hissing sound',
      'Starting Air Receiver pressure gauge bleeds downward continuously',
      'Starting Air Compressor cycles ON frequently trying to hold 25-30 bar',
    ],
    immediateSteps: [
      'Ensure Starting Air Compressor is RUNNING (or in AUTO) so bottle pressure stays above 25 bar.',
      'In real ECR practice, walk the main starting air manifold and feel starting air branch pipes—a warm branch pipe reveals a leaking cylinder starting valve!',
      'Clear the fault once the leaking drain/valve is isolated so the bottle can charge back to 30.0 bar.',
    ],
    realWorldExperience:
      'SOLAS requires starting air receivers to be able to perform at least 12 consecutive starts on a reversible engine (or 6 on a non-reversible/CPP). A neglected drain leak during maneuvering in a narrow channel can strand the Bridge without ahead/astern starts—always fix air leaks immediately.',
    prevention:
      'Touch cylinder starting air branch pipes after every start (hot = leaking), and tighten moisture drain valves properly.',
    relatedFaultId: 'starting-air-leak',
    quickCheck: {
      question: 'At sea, how do you spot which cylinder has a leaking Main Engine starting air valve?',
      options: [
        'The starting air branch pipe leading to that cylinder head feels abnormally hot',
        'The Main Lube Oil sump overflows',
        'The Fuel Transfer pump reverses direction',
      ],
      correctIndex: 0,
      explanation:
        'Hot exhaust gas leaks back past a faulty starting air valve into its branch pipe, heating it unmistakably—and creating an air-line explosion hazard if neglected.',
    },
  },

  'generator-blackout': {
    id: 'generator-blackout',
    category: 'fault',
    severity: 'critical',
    title: '440V Switchboard Blackout',
    badge: 'CRITICAL · POWER LOSS',
    tagline: 'All main diesel generators tripped — 440V pumps offline & Propulsion at risk.',
    whatHappened:
      'The online Diesel Generator(s) tripped off the 440V Main Switchboard (overload, frequency collapse, or fuel/cooling trip). Without 440V AC power, Lube Oil, HT/LT Cooling, Fuel Oil, and Compressor motors immediately lose power, triggering an emergency propulsion shutdown.',
    whatToNotice: [
      '440V Bus Voltage drops to 0 V, generator sound dies instantly, and BLACKOUT banner appears',
      'All electric auxiliary pumps drop to STOPPED simultaneously',
      'Emergency alarms ring on battery/DC backup power',
    ],
    immediateSteps: [
      '1. Reset any FAULT on Diesel Generator 1 or 2 -> Click START on Gen 1 (takes ~3.5s to spool up & close ACB).',
      '2. As soon as 440V bus is live, verify/restart Lube Oil Pump (> 2.5 bar), HT & LT Cooling Pumps, and Fuel Oil Pump.',
      '3. Once all Main Engine interlocks show green READY, re-start the Main Engine and return Telegraph to the Bridge order.',
    ],
    realWorldExperience:
      'A blackout in crowded coastal waters is the #1 test of an Engine Room team. Stay calm, follow muscle memory: Power First (restore one Diesel Generator), Cooling & Lube Second (restart LO, HT, LT, Fuel pumps), Propulsion Third (blow-through/clear trips & restart ME). Keep Emergency Generator & 24V DC batteries always in top health!',
    prevention:
      'Avoid running a single generator above 85% load before heavy maneuvers; parallel DG-1 + DG-2 whenever entering port.',
    relatedFaultId: 'generator-blackout',
    quickCheck: {
      question: 'During a full Engine Room Blackout, what is ALWAYS your #1 priority?',
      options: [
        'Restore 440V electrical power (start a Diesel Generator) so essential lube & cooling pumps can run',
        'Try to force-start the Main Engine before any pumps are powered',
        'Pump the sludge tank overboard',
      ],
      correctIndex: 0,
      explanation:
        'Without 440V power on the main switchboard, lube oil, cooling water, and fuel booster pumps cannot run and the Main Engine cannot safely operate.',
    },
  },

  'purifier-bowl-trip': {
    id: 'purifier-bowl-trip',
    category: 'fault',
    severity: 'warning',
    title: 'HFO Purifier Heavy-Phase Loss / Bowl Trip',
    badge: 'FAULT · ISO YELLOW FUEL OIL',
    tagline: 'Centrifuge lost water seal or high vibration — HFO Service Tank stops filling.',
    whatHappened:
      'The 7,200 RPM HFO Centrifugal Purifier suffered seal-water loss ("broken water seal" sending fuel out the sludge port) or excessive bowl sludge imbalance, tripping the separator safely. Service Tank transfer ceases while the Main Engine keeps consuming clean fuel.',
    whatToNotice: [
      'Purifier RPM drops from 7,200 toward 0 RPM and centrifuge whine fades out',
      'Fuel & Purifier 3D flow arrows between Settling Tank and Service Tank halt',
      'HFO Service Tank % gradually drains as the Main Engine burns fuel',
    ],
    immediateSteps: [
      'Switch to Auxiliary -> Fuel Oil & Purifier 3D view.',
      'Confirm Settling Tank has fuel (>10%) and Purifier Heater is warming HFO toward 98 C.',
      'Reset Purifier fault, trigger a clean Desludge cycle if needed, and restart HFO Purifier.',
    ],
    realWorldExperience:
      'If a purifier loses its water seal at sea, it quietly dumps valuable heated HFO straight into the Sludge Tank until High Level alarms! Always verify bowl closing water pressure, feed temperature (98 C for HFO), and clean gravity disc selection matching fuel density.',
    prevention:
      'Set regular auto-desludge intervals, monitor Sludge Tank level, and keep Settling Tank warm (65-75 C).',
    relatedFaultId: 'purifier-bowl-trip',
    quickCheck: {
      question: 'Why must HFO be heated to ~98 C before entering the centrifugal purifier?',
      options: [
        'Higher temperature lowers HFO viscosity and increases the density difference vs water/sludge for clean separation',
        'To boil all hydrocarbons out of the fuel before combustion',
        'To freeze water droplets into solid ice',
      ],
      correctIndex: 0,
      explanation:
        'Heating HFO to 98 C drops viscosity sharply so the 7,200 RPM centrifugal bowl can cleanly spin out water and abrasive cat-fines.',
    },
  },

  'fuel-starvation-shutdown': {
    id: 'fuel-starvation-shutdown',
    category: 'protection',
    severity: 'critical',
    title: 'Main Engine Flameout — Fuel Starvation',
    badge: 'AUTO SHUTDOWN · FUEL PRESSURE < 1.0 BAR',
    tagline: 'Fuel supply pressure collapsed (Booster Pump stopped or Service Tank empty).',
    whatHappened:
      'Fuel rail pressure dropped below 4.0 bar (causing injector cavitation & RPM sputtering) and then collapsed below 1.0 bar—either because the Fuel Oil Booster Pump stopped or the HFO Service Tank ran dry. Combustion ceased and safety logic shut the Main Engine down.',
    whatToNotice: [
      'Audio sputtered harshly below 4.0 bar before RPM spooled down to 0',
      'Service Tank % hit ~0% OR Fuel Oil Booster Pump shows STOPPED',
      'Fuel Oil Shutdown interlock now blocks restart until pressure >= 4.0 bar returns',
    ],
    immediateSteps: [
      'Check Fuel & Purifier 3D: if HFO Service Tank is empty, start Fuel Transfer Pump + HFO Purifier to refill Service Tank.',
      'Confirm Fuel Oil Pump is RUNNING and delivers >= 4.0 bar.',
      'Vent air if tank went completely dry, wait for READY interlocks, then restart the Main Engine.',
    ],
    realWorldExperience:
      'Running a Service Tank dry introduces air locks into high-pressure fuel injection pumps and stalls the vessel right in shipping lanes. Always maintain Service Tank > 80% with continuous gentle overflow back to Settling Tank so clean, hot fuel is always available.',
    prevention:
      'Keep HFO Purifier running continuously at sea and verify Fuel Transfer Pump refills Settling Tank well before low alarms.',
    quickCheck: {
      question: 'What happens first if the Fuel Oil Pump stops or Service Tank empties while running at Full Ahead?',
      options: [
        'Rail pressure drops below 4 bar causing misfire/sputtering, followed by engine flameout below 1 bar',
        'Cylinder cooling water freezes instantly',
        'Main Lube Oil pressure doubles to 10 bar',
      ],
      correctIndex: 0,
      explanation:
        'Without pressurized booster supply, high-pressure injection pumps cavitate on vapor bubbles and flameout follows rapidly.',
    },
  },

  'cooling-loss-overheat': {
    id: 'cooling-loss-overheat',
    category: 'protection',
    severity: 'critical',
    title: 'Thermal Overheat Auto-Shutdown (> 92 C)',
    badge: 'AUTO TRIP · COOLING FAILURE',
    tagline: 'Sustained jacket overheating forced emergency protection trip to prevent liner seizure.',
    whatHappened:
      'HT Jacket Outlet Temp stayed critically above 92 C for 6+ seconds (due to stopped HT/LT cooling pumps or heavy cooler fouling under high load). The safety protection system cut fuel to prevent cylinder liner cracking and piston ring seizure.',
    whatToNotice: [
      'Boiling steam hiss audible when jacket temp > 90 C',
      'Auto-Slowdown activated first (capping speed), followed by 6s Auto-Shutdown timer',
      'Protection Trip banner displays "Cooling water overheat"',
    ],
    immediateSteps: [
      'Ensure BOTH HT Cooling Pump and LT Cooling Pump are RUNNING immediately.',
      'Clear any LT Cooling Trip or HT Cooler Fouling faults.',
      'Keep pumps running until HT Outlet Temp cools back below 85 C before restarting the Main Engine.',
    ],
    realWorldExperience:
      'A thermal trip protects millions of dollars of cylinder liners and cylinder covers from thermal shock cracks. After any overheat trip, slowly turn the engine with lube oil & cooling running once stopped and check crankcase for unusual heat before re-lighting.',
    prevention:
      'Never stop HT or LT cooling pumps while the Main Engine is running or immediately after stopping—circulate cooling for at least 30 minutes post-arrival.',
    quickCheck: {
      question: 'After stopping or tripping due to high jacket temperature, should you turn off the HT cooling pump immediately?',
      options: [
        'No — keep HT & LT pumps running so stored heat dissipates evenly without hot spots or liner distortion',
        'Yes — shut all pumps off at once to keep heat inside the engine',
        'Only run the Turning Gear without lube oil',
      ],
      correctIndex: 0,
      explanation:
        'Post-cooling circulation prevents heat soak-back from boiling trapped jacket water and cracking hot cylinder covers.',
    },
  },

  'lube-oil-auto-shutdown': {
    id: 'lube-oil-auto-shutdown',
    category: 'protection',
    severity: 'critical',
    title: 'Low Lube Oil Auto-Shutdown',
    badge: 'AUTO TRIP · BEARING PROTECTION',
    tagline: 'Lube oil pressure stayed < 1.5 bar for 5 seconds — safety system cut fuel.',
    whatHappened:
      'Main Lube Oil Header pressure fell below the 1.5 bar trip threshold for 5 consecutive seconds. The Chief Engineer Safety System executed an immediate Automatic Shutdown to prevent catastrophic crankshaft and crosshead bearing seizure.',
    whatToNotice: [
      'Lube Oil Low Pressure critical alarm (< 2.0 bar) + bearing screech below 2.2 bar',
      'Auto-Shutdown triggered 5 seconds after loss of pressure',
      'Main Engine RPM spooled down to 0 and Restart Interlock turned red',
    ],
    immediateSteps: [
      'Restore > 2.5 bar lube oil pressure by starting Main Lube Oil Pump and/or Lube Oil Standby Pump.',
      'Investigate why pressure failed (check Pump Trip fault, strainer blockage, or 440V Blackout).',
      'Confirm all green Start Interlocks on the Main Engine card before restarting.',
    ],
    realWorldExperience:
      'Slowdowns and Shutdowns exist so one pump failure never wrecks a crankshaft. Never bypass ("override") a Low Lube Oil Shutdown at sea unless ordered directly by the Master and Chief Engineer during an imminent collision/grounding emergency—and log it immediately.',
    prevention:
      'Keep Standby Lube Oil Pump armed in AUTO and never ignore < 2.2 bar early warning alarms.',
    quickCheck: {
      question: 'When is overriding a Low Lube Oil Auto-Shutdown acceptable on a real ship?',
      options: [
        'Only by Master/Chief Engineer emergency order to save the ship/crew from collision or grounding',
        'Whenever you want to save 2 minutes of troubleshooting',
        'During normal routine ocean passage',
      ],
      correctIndex: 0,
      explanation:
        'Bridge/ECR Override ("Emergency Run") deliberately risks destroying the engine only when losing propulsion endangers the vessel or lives.',
    },
  },

  'auto-slowdown-thermal': {
    id: 'auto-slowdown-thermal',
    category: 'protection',
    severity: 'warning',
    title: 'Automatic Engine Slowdown Activated',
    badge: 'SAFETY SYSTEM · LOAD LIMIT (~48 RPM)',
    tagline: 'Safety PLC capped propulsion speed to protect machinery without full blackout.',
    whatHappened:
      'A critical parameter entered the Auto-Slowdown band (high HT jacket temperature > 90 C, high cylinder exhaust temperature, or main bearing/scavenge overheat). The Engine Safety System automatically limited RPM to ~48 RPM ("Slow") so you can fix the issue without losing steerageway.',
    whatToNotice: [
      'Main Engine RPM drops and clamps near ~48 RPM despite higher Telegraph order',
      'Amber/Rose Protection strip appears explaining the exact trigger reason',
      'Auto-Slowdown audio double-tone chimes once when triggered',
    ],
    immediateSteps: [
      'Read the protection reason (cooling temp, exhaust spike, scavenge fire, or bearing heat).',
      'Stabilize the faulty auxiliary system (restore LT/HT flow, fix injector/valve fault, or slow down further).',
      'Once all parameters return below alarm threshold, the Auto-Slowdown releases automatically.',
    ],
    realWorldExperience:
      'Modern ME-C safety systems distinguish between Slowdown (gives engineers time to react while keeping the rudder effective!) and Shutdown (instant fuel cut). Always call the Bridge on VHF/intercom immediately when an Auto-Slowdown occurs so the OOW understands why speed fell.',
    prevention:
      'Monitor early-warning alarms (85 C HT, high exhaust spread) before parameters cross into the 90 C Slowdown band.',
    quickCheck: {
      question: 'What is the big operational advantage of an Auto-Slowdown over an immediate Auto-Shutdown?',
      options: [
        'It reduces thermal/mechanical stress while letting the ship keep steerageway and electrical stability',
        'It turns off the Diesel Generators to save fuel',
        'It automatically empties the fuel tanks',
      ],
      correctIndex: 0,
      explanation:
        'Steerageway is crucial near coasts and traffic; Auto-Slowdown cuts engine load dramatically without leaving the ship dead in the water.',
    },
  },

  'service-tank-low': {
    id: 'service-tank-low',
    category: 'protection',
    severity: 'warning',
    title: 'HFO Service Tank Low Level (< 8%)',
    badge: 'WARNING · ISO YELLOW FUEL SYSTEM',
    tagline: 'Purified fuel reserve for the Main Engine & Generators is critically low!',
    whatHappened:
      'Clean fuel consumption has drawn the HFO Service Tank below 8%. If the HFO Purifier is stopped (or the Settling Tank is empty), the Fuel Oil Booster Pump will soon suck air and cause total Engine Flameout & Blackout.',
    whatToNotice: [
      'Fuel & Purifier pill in ECR Ops pulses red/amber showing low Svc %',
      'Alarm panel warns "HFO Service Tank Low Level"',
      'Fuel Oil 3D level bar drops to bottom reserve',
    ],
    immediateSteps: [
      'Open Auxiliary -> Fuel Oil & Purifier 3D immediately.',
      'Start the HFO Purifier (requires Settling Tank fuel & ~98 C heater warm-up) to pump clean fuel into Service Tank.',
      'Also start Fuel Transfer Pump if Settling Tank is running low (< 25%).',
    ],
    realWorldExperience:
      'Keeping Day/Service Tanks topped up (with continuous slight overflow back to Settling) is Watchkeeping 101. In real ships, a Service Tank usually holds 12-24 hours of fuel—losing purification silently for a whole night shift catches many junior engineers off guard.',
    prevention:
      'Run the HFO Purifier continuously while underway and check Service & Settling Tank levels every 4-hour watch.',
    quickCheck: {
      question: 'Which machine directly feeds clean, water-free HFO into the Service Tank?',
      options: [
        'The HFO Centrifugal Purifier',
        'The Turning Gear motor',
        'The Starting Air Compressor',
      ],
      correctIndex: 0,
      explanation:
        'Unpurified fuel goes from Bunker -> Transfer Pump -> Settling Tank -> Heater -> HFO Purifier -> Clean Service Tank.',
    },
  },

  'sludge-tank-high': {
    id: 'sludge-tank-high',
    category: 'protection',
    severity: 'warning',
    title: 'Purifier Sludge Tank High Level (> 85%)',
    badge: 'WARNING · MARPOL SLUDGE',
    tagline: 'Sludge tank is nearly full from purifier desludging — pump down required.',
    whatHappened:
      'Repeated automatic and manual purifier bowl desludge shoots have filled the Sludge Tank past 85%. If it overflows into the purifier operating water tank or bilges, back-pressure will trip the HFO Purifier.',
    whatToNotice: [
      'Sludge Tank High Level alarm activates',
      'Sludge level gauge in Fuel Oil & Purifier 3D turns amber/red',
    ],
    immediateSteps: [
      'Open Auxiliary -> Fuel Oil & Purifier 3D.',
      'Click "Pump Sludge Ashore" (in real ships, transfer via sludge pump to Incinerator Sludge Settling or Shore Slop Reception with Oil Record Book entry!).',
    ],
    realWorldExperience:
      'MARPOL Annex I strictly regulates every liter of engine-room sludge! Every sludge transfer to the incinerator service tank or shore reception barge must be logged accurately in the Oil Record Book Part I by the Chief Engineer & Second Engineer.',
    prevention:
      'Sound and pump down the Purifier Sludge Tank daily rather than waiting for High Level (> 85%) alarms.',
    quickCheck: {
      question: 'Under MARPOL regulations, where must purifier sludge legally go?',
      options: [
        'To the ship’s Sludge Holding / Incinerator system or certified Shore Reception facilities (logged in Oil Record Book)',
        'Directly overboard whenever the ship is more than 1 mile from port',
        'Straight into the Drinking Water Fresh Water generator',
      ],
      correctIndex: 0,
      explanation:
        'Discharge of oil sludge overboard is strictly illegal everywhere; all transfers must go to approved incineration or shore reception and be logged.',
    },
  },

  'air-blow-through-done': {
    id: 'air-blow-through-done',
    category: 'operation',
    severity: 'success',
    title: 'Air Blow-Through Completed Safely',
    badge: 'PRE-START COMPLETE · NO HYDRO-LOCK',
    tagline: 'Compressed air purged any trapped water or fuel from cylinders before firing.',
    whatHappened:
      'You purged all 6 cylinders for 5 seconds using starting air with indicator cocks open (fuel shut off). Any leaked jacket water, condensation, or residual unburnt fuel was blown harmlessly out before fuel injection.',
    whatToNotice: [
      'ECR Ops pill turned green: "Blow-Through OK"',
      'Starting air receiver dipped slightly (~0.8 bar) and Compressor may top it back to 30 bar',
      'Cylinder exhaust manifold vented clean mist safely',
    ],
    immediateSteps: [
      'Verify indicator cocks are closed (ready for start) and Turning Gear is DISENGAGED.',
      'Confirm all 5 Main Engine Safety Interlocks are green READY, then press START on the Main Engine.',
    ],
    realWorldExperience:
      'Skipping an air blow-through after maintenance or long standstill is one of the deadliest mistakes in marine engineering. Liquids do not compress: just half a liter of cooling water sitting on top of a piston can bend a connecting rod or blow off a cylinder head on the very first compression stroke ("hydraulic lock").',
    prevention:
      'Always follow the sequence: Turn engine with Turning Gear -> Disengage Turning Gear -> Air Blow-Through with indicator cocks open -> Start Engine.',
    quickCheck: {
      question: 'What catastrophic mechanical damage does a pre-start Air Blow-Through prevent?',
      options: [
        'Hydraulic lock (bent connecting rod or cracked head from water/oil trapped in a cylinder)',
        'Overcharging the 440V Diesel Generators',
        'Emptying the HFO Bunker Tank',
      ],
      correctIndex: 0,
      explanation:
        'Because water and oil are incompressible, firing an engine with liquid inside a cylinder bends connecting rods or fractures cylinder covers instantly.',
    },
  },

  'purifier-desludge-done': {
    id: 'purifier-desludge-done',
    category: 'operation',
    severity: 'info',
    title: 'Purifier Desludge Shoot Complete',
    badge: 'OPERATION · HFO PURIFIER 7,200 RPM',
    tagline: 'Centrifugal bowl momentarily opened to eject trapped ash, water & cat-fines.',
    whatHappened:
      'At full 7,200 RPM, operating water shifted the sliding bowl bottom down for a split second, firing solid catalytic fines ("cat-fines") and separated sludge into the Sludge Tank before resealing the bowl for clean purification.',
    whatToNotice: [
      'Crisp hydraulic "shoot-whoosh" discharge sound during the 2-second shoot',
      'Sludge Tank % ticked up slightly (~2%) while HFO feed resumed cleanly',
    ],
    immediateSteps: [
      'Confirm HFO Purifier RPM stabilizes back at 7,200 RPM and Service Tank level continues rising.',
      'Monitor Sludge Tank level so it stays below 85%.',
    ],
    realWorldExperience:
      'Catalytic fines (tiny hard aluminum/silicon particles from refinery cracking) destroy fuel pumps and cylinder liners like sandpaper if purifiers do not shoot cleanly. Time your desludge intervals tightly (typically every 1-2 hours on HFO) so sludge never packs solid inside the disc stack!',
    prevention:
      'Check bowl sealing water and operating water strainers so desludge discharges fire cleanly without losing fuel.',
    quickCheck: {
      question: 'What abrasive HFO contaminants are centrifugal purifiers primarily protecting your engine from?',
      options: [
        'Catalytic fines (hard alumina-silica particles), water, and heavy sludge',
        'Dissolved oxygen in seawater',
        'Nitrogen gas from starting air',
      ],
      correctIndex: 0,
      explanation:
        'Cat-fines from refinery FCC units are nearly as hard as diamond and rapidly score fuel pump plungers and cylinder liners if not centrifuged out.',
    },
  },

  'me-started-success': {
    id: 'me-started-success',
    category: 'operation',
    severity: 'success',
    title: 'Main Engine Started & Online!',
    badge: 'MILESTONE · 6S50ME-C RUNNING',
    tagline: 'All 5 safety interlocks satisfied — engine running smoothly on fuel.',
    whatHappened:
      'Starting air spun the crankshaft past firing speed (~15 RPM), fuel oil injected at >= 4.0 bar pressure, combustion lit off cleanly across all 6 cylinders, and the 2-stroke crosshead throb stabilized.',
    whatToNotice: [
      '3D Pistons & Crankshaft are rotating smoothly with live cylinder ignition flash',
      'Deep 2-stroke engine throb & rising Turbocharger turbine whistle are active',
      'Starting Air Compressor automatically restarts in AUTO if bottle dropped below 25 bar',
    ],
    immediateSteps: [
      'Advance the Telegraph gradually (DEAD SLOW -> SLOW -> HALF -> FULL) while watching cylinder exhaust temps.',
      'Check Lube Oil (> 2.5 bar), HT Jacket Temp (75-85 C), and HFO Service Tank reserve periodically.',
    ],
    realWorldExperience:
      'A smooth start is half the voyage! Real Chief Engineers never slam a cold engine straight to Full Sea Speed—gradual warm-up load progression lets pistons, rings, and cylinder liners expand evenly ("running-in" thermal match) over 30-60 minutes before full MCR power.',
    prevention:
      'Warm jacket water with Jacket Pre-Heat (65 C) and complete Air Blow-Through before every cold departure.',
    quickCheck: {
      question: 'Why should engine load be increased gradually after a cold start rather than jumping straight to 100% MCR?',
      options: [
        'To let pistons, rings, and liners expand evenly and prevent thermal stress/scuffing',
        'Because the Turning Gear stays engaged up to 60 RPM',
        'Because the HFO Purifier only works above 100 RPM',
      ],
      correctIndex: 0,
      explanation:
        'Controlled thermal ramp-up avoids steep temperature gradients across thick cast-iron cylinder liners and forged piston crowns.',
    },
  },

  'drill-passed': {
    id: 'drill-passed',
    category: 'drill',
    severity: 'success',
    title: 'STCW Timed Drill Passed!',
    badge: 'DRILL COMPLETE · PASS',
    tagline: 'All emergency recovery objectives achieved safely before time expired.',
    whatHappened:
      'You diagnosed the plant emergency accurately, followed safe marine engineering priority order, stabilized all critical pressures and temperatures, and completed every drill objective within the countdown.',
    whatToNotice: [
      'Power, Lubrication, Cooling, and Propulsion systems are stable in safe operating bands',
      'Score reflects remaining margin and whether unnecessary auto-shutdown trips were avoided',
    ],
    immediateSteps: [
      'Acknowledge any remaining cleared alarms in the Top Bar Notifications dropdown.',
      'Review the quick Chief Engineer knowledge check below or challenge another Timed Drill!',
    ],
    realWorldExperience:
      'Under STCW Code Table A-III/1 & A-III/2, watchkeeping engineers are assessed specifically on timed emergency drills—blackout recovery, scavenge box fires, lube oil loss, and safe plant start-up. Speed matters, but correct sequence saves machinery and lives.',
    prevention:
      'Keep practicing until Power -> Pumps -> Propulsion recovery becomes automatic muscle memory.',
    quickCheck: {
      question: 'What is the universal marine ECR emergency recovery sequence after a major plant casualty?',
      options: [
        '1. Electrical Power (440V) -> 2. Essential Auxiliaries (LO, Cooling, Fuel) -> 3. Propulsion (Main Engine)',
        '1. Main Engine Full Ahead -> 2. Turn off Generators -> 3. Start Turning Gear',
        '1. Silence Horn -> 2. Turn off Audio -> 3. Ignore interlocks',
      ],
      correctIndex: 0,
      explanation:
        'You cannot safely start or run propulsion until 440V power and all lube/cooling/fuel auxiliaries are re-established.',
    },
  },

  'drill-failed': {
    id: 'drill-failed',
    category: 'drill',
    severity: 'warning',
    title: 'Timed Drill Time Expired — Debrief',
    badge: 'DRILL REVIEW · TRY AGAIN',
    tagline: 'Timer ran out before all recovery objectives were stabilized.',
    whatHappened:
      'Under time pressure, one or more required plant systems did not finish stabilizing before the drill clock hit 00:00 (such as waiting for generator spool-up, forgetting a fault reset, or missing Standby AUTO / interlock checks).',
    whatToNotice: [
      'Check which drill objective chips stayed unchecked in the HUD',
      'Watch out for red FAULT cards—equipment in FAULT must be Reset before hitting START',
    ],
    immediateSteps: [
      'For Blackout: Reset Generator Fault -> Start DG-1 -> Start LO, HT, LT & Fuel pumps -> Clear ME trips -> Restart ME.',
      'For Scavenge Fire: Drop Telegraph below 45 RPM FIRST -> Hit Scavenge CO2 (8s) -> Keep LO & Cooling running.',
      'Click "Retry" in the Drill HUD anytime to run it back cleanly!',
    ],
    realWorldExperience:
      'Even seasoned engineers miss a valve or breaker reset on their first emergency drill—that is why we train in simulators before facing real heavy weather blackouts at 3 AM. Look at which checklist objective remained open and make that your first habit next run.',
    prevention:
      'Keep key Standby pumps in AUTO and use Safety Interlock badges to spot missing conditions in 1 second.',
    quickCheck: {
      question: 'If an auxiliary pump shows a red FAULT badge after tripping, what must you click before pressing START?',
      options: [
        'Reset Fault (to clear the protection trip latch) before pressing START',
        'Pause the simulator permanently',
        'Open the Air Blow-Through valve only',
      ],
      correctIndex: 0,
      explanation:
        'Motor starter trip relays latch open mechanically/electrically until manually reset, preventing blind automatic restarts into a short circuit.',
    },
  },
};

export const EDUCATION_CARD_LIST: EducationCardData[] = Object.values(EDUCATION_CARDS);

export function getEducationCard(id: EducationCardId): EducationCardData {
  return EDUCATION_CARDS[id];
}
