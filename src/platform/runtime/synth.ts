export type Tone = {
  /** Frequência inicial e final, em Hz. */
  from: number;
  to?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
  delay?: number;
  attack?: number;
};
export type Noise = { duration: number; volume?: number; delay?: number; filter?: BiquadFilterType; from?: number; to?: number };

/**
 * Sintetizador mínimo sobre Web Audio: efeitos sonoros sem baixar arquivos.
 * O contexto só nasce em `unlock`, que deve ser chamado dentro de um toque do usuário.
 */
export class Synth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  unlock() {
    if (typeof AudioContext === 'undefined') return;
    if (!this.context) {
      try { this.context = new AudioContext(); } catch { return; }
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      const limiter = this.context.createDynamicsCompressor();
      this.master.connect(limiter).connect(this.context.destination);
      const length = this.context.sampleRate;
      this.noiseBuffer = this.context.createBuffer(1, length, length);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
  }

  get time(): number | null {
    return this.context?.state === 'running' ? this.context.currentTime : null;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.02);
  }

  tone(tone: Tone, at?: number) {
    const { context, master } = this;
    if (!context || !master || context.state !== 'running') return;
    const { from, to = from, duration, type = 'sine', volume = 0.2, delay = 0, attack = 0.005 } = tone;
    const start = (at ?? context.currentTime) + delay;
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  noise(noise: Noise, at?: number) {
    const { context, master, noiseBuffer } = this;
    if (!context || !master || !noiseBuffer || context.state !== 'running') return;
    const { duration, volume = 0.15, delay = 0, filter = 'bandpass', from = 1200, to = from } = noise;
    const start = (at ?? context.currentTime) + delay;
    const source = context.createBufferSource(), biquad = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = noiseBuffer;
    biquad.type = filter;
    biquad.frequency.setValueAtTime(from, start);
    if (to !== from) biquad.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(biquad).connect(gain).connect(master);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration + 0.02);
  }

  suspend() { if (this.context?.state === 'running') void this.context.suspend().catch(() => {}); }

  dispose() {
    if (this.context) void this.context.close().catch(() => {});
    this.context = this.master = this.noiseBuffer = null;
  }
}
