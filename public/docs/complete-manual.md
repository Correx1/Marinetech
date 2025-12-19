# Marine Engine Room Simulator - Complete Manual Guide

## Table of Contents
1. [Introduction](#introduction)
2. [Main Engine System](#main-engine-system)
3. [Auxiliary Systems](#auxiliary-systems)
4. [Parameters Reference](#parameters-reference)
5. [Safety Interlocks](#safety-interlocks)
6. [Operating Procedures](#operating-procedures)
7. [Troubleshooting](#troubleshooting)
8. [Marine Terminology Glossary](#glossary)

---

## Introduction

This simulator replicates the operation of a modern marine engine room, specifically featuring a **MAN B&W 6S50ME-C** two-stroke diesel engine. The system is designed for educational purposes to help marine engineers understand:

- Equipment interdependencies and safety interlocks
- Normal operating parameters and alarm conditions
- Proper startup and shutdown sequences
- Emergency procedures

---

## Main Engine System

### Overview
The **MAN B&W 6S50ME-C** is a two-stroke, low-speed marine diesel engine with electronically controlled fuel injection.

**Specifications:**
- **Cylinders:** 6 inline
- **Bore:** 500mm
- **Stroke:** 2200mm  
- **Maximum Continuous Rating (MCR):** 9,480 kW at 127 RPM
- **Normal Operating Speed:** 85 RPM (67% MCR)
- **Fuel Type:** Heavy Fuel Oil (HFO) or Marine Diesel Oil (MDO)

### Main Components

#### 1. **Cylinder & Piston Assembly**
- **Function:** Converts fuel combustion energy into mechanical rotation
- **Key Parts:**
  - **Piston:** Reciprocating component that compresses air and transmits combustion force
  - **Piston Rings:** Seal combustion chamber and control oil consumption
  - **Cylinder Liner:** Replaceable sleeve providing wear surface for piston
  - **Cylinder Head:** Contains fuel injector and exhaust valve

#### 2. **Crankshaft & Bearings**
- **Function:** Converts reciprocating piston motion into rotational power
- **Components:**
  - **Crankshaft:** Main rotating shaft transmitting power to propeller
  - **Main Bearings:** Support crankshaft rotation
  - **Crosshead Bearings:** Connect piston rod to crankshaft
  - **Thrust Bearing:** Absorbs propeller thrust loads

#### 3. **Turbocharger**
- **Function:** Increases engine power by compressing intake air
- **Operation:** Exhaust gases spin turbine, which drives compressor
- **Benefit:** Increases air density for more efficient combustion
- **Normal Speed:** 10,000-15,000 RPM

#### 4. **Fuel Injection System**
- **Type:** Electronically controlled common rail
- **Pressure:** 600-1000 bar
- **Function:** Precisely meters and injects fuel at optimal timing
- **Components:**
  - Fuel pumps
  - High-pressure pipes
  - Fuel injectors (one per cylinder)
  - Electronic control unit

---

## Auxiliary Systems

### 1. Lube Oil System

**Purpose:** Lubricate moving parts, cool components, remove contaminants

**Components:**
- **Lube Oil Pump:** Circulates oil through engine
- **Lube Oil Cooler:** Maintains oil temperature
- **Filters:** Remove particles and contaminants
- **Sump Tank:** Oil reservoir

**Normal Parameters:**
- **Pressure:** 3.5-4.0 bar
- **Temperature:** 45-55°C
- **Flow Rate:** 200-250 L/min

**Critical Alarm:** Pressure < 2.5 bar (engine must stop immediately)

---

### 2. Cooling Water System

**Purpose:** Remove excess heat from engine components

**Two Circuits:**

#### High Temperature (HT) Circuit
- Cools cylinder liners, cylinder heads, exhaust valves
- **Normal Outlet Temp:** 75-85°C
- **Flow Rate:** 150-180 m³/h

#### Low Temperature (LT) Circuit  
- Cools lube oil, charge air, turbocharger
- **Normal Outlet Temp:** 35-45°C
- **Flow Rate:** 180-200 m³/h

**Components:**
- HT/LT Cooling Pumps
- Freshwater/Seawater Heat Exchangers
- Expansion Tanks
- Temperature Control Valves

---

### 3. Starting Air System

**Purpose:** Provide compressed air to start main engine

**Components:**
- Starting Air Compressors
- Air Receivers (storage tanks)
- Starting Air Valves
- Distribution Piping

**Normal Parameters:**
- **Pressure:** 25-30 bar
- **Minimum Starting Pressure:** 25 bar
- **Air Receiver Capacity:** Sufficient for 12 consecutive starts

---

### 4. Fuel Oil System

**Purpose:** Supply clean, heated fuel to engine at correct pressure

**Components:**
- Fuel Oil Transfer Pumps
- Fuel Oil Service Pumps
- Fuel Oil Heaters
- Fuel Oil Filters/Purifiers
- Day Tank

**Normal Parameters:**
- **Supply Pressure:** 6-7 bar
- **Temperature:** 120-140°C (HFO) / 40°C (MDO)
- **Flow Rate:** 100-120 L/min

---

### 5. Diesel Generators

**Purpose:** Provide electrical power for ship services

**Configuration:** 3 x 750 kW generators

**Normal Operation:**
- **Voltage:** 440V AC
- **Frequency:** 60 Hz
- **Load Sharing:** Automatic distribution among running generators
- **Base Ship Load:** 450 kW

**Load Distribution Examples:**
- 1 Generator Running: 60% load (450 kW)
- 2 Generators Running: 30% each (225 kW each)
- 3 Generators Running: 20% each (150 kW each)

---

## Parameters Reference

### Main Engine Parameters

| Parameter | Normal Range | Caution | Warning | Critical |
|-----------|--------------|---------|---------|----------|
| **RPM** | 80-90 | 95-100 | 100-110 | >110 |
| **Load** | 60-80% | 80-90% | 90-95% | >95% |
| **Cylinder Temp** | 380-450°C | 450-480°C | 480-520°C | >520°C |
| **Exhaust Temp** | 320-380°C | 380-420°C | 420-450°C | >450°C |
| **Scavenge Air Pressure** | 2.5-3.0 bar | 2.0-2.5 | 1.5-2.0 | <1.5 |

### Lube Oil Parameters

| Parameter | Normal | Caution | Warning | Critical |
|-----------|--------|---------|---------|----------|
| **Pressure** | 3.5-4.0 bar | 3.0-3.5 | 2.5-3.0 | <2.5 |
| **Temperature** | 45-55°C | 55-60°C | 60-65°C | >65°C |
| **Flow Rate** | 220-250 L/min | 200-220 | 180-200 | <180 |

### Cooling Water Parameters

| Parameter | Normal | Caution | Warning | Critical |
|-----------|--------|---------|---------|----------|
| **HT Outlet Temp** | 75-85°C | 85-88°C | 88-92°C | >92°C |
| **LT Outlet Temp** | 35-45°C | 45-50°C | 50-55°C | >55°C |
| **Flow Rate** | 170-200 m³/h | 150-170 | 130-150 | <130 |

---

## Safety Interlocks

### What are Interlocks?

**Interlocks** are automatic safety systems that prevent equipment from starting or force it to stop if unsafe conditions exist. They protect equipment and personnel.

### Main Engine Interlocks

The main engine **CANNOT START** unless all these conditions are met:

#### 1. Lube Oil Pressure Interlock
- **Condition:** Lube oil pressure must be ≥ 2.5 bar
- **Reason:** Insufficient lubrication causes bearing damage
- **Action Required:** Start lube oil pump and wait for pressure to build

#### 2. Cooling Water Interlock
- **Condition:** Both HT and LT cooling pumps must be running
- **Reason:** Engine overheats without cooling
- **Action Required:** Start both cooling pumps

#### 3. Starting Air Interlock
- **Condition:** Starting air pressure must be ≥ 25 bar
- **Reason:** Insufficient air cannot turn engine
- **Action Required:** Run air compressor to build pressure

#### 4. Turning Gear Interlock
- **Condition:** Turning gear must be disengaged
- **Reason:** Turning gear cannot handle engine power
- **Action Required:** Disengage turning gear

#### 5. Fuel Oil Interlock
- **Condition:** Fuel oil pump must be running
- **Reason:** Engine needs fuel to run
- **Action Required:** Start fuel oil pump

---

## Operating Procedures

### Main Engine Startup Sequence

**IMPORTANT:** Follow this sequence exactly. Skipping steps can damage equipment.

#### Pre-Start Checks (5 minutes)
1. Verify all equipment in "AUTO" mode
2. Check lube oil sump level
3. Check cooling water expansion tank level
4. Check fuel oil day tank level
5. Verify no alarms present

#### Startup Sequence (10 minutes)

**Step 1: Start Lube Oil Pump**
- Click START on Lube Oil Pump
- Wait for pressure to reach 3.8 bar (takes ~30 seconds)
- Verify green "RUNNING" status

**Step 2: Start Cooling Water Pumps**
- Click START on HT Cooling Pump
- Wait for flow to stabilize (~20 seconds)
- Click START on LT Cooling Pump
- Wait for flow to stabilize (~20 seconds)

**Step 3: Start Fuel Oil Pump**
- Click START on Fuel Oil Pump
- Wait for pressure to reach 6.5 bar (~25 seconds)
- Verify fuel temperature is correct

**Step 4: Verify Starting Air**
- Check starting air pressure ≥ 25 bar
- If low, start air compressor

**Step 5: Start Main Engine**
- Click START on Main Engine
- Engine will crank for 5-10 seconds
- RPM will gradually increase to 85 RPM (~2 minutes)
- Load will build to 75% (~2 minutes)
- Monitor all parameters

**Step 6: Monitor Operation**
- Watch cylinder temperatures stabilize
- Verify lube oil pressure remains stable
- Check cooling water temperatures
- Confirm no alarms

---

### Main Engine Shutdown Sequence

#### Normal Shutdown (15 minutes)

**Step 1: Reduce Load**
- Gradually reduce engine load to 20%
- Allow 5 minutes for cooling

**Step 2: Stop Main Engine**
- Click STOP on Main Engine
- RPM will decrease to zero (~1 minute)
- Keep auxiliary systems running

**Step 3: Cool Down Period**
- Keep lube oil pump running for 10 minutes
- Keep cooling pumps running for 10 minutes
- This prevents thermal shock

**Step 4: Stop Auxiliary Systems**
- Stop Fuel Oil Pump
- Stop Cooling Pumps (HT then LT)
- Stop Lube Oil Pump last

#### Emergency Shutdown

**Use EMERGENCY STOP button ONLY in emergencies:**
- Fire
- Severe vibration
- Loss of lube oil pressure
- Excessive temperature
- Personnel safety

**Effect:** Stops ALL equipment immediately (no cool-down)

---

## Troubleshooting

### Main Engine Won't Start

**Symptom:** Clicking START shows interlock warnings

**Solutions:**

| Interlock Message | Cause | Solution |
|-------------------|-------|----------|
| "Lube oil pressure too low" | Pump not running or pressure < 2.5 bar | Start lube oil pump, wait 30 seconds |
| "Cooling pumps not running" | HT or LT pump stopped | Start both cooling pumps |
| "Starting air pressure low" | Pressure < 25 bar | Run air compressor |
| "Fuel oil pump not running" | Pump stopped | Start fuel oil pump |

### Lube Oil Pressure Drops During Operation

**Possible Causes:**
1. **Pump failure** → Switch to standby pump
2. **Filter clogged** → Change filter
3. **Oil leak** → Check piping, stop engine if severe
4. **Low oil level** → Add oil to sump

**Immediate Action:** If pressure < 2.5 bar, STOP ENGINE immediately

### High Cylinder Temperature

**Possible Causes:**
1. **Fuel injection timing incorrect** → Adjust timing
2. **Cooling water flow low** → Check pump, clean coolers
3. **Fuel quality poor** → Switch to better fuel
4. **Exhaust valve leaking** → Inspect and repair

**Immediate Action:** If temp > 520°C, reduce load or stop engine

---

## Marine Terminology Glossary

### Engine Components

**Bar** - Unit of pressure (1 bar ≈ 14.5 PSI ≈ 100 kPa)

**Bore** - Cylinder diameter

**Compression Ratio** - Ratio of cylinder volume at bottom vs. top of stroke

**Crankcase** - Housing containing crankshaft and bearings

**Crosshead** - Connection between piston rod and connecting rod (two-stroke engines)

**Cylinder Liner** - Replaceable sleeve inside cylinder

**Dead Center:**
- **Top Dead Center (TDC)** - Piston at highest point
- **Bottom Dead Center (BDC)** - Piston at lowest point

**Fuel Injector** - Device that sprays fuel into cylinder

**Piston Crown** - Top surface of piston exposed to combustion

**Piston Rings:**
- **Compression Rings** - Seal combustion gases
- **Oil Rings** - Control lubrication

**Scavenge Air** - Fresh air pushed into cylinder to remove exhaust gases

**Stroke** - Distance piston travels from TDC to BDC

**Turbocharger** - Exhaust-driven air compressor

### Systems & Parameters

**Auxiliary Engine** - Diesel generator providing electrical power

**Bunker** - Ship's fuel storage

**Day Tank** - Daily fuel supply tank

**Expansion Tank** - Cooling system reservoir allowing for thermal expansion

**Heat Exchanger** - Device transferring heat between fluids

**MCR (Maximum Continuous Rating)** - Maximum power engine can produce continuously

**Purifier** - Centrifugal separator removing water and solids from fuel/oil

**RPM (Revolutions Per Minute)** - Engine rotational speed

**Scavenge Fire** - Fire in scavenge air spaces (serious emergency)

**Sump** - Oil collection reservoir

**Viscosity** - Oil thickness/resistance to flow

### Marine Operations

**Ahead** - Forward direction

**Astern** - Reverse direction

**Ballast** - Water carried for ship stability

**Bunker** - Refuel the ship

**Dead Slow** - Minimum controllable speed

**Full Away** - Maximum speed

**Maneuvering** - Operating in restricted waters (harbor, canal)

**Sea Speed** - Normal cruising speed in open water

**Standby** - Ready for immediate use

**UMS (Unmanned Machinery Space)** - Engine room operating without continuous manning

---

## Quick Reference Cards

### Normal Operating Values

```
MAIN ENGINE
├─ RPM: 85
├─ Load: 75%
├─ Power: 7,100 kW
└─ Fuel Consumption: 1,125 kg/h

LUBE OIL
├─ Pressure: 3.8 bar
├─ Temperature: 50°C
└─ Flow: 240 L/min

COOLING WATER
├─ HT Outlet: 82°C
├─ LT Outlet: 40°C
└─ Flow: 185 m³/h

GENERATORS
├─ Running: 2 units
├─ Load: 30% each
└─ Total Output: 450 kW
```

### Emergency Contacts

**Engine Room Emergency:** Use EMERGENCY STOP button

**For Training/Questions:** Consult this manual or instructor

---

## Appendix: System Diagrams

### Lube Oil System Flow
```
Sump Tank → Pump → Filter → Cooler → Engine → Return to Sump
```

### Cooling Water Flow
```
HT Circuit: Pump → Engine (Cylinders/Heads) → Cooler → Expansion Tank → Pump
LT Circuit: Pump → Lube Oil Cooler → Charge Air Cooler → Seawater Cooler → Pump
```

### Fuel Oil System Flow
```
Bunker Tank → Transfer Pump → Purifier → Day Tank → Service Pump → Heater → Filter → Engine
```

---

**Document Version:** 1.0  
**Last Updated:** December 2025  
**For Educational Use Only**
