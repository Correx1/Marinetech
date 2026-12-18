class MaritimeAudioEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore browser autoplay block prior to user interaction
      });
    }
    return this.ctx;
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
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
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

  playCriticalAlarm(volume = 0.7) {
    // Urgent twin-tone IMO-style klaxon burst
    this.playTone(880, 0.16, 0, 'sawtooth', volume);
    this.playTone(660, 0.16, 0.18, 'sawtooth', volume);
    this.playTone(880, 0.18, 0.36, 'sawtooth', volume);
  }

  playWarningAlarm(volume = 0.7) {
    // Intermittent amber buzzer
    this.playTone(540, 0.14, 0, 'square', volume * 0.75);
    this.playTone(540, 0.14, 0.22, 'square', volume * 0.75);
  }

  playEquipmentStart(volume = 0.7) {
    // Relay click + rising motor spool tone
    this.playTone(220, 0.22, 0, 'triangle', volume * 0.7, 520);
  }

  playEquipmentStop(volume = 0.7) {
    // Falling motor power-down tone
    this.playTone(440, 0.22, 0, 'triangle', volume * 0.7, 160);
  }

  playSuccess(volume = 0.7) {
    // Crisp confirmation double-chime
    this.playTone(587.33, 0.1, 0, 'sine', volume * 0.65);
    this.playTone(880, 0.16, 0.11, 'sine', volume * 0.65);
  }

  playTelegraphBell(volume = 0.7) {
    // Crisp brass telegraph bell double-ring
    this.playTone(1046.5, 0.14, 0, 'sine', volume * 0.6);
    this.playTone(1318.5, 0.18, 0.08, 'triangle', volume * 0.45);
  }
}

export const maritimeAudio = new MaritimeAudioEngine();
