const FADE_OUT_S = 1;

/**
 * Plays one track on the Web Audio clock. The <audio> element of the site
 * reports its position too coarsely to judge a hit.
 */
export class SongPlayer {
  private context: AudioContext;
  private gain: GainNode;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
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

  /** Starts the track after a delay, during which the time is negative. */
  start(delay_s: number) {
    if (!this.buffer) return;

    this.source?.disconnect();
    this.gain.gain.cancelScheduledValues(0);
    this.gain.gain.value = 1;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.gain);
    this.started_at_s = this.context.currentTime + delay_s;
    this.source.start(this.started_at_s);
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
