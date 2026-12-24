const FADE_OUT_S = 1;
const TICK_VOLUME = 0.15;
const TICK_DURATION_S = 0.04;

/**
 * Plays one track on the Web Audio clock. The <audio> element of the site
 * reports its position too coarsely to judge a hit.
 */
export class SongPlayer {
  private context: AudioContext;
  private gain: GainNode;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private ticks: GainNode | null = null;
  private tick_buffer: AudioBuffer | null = null;
  private started_at_s = 0;

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  constructor() {
    this.context = new AudioContext();
    this.gain = this.context.createGain();
    this.gain.connect(this.context.destination);
    this.resume();
  }

  async load(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} on ${url}`);
    this.buffer = await this.context.decodeAudioData(
      await response.arrayBuffer()
    );
  }

  /**
   * Starts the track after a delay, during which the time is negative. A soft
   * tick is added at each of the given times.
   */
  start(delay_s: number, tick_times_s: number[]) {
    if (!this.buffer) return;

    this.source?.disconnect();
    this.ticks?.disconnect();
    this.gain.gain.cancelScheduledValues(0);
    this.gain.gain.value = 1;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.gain);
    this.started_at_s = this.context.currentTime + delay_s;
    this.source.start(this.started_at_s);
    this.scheduleTicks(tick_times_s);
  }

  private scheduleTicks(times_s: number[]) {
    this.tick_buffer = this.tick_buffer ?? this.createTick();
    this.ticks = this.context.createGain();
    this.ticks.gain.value = TICK_VOLUME;
    this.ticks.connect(this.gain);

    for (const time_s of times_s) {
      const tick = this.context.createBufferSource();
      tick.buffer = this.tick_buffer;
      tick.connect(this.ticks);
      tick.start(this.started_at_s + time_s);
    }
  }

  private createTick() {
    const { sampleRate } = this.context;
    const length = Math.ceil(TICK_DURATION_S * sampleRate);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const samples = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      const time_s = i / sampleRate;
      samples[i] = Math.sin(2 * Math.PI * 1400 * time_s) * Math.exp(-time_s * 120);
    }

    return buffer;
  }

  /** Position in the track of the sound that reaches the player now. */
  getTime() {
    const latency_s = this.context.outputLatency || this.context.baseLatency;
    return this.context.currentTime - (latency_s || 0) - this.started_at_s;
  }

  fadeOut() {
    const now = this.context.currentTime;
    this.gain.gain.setValueAtTime(1, now);
    this.gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
    this.source?.stop(now + FADE_OUT_S);
  }

  pause() {
    return this.context.suspend().catch(() => {});
  }

  resume() {
    return this.context.resume().catch(() => {});
  }

  close() {
    return this.context.close().catch(() => {});
  }
}
