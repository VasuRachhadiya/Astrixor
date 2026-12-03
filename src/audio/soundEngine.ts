/**
 * Procedural Web Audio synthesizer for ASTRIXOR.
 * Generates multi-harmonic engine tone, tire drift screech, wind rush,
 * collision impact, nitro boost, and countdown audio without external assets.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private initialized = false;
  private muted = false;

  public init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Engine voice
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;
    engineFilter.Q.value = 2.4;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 27.5;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.45;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.6;

    osc1.connect(engineFilter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(engineFilter);
    subOsc.connect(subGain);
    subGain.connect(engineFilter);

    osc1.start();
    osc2.start();
    subOsc.start();

    this.osc1 = osc1;
    this.osc2 = osc2;
    this.subOsc = subOsc;
    this.engineFilter = engineFilter;
    this.engineGain = engineGain;

    // Noise buffer for tire screech & wind
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Tire screech bandpass
    const driftNoise = ctx.createBufferSource();
    driftNoise.buffer = noiseBuffer;
    driftNoise.loop = true;

    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.value = 1150;
    driftFilter.Q.value = 6.5;

    const driftGain = ctx.createGain();
    driftGain.gain.value = 0;

    driftNoise.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(master);
    driftNoise.start();
    this.driftFilter = driftFilter;
    this.driftGain = driftGain;

    // High-speed wind noise
    const windNoise = ctx.createBufferSource();
    windNoise.buffer = noiseBuffer;
    windNoise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 500;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    windNoise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windNoise.start();
    this.windGain = windGain;

    this.initialized = true;
  }

  public update(params: {
    active: boolean;
    rpm: number;
    throttle: number;
    speedKmh: number;
    isDrifting: boolean;
    nitroActive: boolean;
    masterVolume: number;
    engineVolume: number;
    sfxVolume: number;
  }) {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (!params.active || this.muted) {
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    this.masterGain.gain.setTargetAtTime(params.masterVolume * 0.55, now, 0.05);

    const rpmNorm = Math.max(0, Math.min(1, (params.rpm - 1000) / 8000));
    const baseFreq = 42 + rpmNorm * 145 + (params.nitroActive ? 22 : 0);

    if (this.osc1 && this.osc2 && this.subOsc && this.engineFilter && this.engineGain) {
      this.osc1.frequency.setTargetAtTime(baseFreq, now, 0.03);
      this.osc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.03);
      this.subOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);
      this.engineFilter.frequency.setTargetAtTime(
        260 + rpmNorm * 1650 + params.throttle * 420,
        now,
        0.04
      );
      const engLvl = (0.14 + params.throttle * 0.14 + rpmNorm * 0.1) * params.engineVolume;
      this.engineGain.gain.setTargetAtTime(engLvl, now, 0.05);
    }

    if (this.driftGain && this.driftFilter) {
      const driftTarget = params.isDrifting
        ? Math.min(0.24, (params.speedKmh / 140) * 0.22) * params.sfxVolume
        : 0;
      this.driftGain.gain.setTargetAtTime(driftTarget, now, 0.06);
      this.driftFilter.frequency.setTargetAtTime(980 + (params.speedKmh % 60) * 8, now, 0.05);
    }

    if (this.windGain) {
      const windTarget = Math.max(0, (params.speedKmh - 80) / 260) * 0.11 * params.sfxVolume;
      this.windGain.gain.setTargetAtTime(windTarget, now, 0.08);
    }
  }

  public playImpact(strength: number, sfxVolume = 0.75, masterVolume = 0.7) {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
    const vol = Math.min(0.55, Math.max(0.08, strength * 0.28)) * sfxVolume * masterVolume;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playBeep(high = false, sfxVolume = 0.75) {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 880 : 440, now);
    gain.gain.setValueAtTime(0.22 * sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (high ? 0.35 : 0.16));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public silence() {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}

export const soundEngine = new SoundEngine();
