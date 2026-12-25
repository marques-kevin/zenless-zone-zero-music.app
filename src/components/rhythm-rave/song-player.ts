import { fetchAudio } from "@/lib/rhythm-rave/fetch-audio";
import { GameSound, Sound } from "@/lib/rhythm-rave/types";
import { Instrument, createInstrument } from "./sounds";

const FADE_OUT_S = 1;
// Leaves room for the sounds of the game, which would saturate over a song at
// full volume.
const SONG_VOLUME = 0.6;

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
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private instruments: Record<Sound, Instrument>;
  private scheduled: AudioBufferSourceNode[] = [];
  private started_at_s = 0;

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  constructor() {
    this.context = new AudioContext();
    this.gain = this.context.createGain();
    this.gain.connect(this.context.destination);
    this.song = this.context.createGain();
    this.song.gain.value = SONG_VOLUME;
    this.song.connect(this.gain);
    this.instruments = {
      kick: createInstrument(this.context, "kick", this.gain),
      tick: createInstrument(this.context, "tick", this.gain),
      "soft-tick": createInstrument(this.context, "soft-tick", this.gain),
      clap: createInstrument(this.context, "clap", this.gain),
    };
    this.resume();
  }

  async load(url: string) {
    this.buffer = await this.context.decodeAudioData(await fetchAudio(url));
  }

  /**
   * Starts the track after a delay, during which the time is negative. The
   * sounds of the game are placed on the same clock as the track, never on the
   * presses, so that they always stay on the beat.
   */
  start(delay_s: number, sounds: GameSound[]) {
    if (!this.buffer) return;

    this.source?.disconnect();
    this.scheduled.forEach((source) => source.disconnect());
    this.gain.gain.cancelScheduledValues(0);
    this.gain.gain.value = 1;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.song);
    this.started_at_s = this.context.currentTime + delay_s;
    this.source.start(this.started_at_s);
    this.scheduled = sounds.map((sound) => this.schedule(sound));
  }

  private schedule({ sound, time_s }: GameSound) {
    const { buffer, input } = this.instruments[sound];
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(input);
    source.start(this.started_at_s + time_s);
    return source;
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
