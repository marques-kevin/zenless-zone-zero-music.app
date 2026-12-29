import { fetchAudio } from "@/lib/rhythm-rave/fetch-audio";
import { GameSound, Sound } from "@/lib/rhythm-rave/types";
import { Instrument, createInstruments, playInstrument } from "./sounds";

const FADE_OUT_S = 1;
/** Avoids a click when a song starts from its middle. */
const FADE_IN_S = 0.03;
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
  private analyser: AnalyserNode | null = null;

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  constructor() {
    this.context = new AudioContext();
    this.gain = this.context.createGain();
    this.gain.connect(this.context.destination);
    this.song = this.context.createGain();
    this.song.gain.value = SONG_VOLUME;
    this.song.connect(this.gain);
    this.instruments = createInstruments(this.context, this.gain);
    this.resume();
  }

  async load(url: string) {
    this.buffer = await this.context.decodeAudioData(await fetchAudio(url));
  }

  get is_loaded() {
    return this.buffer !== null;
  }

  /**
   * Starts the track at `start_s`, so that the clock reaches `first_beat_s`
   * after `count_in_s`. The sounds of the game are placed on the same clock as the track, never on the
   * presses, so that they always stay on the beat.
   */
  start(
    params: { start_s: number; first_beat_s: number; count_in_s: number },
    sounds: GameSound[],
  ) {
    if (!this.buffer) return;

    this.source?.disconnect();
    this.scheduled.forEach((source) => source.disconnect());
    this.gain.gain.cancelScheduledValues(0);
    this.gain.gain.value = 1;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.song);
    this.started_at_s =
      this.context.currentTime + params.count_in_s - params.first_beat_s;

    const source_start_s = this.started_at_s + params.start_s;
    this.source.start(source_start_s, params.start_s);
    this.song.gain.cancelScheduledValues(0);
    this.song.gain.setValueAtTime(0, source_start_s);
    this.song.gain.linearRampToValueAtTime(
      SONG_VOLUME,
      source_start_s + FADE_IN_S,
    );
    this.scheduled = sounds.map(({ sound, time_s }) =>
      playInstrument(this.instruments[sound], this.started_at_s + time_s),
    );
  }

  /** Position in the track of the sound that reaches the player now. */
  getTime() {
    return (
      this.context.currentTime -
      getOutputLatency(this.context) -
      this.started_at_s
    );
  }

  /** What the track sounds like now, without the sounds of the game. */
  getSpectrum() {
    if (!this.analyser) {
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 2048;
      // The picture has its own smoothing.
      this.analyser.smoothingTimeConstant = 0;
      this.analyser.minDecibels = -85;
      this.analyser.maxDecibels = -15;
      this.song.connect(this.analyser);
    }
    const bins = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(bins);
    return { bins, sample_rate: this.context.sampleRate };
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
