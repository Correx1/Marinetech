export interface EngineAudioSnapshot {
  enabled: boolean;
  paused: boolean;
  volume: number;
  rpm: number;
  load: number;
  turboRpm: number;
  mainEngineStatus: string;
  runningGenerators: number;
  startingGenerators: number;
  runningOilPumps: number;
  runningWaterPumps: number;
  purifierRpm: number;
  purifierRunning: boolean;
  desludging: boolean;
  turningGearRunning: boolean;
  airCompressorRunning: boolean;
  firePumpRunning: boolean;
  blowThroughActive: boolean;
  co2Discharging: boolean;
  scavengeFire: boolean;
  turboSurge: boolean;
  cyl3Fault: boolean;
  exhaustValveLeak: boolean;
  bearingOverheat: boolean;
  fuelRackHunting: boolean;
  fuelStarving: boolean;
  jacketBoiling: boolean;
  startingAirLeak: boolean;
  lowLubePressure: boolean;
  seaState: 'calm' | 'moderate' | 'heavy';
  fuelGrade: 'MGO' | 'VLSFO' | 'HFO';
}

interface ContinuousNodes {
  masterGain: GainNode;
  // Layer 1: Main Engine 2-stroke throb + 6-cyl LFO + Fuel Starvation sputter + Cyl #3 knock
  meOsc1: OscillatorNode;
  meOsc2: OscillatorNode;
  meFilter: BiquadFilterNode;
  meLayerGain: GainNode;
  meChugLfo: OscillatorNode;
  meChugLfoGain: GainNode;
  sputterLfo: OscillatorNode;
  sputterLfoGain: GainNode;
  knockOsc: OscillatorNode;
  knockFilter: BiquadFilterNode;
  knockGain: GainNode;
  knockLfo: OscillatorNode;
  knockLfoGain: GainNode;
  // Layer 2: Turbocharger spool whine + surge LFO
  turboOsc: OscillatorNode;
  turboHarmonic: OscillatorNode;
  turboFilter: BiquadFilterNode;
  turboGain: GainNode;
  surgeLfo: OscillatorNode;
  surgeFilterGain: GainNode;
  surgeAmpGain: GainNode;
  // Layer 3: 1500 RPM Diesel Generators (laptop-audible fundamental + combustion pulse + 60Hz hum)
  genOsc1: OscillatorNode;
  genOsc2: OscillatorNode;
  genOsc3: OscillatorNode;
  genFilter: BiquadFilterNode;
  genLfo: OscillatorNode;
  genLfoGain: GainNode;
  genGain: GainNode;
  // Layer 4: Auxiliary Oil Gear Pumps + Centrifugal Water Pumps + Fire Pump + HFO Purifier
  oilPumpOsc1: OscillatorNode;
  oilPumpOsc2: OscillatorNode;
  oilPumpFilter: BiquadFilterNode;
  oilPumpGain: GainNode;
  waterPumpOsc: OscillatorNode;
  waterPumpGain: GainNode;
  firePumpOsc: OscillatorNode;
  firePumpGain: GainNode;
  purifierOsc: OscillatorNode;
  purifierHarmonic: OscillatorNode;
  purifierFilter: BiquadFilterNode;
  purifierGain: GainNode;
  // Layer 5: Turning gear whir + Reciprocating Starting Air Compressor clatter
  tgOsc: OscillatorNode;
  tgLfo: OscillatorNode;
  tgLfoGain: GainNode;
  tgGain: GainNode;
  compOsc: OscillatorNode;
  compOsc2: OscillatorNode;
  compLfo: OscillatorNode;
  compLfoGain: GainNode;
  compGain: GainNode;
  // Layer 6: Metallic Dry Bearing / OMD whine
  bearingOsc: OscillatorNode;
  bearingFilter: BiquadFilterNode;
  bearingGain: GainNode;
  // Layer 7: Looping Noise Buffer -> Air / Water Rush / Steam Boiling / Valve Blow-By / Fire / CO2
  noiseSource: AudioBufferSourceNode;
  airFilter: BiquadFilterNode;
  airGain: GainNode;
  waterNoiseFilter: BiquadFilterNode;
  waterNoiseGain: GainNode;
  steamFilter: BiquadFilterNode;
  steamGain: GainNode;
  valveFilter: BiquadFilterNode;
  valveLfo: OscillatorNode;
  valveLfoGain: GainNode;
  valveGain: GainNode;
  fireFilter: BiquadFilterNode;
  fireLfo: OscillatorNode;
  fireLfoGain: GainNode;
  fireGain: GainNode;
  co2Filter: BiquadFilterNode;
  co2Gain: GainNode;
}

class MaritimeAudioEngine {
  private ctx: AudioContext | null = null;
  private nodes: ContinuousNodes | null = null;
  private userUnlocked = false;
  private lastSnapshot: EngineAudioSnapshot | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && this.userUnlocked) {
      this.ctx.resume().catch(() => {
        // Ignore resume failure
      });
    }
    return this.ctx;
  }

  unlock() {
    this.userUnlocked = true;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.lastSnapshot) {
            this.updateEngineRoomSound(this.lastSnapshot);
          }
        })
        .catch(() => {
          // Ignore browser autoplay block
        });
    } else if (this.lastSnapshot) {
      this.updateEngineRoomSound(this.lastSnapshot);
    }
  }

  private ensureContinuousGraph(ctx: AudioContext): ContinuousNodes | null {
    if (this.nodes) return this.nodes;

    try {
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0, now);
      masterGain.connect(ctx.destination);

      // --- Layer 1: Main Engine Low-Speed Diesel Throb ---
      const meFilter = ctx.createBiquadFilter();
      meFilter.type = 'lowpass';
      meFilter.frequency.setValueAtTime(120, now);
      meFilter.Q.setValueAtTime(1.4, now);

      const meLayerGain = ctx.createGain();
      meLayerGain.gain.setValueAtTime(0, now);

      const meOsc1 = ctx.createOscillator();
      meOsc1.type = 'sawtooth';
      meOsc1.frequency.setValueAtTime(34, now);

      const meOsc2 = ctx.createOscillator();
      meOsc2.type = 'triangle';
      meOsc2.frequency.setValueAtTime(68, now);

      const meChugLfo = ctx.createOscillator();
      meChugLfo.type = 'sine';
      meChugLfo.frequency.setValueAtTime(8.5, now);

      const meChugLfoGain = ctx.createGain();
      meChugLfoGain.gain.setValueAtTime(0, now);

      const sputterLfo = ctx.createOscillator();
      sputterLfo.type = 'square';
      sputterLfo.frequency.setValueAtTime(6.5, now);

      const sputterLfoGain = ctx.createGain();
      sputterLfoGain.gain.setValueAtTime(0, now);

      meOsc1.connect(meFilter);
      meOsc2.connect(meFilter);
      meFilter.connect(meLayerGain);
      meChugLfo.connect(meChugLfoGain);
      meChugLfoGain.connect(meLayerGain.gain);
      sputterLfo.connect(sputterLfoGain);
      sputterLfoGain.connect(meLayerGain.gain);
      meLayerGain.connect(masterGain);

      // Cylinder #3 Metallic Knock
      const knockOsc = ctx.createOscillator();
      knockOsc.type = 'sawtooth';
      knockOsc.frequency.setValueAtTime(520, now);

      const knockFilter = ctx.createBiquadFilter();
      knockFilter.type = 'bandpass';
      knockFilter.frequency.setValueAtTime(560, now);
      knockFilter.Q.setValueAtTime(4.5, now);

      const knockGain = ctx.createGain();
      knockGain.gain.setValueAtTime(0, now);

      const knockLfo = ctx.createOscillator();
      knockLfo.type = 'square';
      knockLfo.frequency.setValueAtTime(1.4, now);

      const knockLfoGain = ctx.createGain();
      knockLfoGain.gain.setValueAtTime(0, now);

      knockOsc.connect(knockFilter);
      knockFilter.connect(knockGain);
      knockLfo.connect(knockLfoGain);
      knockLfoGain.connect(knockGain.gain);
      knockGain.connect(masterGain);

      // --- Layer 2: Turbocharger Spool Whine & Surge ---
      const turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.setValueAtTime(480, now);

      const turboHarmonic = ctx.createOscillator();
      turboHarmonic.type = 'triangle';
      turboHarmonic.frequency.setValueAtTime(960, now);

      const turboFilter = ctx.createBiquadFilter();
      turboFilter.type = 'bandpass';
      turboFilter.frequency.setValueAtTime(900, now);
      turboFilter.Q.setValueAtTime(3.2, now);

      const turboGain = ctx.createGain();
      turboGain.gain.setValueAtTime(0, now);

      const surgeLfo = ctx.createOscillator();
      surgeLfo.type = 'sine';
      surgeLfo.frequency.setValueAtTime(2.2, now);

      const surgeFilterGain = ctx.createGain();
      surgeFilterGain.gain.setValueAtTime(0, now);

      const surgeAmpGain = ctx.createGain();
      surgeAmpGain.gain.setValueAtTime(0, now);

      turboOsc.connect(turboFilter);
      turboHarmonic.connect(turboFilter);
      turboFilter.connect(turboGain);
      surgeLfo.connect(surgeFilterGain);
      surgeFilterGain.connect(turboFilter.frequency);
      surgeLfo.connect(surgeAmpGain);
      surgeAmpGain.connect(turboGain.gain);
      turboGain.connect(masterGain);

      // --- Layer 3: 1500 RPM 4-Stroke Diesel Generators + 440V Alternator Hum ---
      const genOsc1 = ctx.createOscillator();
      genOsc1.type = 'sawtooth';
      genOsc1.frequency.setValueAtTime(75, now);

      const genOsc2 = ctx.createOscillator();
      genOsc2.type = 'triangle';
      genOsc2.frequency.setValueAtTime(150, now);

      const genOsc3 = ctx.createOscillator();
      genOsc3.type = 'sine';
      genOsc3.frequency.setValueAtTime(225, now);

      const genFilter = ctx.createBiquadFilter();
      genFilter.type = 'lowpass';
      genFilter.frequency.setValueAtTime(520, now);
      genFilter.Q.setValueAtTime(1.2, now);

      const genLfo = ctx.createOscillator();
      genLfo.type = 'sine';
      genLfo.frequency.setValueAtTime(12.5, now);

      const genLfoGain = ctx.createGain();
      genLfoGain.gain.setValueAtTime(0, now);

      const genGain = ctx.createGain();
      genGain.gain.setValueAtTime(0, now);

      genOsc1.connect(genFilter);
      genOsc2.connect(genFilter);
      genOsc3.connect(genFilter);
      genFilter.connect(genGain);
      genLfo.connect(genLfoGain);
      genLfoGain.connect(genGain.gain);
      genGain.connect(masterGain);

      // --- Layer 4: Oil Gear Pumps, Centrifugal Water Pumps, Fire Pump & HFO Purifier ---
      const oilPumpOsc1 = ctx.createOscillator();
      oilPumpOsc1.type = 'sawtooth';
      oilPumpOsc1.frequency.setValueAtTime(225, now);

      const oilPumpOsc2 = ctx.createOscillator();
      oilPumpOsc2.type = 'triangle';
      oilPumpOsc2.frequency.setValueAtTime(450, now);

      const oilPumpFilter = ctx.createBiquadFilter();
      oilPumpFilter.type = 'bandpass';
      oilPumpFilter.frequency.setValueAtTime(540, now);
      oilPumpFilter.Q.setValueAtTime(1.6, now);

      const oilPumpGain = ctx.createGain();
      oilPumpGain.gain.setValueAtTime(0, now);

      oilPumpOsc1.connect(oilPumpFilter);
      oilPumpOsc2.connect(oilPumpFilter);
      oilPumpFilter.connect(oilPumpGain);
      oilPumpGain.connect(masterGain);

      const waterPumpOsc = ctx.createOscillator();
      waterPumpOsc.type = 'triangle';
      waterPumpOsc.frequency.setValueAtTime(175, now);

      const waterPumpGain = ctx.createGain();
      waterPumpGain.gain.setValueAtTime(0, now);

      waterPumpOsc.connect(waterPumpGain);
      waterPumpGain.connect(masterGain);

      const firePumpOsc = ctx.createOscillator();
      firePumpOsc.type = 'triangle';
      firePumpOsc.frequency.setValueAtTime(260, now);

      const firePumpGain = ctx.createGain();
      firePumpGain.gain.setValueAtTime(0, now);

      firePumpOsc.connect(firePumpGain);
      firePumpGain.connect(masterGain);

      const purifierOsc = ctx.createOscillator();
      purifierOsc.type = 'sine';
      purifierOsc.frequency.setValueAtTime(320, now);

      const purifierHarmonic = ctx.createOscillator();
      purifierHarmonic.type = 'triangle';
      purifierHarmonic.frequency.setValueAtTime(640, now);

      const purifierFilter = ctx.createBiquadFilter();
      purifierFilter.type = 'bandpass';
      purifierFilter.frequency.setValueAtTime(650, now);
      purifierFilter.Q.setValueAtTime(2.6, now);

      const purifierGain = ctx.createGain();
      purifierGain.gain.setValueAtTime(0, now);

      purifierOsc.connect(purifierFilter);
      purifierHarmonic.connect(purifierFilter);
      purifierFilter.connect(purifierGain);
      purifierGain.connect(masterGain);

      // --- Layer 5: Turning Gear Whir & Reciprocating Air Compressor Clatter ---
      const tgOsc = ctx.createOscillator();
      tgOsc.type = 'triangle';
      tgOsc.frequency.setValueAtTime(135, now);

      const tgLfo = ctx.createOscillator();
      tgLfo.type = 'sine';
      tgLfo.frequency.setValueAtTime(3.2, now);

      const tgLfoGain = ctx.createGain();
      tgLfoGain.gain.setValueAtTime(0, now);

      const tgGain = ctx.createGain();
      tgGain.gain.setValueAtTime(0, now);

      tgOsc.connect(tgGain);
      tgLfo.connect(tgLfoGain);
      tgLfoGain.connect(tgOsc.frequency);
      tgGain.connect(masterGain);

      const compOsc = ctx.createOscillator();
      compOsc.type = 'triangle';
      compOsc.frequency.setValueAtTime(115, now);

      const compOsc2 = ctx.createOscillator();
      compOsc2.type = 'sawtooth';
      compOsc2.frequency.setValueAtTime(230, now);

      const compLfo = ctx.createOscillator();
      compLfo.type = 'square';
      compLfo.frequency.setValueAtTime(8.5, now);

      const compLfoGain = ctx.createGain();
      compLfoGain.gain.setValueAtTime(0, now);

      const compGain = ctx.createGain();
      compGain.gain.setValueAtTime(0, now);

      compOsc.connect(compGain);
      compOsc2.connect(compGain);
      compLfo.connect(compLfoGain);
      compLfoGain.connect(compGain.gain);
      compGain.connect(masterGain);

      // --- Layer 6: Metallic Dry Bearing / OMD Whine ---
      const bearingOsc = ctx.createOscillator();
      bearingOsc.type = 'sawtooth';
      bearingOsc.frequency.setValueAtTime(1420, now);

      const bearingFilter = ctx.createBiquadFilter();
      bearingFilter.type = 'bandpass';
      bearingFilter.frequency.setValueAtTime(1420, now);
      bearingFilter.Q.setValueAtTime(6.0, now);

      const bearingGain = ctx.createGain();
      bearingGain.gain.setValueAtTime(0, now);

      bearingOsc.connect(bearingFilter);
      bearingFilter.connect(bearingGain);
      bearingGain.connect(masterGain);

      // --- Layer 7: Looping Noise Buffer (Air, Water Rush, Steam Boiling, Valve Blow-By, Fire, CO2) ---
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        output[i] = Math.random() * 2 - 1;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(1600, now);
      airFilter.Q.setValueAtTime(1.4, now);
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0, now);

      const waterNoiseFilter = ctx.createBiquadFilter();
      waterNoiseFilter.type = 'bandpass';
      waterNoiseFilter.frequency.setValueAtTime(780, now);
      waterNoiseFilter.Q.setValueAtTime(1.2, now);
      const waterNoiseGain = ctx.createGain();
      waterNoiseGain.gain.setValueAtTime(0, now);

      const steamFilter = ctx.createBiquadFilter();
      steamFilter.type = 'bandpass';
      steamFilter.frequency.setValueAtTime(3800, now);
      steamFilter.Q.setValueAtTime(1.8, now);
      const steamGain = ctx.createGain();
      steamGain.gain.setValueAtTime(0, now);

      const valveFilter = ctx.createBiquadFilter();
      valveFilter.type = 'bandpass';
      valveFilter.frequency.setValueAtTime(2200, now);
      valveFilter.Q.setValueAtTime(2.5, now);
      const valveLfo = ctx.createOscillator();
      valveLfo.type = 'square';
      valveLfo.frequency.setValueAtTime(1.4, now);
      const valveLfoGain = ctx.createGain();
      valveLfoGain.gain.setValueAtTime(0, now);
      const valveGain = ctx.createGain();
      valveGain.gain.setValueAtTime(0, now);

      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'bandpass';
      fireFilter.frequency.setValueAtTime(240, now);
      fireFilter.Q.setValueAtTime(1.1, now);
      const fireLfo = ctx.createOscillator();
      fireLfo.type = 'sine';
      fireLfo.frequency.setValueAtTime(4.5, now);
      const fireLfoGain = ctx.createGain();
      fireLfoGain.gain.setValueAtTime(0, now);
      const fireGain = ctx.createGain();
      fireGain.gain.setValueAtTime(0, now);

      const co2Filter = ctx.createBiquadFilter();
      co2Filter.type = 'bandpass';
      co2Filter.frequency.setValueAtTime(920, now);
      co2Filter.Q.setValueAtTime(0.9, now);
      const co2Gain = ctx.createGain();
      co2Gain.gain.setValueAtTime(0, now);

      noiseSource.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(masterGain);

      noiseSource.connect(waterNoiseFilter);
      waterNoiseFilter.connect(waterNoiseGain);
      waterNoiseGain.connect(masterGain);

      noiseSource.connect(steamFilter);
      steamFilter.connect(steamGain);
      steamGain.connect(masterGain);

      noiseSource.connect(valveFilter);
      valveFilter.connect(valveGain);
      valveLfo.connect(valveLfoGain);
      valveLfoGain.connect(valveGain.gain);
      valveGain.connect(masterGain);

      noiseSource.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireLfo.connect(fireLfoGain);
      fireLfoGain.connect(fireFilter.frequency);
      fireGain.connect(masterGain);

      noiseSource.connect(co2Filter);
      co2Filter.connect(co2Gain);
      co2Gain.connect(masterGain);

      // Start all continuous oscillators & buffer loop
      meOsc1.start(now);
      meOsc2.start(now);
      meChugLfo.start(now);
      sputterLfo.start(now);
      knockOsc.start(now);
      knockLfo.start(now);
      turboOsc.start(now);
      turboHarmonic.start(now);
      surgeLfo.start(now);
      genOsc1.start(now);
      genOsc2.start(now);
      genOsc3.start(now);
      genLfo.start(now);
      oilPumpOsc1.start(now);
      oilPumpOsc2.start(now);
      waterPumpOsc.start(now);
      firePumpOsc.start(now);
      purifierOsc.start(now);
      purifierHarmonic.start(now);
      tgOsc.start(now);
      tgLfo.start(now);
      compOsc.start(now);
      compOsc2.start(now);
      compLfo.start(now);
      bearingOsc.start(now);
      noiseSource.start(now);
      valveLfo.start(now);
      fireLfo.start(now);

      this.nodes = {
        masterGain,
        meOsc1,
        meOsc2,
        meFilter,
        meLayerGain,
        meChugLfo,
        meChugLfoGain,
        sputterLfo,
        sputterLfoGain,
        knockOsc,
        knockFilter,
        knockGain,
        knockLfo,
        knockLfoGain,
        turboOsc,
        turboHarmonic,
        turboFilter,
        turboGain,
        surgeLfo,
        surgeFilterGain,
        surgeAmpGain,
        genOsc1,
        genOsc2,
        genOsc3,
        genFilter,
        genLfo,
        genLfoGain,
        genGain,
        oilPumpOsc1,
        oilPumpOsc2,
        oilPumpFilter,
        oilPumpGain,
        waterPumpOsc,
        waterPumpGain,
        firePumpOsc,
        firePumpGain,
        purifierOsc,
        purifierHarmonic,
        purifierFilter,
        purifierGain,
        tgOsc,
        tgLfo,
        tgLfoGain,
        tgGain,
        compOsc,
        compOsc2,
        compLfo,
        compLfoGain,
        compGain,
        bearingOsc,
        bearingFilter,
        bearingGain,
        noiseSource,
        airFilter,
        airGain,
        waterNoiseFilter,
        waterNoiseGain,
        steamFilter,
        steamGain,
        valveFilter,
        valveLfo,
        valveLfoGain,
        valveGain,
        fireFilter,
        fireLfo,
        fireLfoGain,
        fireGain,
        co2Filter,
        co2Gain,
      };
      return this.nodes;
    } catch {
      return null;
    }
  }

  updateEngineRoomSound(snapshot: EngineAudioSnapshot) {
    this.lastSnapshot = snapshot;

    const ctx = this.getContext();
    if (!ctx) return;

    if (!this.userUnlocked && ctx.state !== 'running') {
      return;
    }

    const nodes = this.ensureContinuousGraph(ctx);
    if (!nodes) return;

    try {
      const now = ctx.currentTime;
      const tau = 0.08;

      const active = snapshot.enabled && !snapshot.paused && snapshot.volume > 0;
      const masterTarget = active ? Math.min(0.75, snapshot.volume * 0.65) : 0;
      nodes.masterGain.gain.setTargetAtTime(masterTarget, now, tau);

      if (!active) {
        return;
      }

      // 1. Main Engine Throb
      const meActive = snapshot.rpm > 0.5 || snapshot.mainEngineStatus === 'running';
      const seaHeavyBoost =
        snapshot.seaState === 'heavy' ? 1.28 : snapshot.seaState === 'moderate' ? 1.12 : 1.0;
      const fuelTimbre = snapshot.fuelGrade === 'HFO' ? 0.85 : snapshot.fuelGrade === 'VLSFO' ? 0.93 : 1.0;
      const fundamental = 34 + snapshot.rpm * 0.48;

      nodes.meOsc1.frequency.setTargetAtTime(fundamental, now, tau);
      nodes.meOsc2.frequency.setTargetAtTime(fundamental * 2, now, tau);

      const loadFactor = Math.min(1, snapshot.load / 100);
      const baseCutoff =
        (110 + loadFactor * 220) * fuelTimbre +
        (snapshot.lowLubePressure ? 180 : 0) +
        (snapshot.fuelRackHunting ? 45 : 0);
      nodes.meFilter.frequency.setTargetAtTime(baseCutoff, now, tau);

      const chugHz = Math.max(1.5, snapshot.rpm / 10);
      nodes.meChugLfo.frequency.setTargetAtTime(chugHz, now, tau);
      const meGain = meActive ? Math.min(0.45, (0.15 + loadFactor * 0.22) * seaHeavyBoost) : 0;
      nodes.meLayerGain.gain.setTargetAtTime(meGain, now, tau);
      nodes.meChugLfoGain.gain.setTargetAtTime(meActive ? meGain * 0.26 : 0, now, tau);
      nodes.sputterLfoGain.gain.setTargetAtTime(
        meActive && snapshot.fuelStarving ? meGain * 0.45 : 0,
        now,
        tau
      );

      // Cylinder #3 Fault Knock
      const knockActive = meActive && snapshot.cyl3Fault && snapshot.rpm > 10;
      nodes.knockLfo.frequency.setTargetAtTime(Math.max(0.5, snapshot.rpm / 60), now, tau);
      nodes.knockGain.gain.setTargetAtTime(knockActive ? 0.08 : 0, now, tau);
      nodes.knockLfoGain.gain.setTargetAtTime(knockActive ? 0.075 : 0, now, tau);

      // 2. Turbocharger Spool Whine + Surge
      const tcActive = snapshot.turboRpm > 50;
      const tcFreq = 420 + Math.min(1, snapshot.turboRpm / 21000) * 1450;
      nodes.turboOsc.frequency.setTargetAtTime(tcFreq, now, tau);
      nodes.turboHarmonic.frequency.setTargetAtTime(tcFreq * 1.5, now, tau);
      nodes.turboFilter.frequency.setTargetAtTime(Math.max(500, tcFreq * 1.15), now, tau);

      const tcBaseGain = tcActive ? 0.02 + Math.min(1, snapshot.turboRpm / 21000) * 0.07 : 0;
      const surging = tcActive && snapshot.turboSurge && snapshot.load > 48 && snapshot.rpm > 15;
      nodes.turboGain.gain.setTargetAtTime(tcBaseGain, now, tau);
      nodes.surgeFilterGain.gain.setTargetAtTime(surging ? 420 : 0, now, tau);
      nodes.surgeAmpGain.gain.setTargetAtTime(surging ? tcBaseGain * 0.85 : 0, now, tau);

      // 3. 1500 RPM 4-Stroke Diesel Generators (audible immediately on Start & Running!)
      const activeGens = snapshot.runningGenerators + snapshot.startingGenerators;
      const genOnlyStarting = snapshot.runningGenerators === 0 && snapshot.startingGenerators > 0;
      const genBaseHz = genOnlyStarting ? 56 : 75;
      nodes.genOsc1.frequency.setTargetAtTime(genBaseHz, now, 0.14);
      nodes.genOsc2.frequency.setTargetAtTime(genBaseHz * 2, now, 0.14);
      nodes.genOsc3.frequency.setTargetAtTime(genBaseHz * 3, now, 0.14);
      nodes.genLfo.frequency.setTargetAtTime(genOnlyStarting ? 9 : 12.5, now, 0.14);

      const genLevel =
        activeGens > 0
          ? Math.min(0.28, (genOnlyStarting ? 0.12 : 0.16) + (activeGens - 1) * 0.05)
          : 0;
      nodes.genGain.gain.setTargetAtTime(genLevel, now, tau);
      nodes.genLfoGain.gain.setTargetAtTime(activeGens > 0 ? genLevel * 0.22 : 0, now, tau);

      // 4. Auxiliary Oil Gear Pumps + Centrifugal Water Pumps + Fire Pump + HFO Purifier
      const oilLevel =
        snapshot.runningOilPumps > 0
          ? Math.min(0.14, 0.075 + (snapshot.runningOilPumps - 1) * 0.022)
          : 0;
      nodes.oilPumpGain.gain.setTargetAtTime(oilLevel, now, tau);

      const waterLevel =
        snapshot.runningWaterPumps > 0
          ? Math.min(0.13, 0.07 + (snapshot.runningWaterPumps - 1) * 0.02)
          : 0;
      nodes.waterPumpGain.gain.setTargetAtTime(waterLevel, now, tau);
      nodes.waterNoiseGain.gain.setTargetAtTime(
        snapshot.runningWaterPumps > 0 || snapshot.firePumpRunning ? 0.045 : 0,
        now,
        tau
      );

      nodes.firePumpGain.gain.setTargetAtTime(snapshot.firePumpRunning ? 0.095 : 0, now, tau);

      const purActive = snapshot.purifierRunning || snapshot.purifierRpm > 80;
      const purHz = 280 + Math.min(1, snapshot.purifierRpm / 7200) * 580;
      nodes.purifierOsc.frequency.setTargetAtTime(purHz, now, tau);
      nodes.purifierHarmonic.frequency.setTargetAtTime(purHz * 2, now, tau);
      nodes.purifierFilter.frequency.setTargetAtTime(purHz * 1.15, now, tau);
      const purGain = purActive
        ? snapshot.desludging
          ? 0.045
          : 0.03 + Math.min(1, snapshot.purifierRpm / 7200) * 0.07
        : 0;
      nodes.purifierGain.gain.setTargetAtTime(purGain, now, tau);

      // 5. Turning Gear Whir & Reciprocating Starting Air Compressor Clatter
      const tgActive = snapshot.turningGearRunning;
      nodes.tgGain.gain.setTargetAtTime(tgActive ? 0.09 : 0, now, tau);
      nodes.tgLfoGain.gain.setTargetAtTime(tgActive ? 12 : 0, now, tau);

      const compActive = snapshot.airCompressorRunning;
      nodes.compGain.gain.setTargetAtTime(compActive ? 0.135 : 0, now, tau);
      nodes.compLfoGain.gain.setTargetAtTime(compActive ? 0.095 : 0, now, tau);

      // 6. Dry Bearing / OMD Metallic Screech
      const bearingWhine = meActive && snapshot.bearingOverheat && snapshot.rpm > 5;
      nodes.bearingGain.gain.setTargetAtTime(bearingWhine ? 0.055 : 0, now, tau);

      // 7. Air Blast / Steam Boiling / Exhaust Valve Blow-By / Scavenge Fire / CO2 Discharge
      const crankingAir = snapshot.mainEngineStatus === 'starting' || snapshot.blowThroughActive;
      const airFreq = crankingAir ? 1600 : 3100;
      const airLevel = crankingAir ? 0.2 : snapshot.startingAirLeak ? 0.065 : 0;
      nodes.airFilter.frequency.setTargetAtTime(airFreq, now, tau);
      nodes.airGain.gain.setTargetAtTime(airLevel, now, tau);

      nodes.steamGain.gain.setTargetAtTime(snapshot.jacketBoiling ? 0.12 : 0, now, tau);

      const valveLeakActive = meActive && snapshot.exhaustValveLeak && snapshot.rpm > 10;
      nodes.valveLfo.frequency.setTargetAtTime(Math.max(0.5, snapshot.rpm / 60), now, tau);
      nodes.valveGain.gain.setTargetAtTime(valveLeakActive ? 0.075 : 0, now, tau);
      nodes.valveLfoGain.gain.setTargetAtTime(valveLeakActive ? 0.065 : 0, now, tau);

      const fireLevel = snapshot.scavengeFire && !snapshot.co2Discharging ? 0.19 : 0;
      nodes.fireGain.gain.setTargetAtTime(fireLevel, now, tau);
      nodes.fireLfoGain.gain.setTargetAtTime(fireLevel > 0 ? 95 : 0, now, tau);

      const co2Level = snapshot.co2Discharging ? 0.24 : 0;
      nodes.co2Gain.gain.setTargetAtTime(co2Level, now, tau);
    } catch {
      // Never throw on real-time audio update
    }
  }

  stopContinuous() {
    if (!this.nodes) return;
    try {
      const n = this.nodes;
      n.meOsc1.stop();
      n.meOsc2.stop();
      n.meChugLfo.stop();
      n.sputterLfo.stop();
      n.knockOsc.stop();
      n.knockLfo.stop();
      n.turboOsc.stop();
      n.turboHarmonic.stop();
      n.surgeLfo.stop();
      n.genOsc1.stop();
      n.genOsc2.stop();
      n.genOsc3.stop();
      n.genLfo.stop();
      n.oilPumpOsc1.stop();
      n.oilPumpOsc2.stop();
      n.waterPumpOsc.stop();
      n.firePumpOsc.stop();
      n.purifierOsc.stop();
      n.purifierHarmonic.stop();
      n.tgOsc.stop();
      n.tgLfo.stop();
      n.compOsc.stop();
      n.compOsc2.stop();
      n.compLfo.stop();
      n.bearingOsc.stop();
      n.noiseSource.stop();
      n.valveLfo.stop();
      n.fireLfo.stop();
      n.masterGain.disconnect();
    } catch {
      // Ignore cleanup errors
    } finally {
      this.nodes = null;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    startOffsetSec: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number
  ) {
    try {
      const ctx = this.getContext();
      if (!ctx || volume <= 0) return;

      const now = ctx.currentTime + startOffsetSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + durationSec);
      }

      const peak = Math.min(0.35, Math.max(0.01, volume * 0.25));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Never throw on audio synthesis failure
    }
  }

  private playNoiseBurst(centerFreq: number, durationSec: number, volume: number, q = 1.5) {
    try {
      const ctx = this.getContext();
      if (!ctx || volume <= 0) return;

      const len = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, ctx.currentTime);
      filter.Q.setValueAtTime(q, ctx.currentTime);

      const gain = ctx.createGain();
      const peak = Math.min(0.3, Math.max(0.01, volume * 0.22));
      gain.gain.setValueAtTime(peak, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + durationSec + 0.02);
    } catch {
      // Ignore noise burst errors
    }
  }

  playDesludgeShoot(volume = 0.7) {
    // Pneumatic bowl discharge "KSSSH-THUMP"
    this.playNoiseBurst(1850, 0.45, volume * 0.9, 1.2);
    this.playTone(130, 0.14, 0, 'triangle', volume * 0.65, 55);
  }

  playCriticalAlarm(volume = 0.7) {
    this.playTone(880, 0.16, 0, 'sawtooth', volume);
    this.playTone(660, 0.16, 0.18, 'sawtooth', volume);
    this.playTone(880, 0.18, 0.36, 'sawtooth', volume);
  }

  playWarningAlarm(volume = 0.7) {
    this.playTone(540, 0.14, 0, 'square', volume * 0.75);
    this.playTone(540, 0.14, 0.22, 'square', volume * 0.75);
  }

  playAutoSlowdown(volume = 0.7) {
    this.playTone(720, 0.15, 0, 'triangle', volume * 0.8);
    this.playTone(580, 0.15, 0.16, 'triangle', volume * 0.8);
    this.playTone(440, 0.22, 0.32, 'triangle', volume * 0.85);
  }

  playAutoTrip(volume = 0.7) {
    this.playTone(140, 0.85, 0, 'sawtooth', volume * 0.9, 36);
    this.playTone(90, 0.4, 0, 'square', volume * 0.5, 42);
  }

  playBlackoutTrip(volume = 0.7) {
    this.playTone(190, 0.12, 0, 'square', volume * 0.8, 70);
    this.playTone(320, 0.55, 0.05, 'triangle', volume * 0.75, 48);
  }

  playCompressorUnload(volume = 0.7) {
    this.playNoiseBurst(2400, 0.36, volume * 0.85, 1.4);
  }

  playBreakerClose(volume = 0.7) {
    this.playTone(160, 0.06, 0, 'square', volume * 0.6, 95);
    this.playTone(660, 0.12, 0.05, 'sine', volume * 0.5);
  }

  playEquipmentStart(volume = 0.7) {
    this.playTone(220, 0.22, 0, 'triangle', volume * 0.7, 520);
  }

  playEquipmentStop(volume = 0.7) {
    this.playTone(440, 0.22, 0, 'triangle', volume * 0.7, 160);
  }

  playSuccess(volume = 0.7) {
    this.playTone(587.33, 0.1, 0, 'sine', volume * 0.65);
    this.playTone(880, 0.16, 0.11, 'sine', volume * 0.65);
  }

  playTelegraphBell(volume = 0.7) {
    this.playTone(1046.5, 0.14, 0, 'sine', volume * 0.6);
    this.playTone(1318.5, 0.18, 0.08, 'triangle', volume * 0.45);
  }
}

export const maritimeAudio = new MaritimeAudioEngine();
