const FADE_OUT_S = 1;
// Leaves room for the claps, which would saturate over a song at full volume.
const SONG_VOLUME = 0.65;
const TICK_VOLUME = 0.1;
const TICK_DURATION_S = 0.04;
const CLAP_VOLUME = 1.4;
const CLAP_DURATION_S = 0.35;
// Several hands, never quite together, then the room.
const CLAP_BURSTS = [
  { at_s: 0, volume: 1, decay_s: 0.0025 },
  { at_s: 0.01, volume: 1, decay_s: 0.003 },
  { at_s: 0.02, volume: 0.8, decay_s: 0.018 },
  { at_s: 0.02, volume: 0.06, decay_s: 0.09 },
];

/** Delay of the sound reported by the browser, not always the whole of it. */
export const getOutputLatency = (context: AudioContext) =>
  context.outputLatency || context.baseLatency || 0;

/**
 * Plays one track on the Web Audio clock. The <audio> element of the site
 * reports its position too coarsely to judge a hit.
 */
export class SongPlayer {
  private context: AudioContext;
  private gain: GainNode;
  private song: GainNode;
  private clap_input: AudioNode;
  private clap_buffer: AudioBuffer;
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
    this.song = this.context.createGain();
    this.song.gain.value = SONG_VOLUME;
    this.song.connect(this.gain);
    this.clap_input = this.createClapFilter();
    this.clap_buffer = this.createClap();
    this.resume();
  }

  async load(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} on ${url}`);
    this.buffer = await this.context.decodeAudioData(
      await response.arrayBuffer(),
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
    this.source.connect(this.song);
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
      samples[i] =
        Math.sin(2 * Math.PI * 1400 * time_s) * Math.exp(-time_s * 120);
    }

    return buffer;
  }

  /** Hand clap, played at once. Its sound is ready beforehand. */
  clap() {
    const clap = this.context.createBufferSource();
    clap.buffer = this.clap_buffer;
    clap.connect(this.clap_input);
    clap.start();
  }

  private createClapFilter() {
    const band = this.context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1400;
    band.Q.value = 1.4;
    const volume = this.context.createGain();
    volume.gain.value = CLAP_VOLUME;
    band.connect(volume).connect(this.gain);
    return band;
  }

  private createClap() {
    const { sampleRate } = this.context;
    const length = Math.ceil(CLAP_DURATION_S * sampleRate);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const samples = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      const time_s = i / sampleRate;
      const volume = CLAP_BURSTS.filter(({ at_s }) => time_s >= at_s).reduce(
        (sum, burst) =>
          sum + burst.volume * Math.exp(-(time_s - burst.at_s) / burst.decay_s),
        0,
      );
      samples[i] = (Math.random() * 2 - 1) * volume;
    }

    return buffer;
  }

  /** Position in the track of the sound that reaches the player now. */
  getTime() {
    return (
      this.context.currentTime -
      getOutputLatency(this.context) -
      this.started_at_s
    );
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
