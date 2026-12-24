/**
 * Procedural Web Audio API winter soundscape (zero external audio files).
 * Strictly silent until explicitly enabled by the visitor.
 */
export class WinterAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private enabled = false;
  private lastRingIndex = -1;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    if (next) {
      this.ensureContext();
      if (!this.ctx || !this.masterGain) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.28, now, 0.25);
      this.enabled = true;
      this.playChime(659.25, 0.14, 1.3);
      return true;
    }

    this.enabled = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.18);
    }
    return false;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      // Gentle low winter wind noise bed (3-second looping filtered noise buffer)
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      const windSource = this.ctx.createBufferSource();
      windSource.buffer = buffer;
      windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 280;
      this.windFilter.Q.value = 0.7;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.16;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSource.start();
    } catch {
      this.ctx = null;
      this.masterGain = null;
    }
  }

  public updateAmbience(progress: number, timeScale: number): void {
    if (!this.enabled || !this.ctx || !this.windFilter || !this.windGain) return;
    const now = this.ctx.currentTime;
    const targetFreq = 190 + (1 - timeScale) * -70 + progress * 190;
    this.windFilter.frequency.setTargetAtTime(Math.max(110, targetFreq), now, 0.25);
    this.windGain.gain.setTargetAtTime(0.08 + 0.12 * timeScale, now, 0.25);

    // Subtle celesta chord notes as Shot 3 lights ignite ring by ring
    const ringIndex =
      progress < 0.39 ? 0 : progress < 0.46 ? 1 : progress < 0.52 ? 2 : progress < 0.58 ? 3 : 4;
    if (ringIndex > this.lastRingIndex && ringIndex >= 1 && ringIndex <= 3) {
      const notes = [0, 523.25, 659.25, 783.99];
      this.playChime(notes[ringIndex], 0.11, 1.4);
    }
    this.lastRingIndex = ringIndex;
  }

  public playChime(freq = 783.99, volume = 0.1, duration = 1.1): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  public setSuspended(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!hidden && this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.windFilter = null;
    this.windGain = null;
  }
}
