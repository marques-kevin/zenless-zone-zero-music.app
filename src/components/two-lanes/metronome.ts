import { getOutputLatency } from "@/components/rhythm-rave/song-player";
import {
  createInstruments,
  playInstrument,
} from "@/components/rhythm-rave/sounds";

const CLICK_S = 0.06;

/** Clock and sound of a practice game: a click on each beat, no song. */
export class Metronome {
  private context = new AudioContext();
  private output = this.context.createGain();
  private instruments = createInstruments(
    this.context,
    this.context.destination,
  );
  private started_at_s = 0;

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  constructor() {
    this.output.connect(this.context.destination);
    this.resume();
  }

  start(params: {
    bpm: number;
    duration_s: number;
    /** Silence before the first click. */
    calm_s: number;
    count_in_beats: number;
  }) {
    this.output.disconnect();
    this.output = this.context.createGain();
    this.output.gain.value = 0.3;
    this.output.connect(this.context.destination);

    const beat_s = 60 / params.bpm;
    this.started_at_s =
      this.context.currentTime + params.calm_s + params.count_in_beats * beat_s;
    const last_beat = Math.floor(params.duration_s / beat_s);
    for (let beat = -params.count_in_beats; beat <= last_beat; beat++) {
      this.click(this.started_at_s + beat * beat_s, beat % 4 === 0);
    }
  }

  /** The sound of a hit, right now. */
  hit() {
    playInstrument(this.instruments.tick, this.context.currentTime);
  }

  private click(time_s: number, is_first: boolean) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.frequency.value = is_first ? 1500 : 1000;
    gain.gain.setValueAtTime(1, time_s);
    gain.gain.exponentialRampToValueAtTime(0.001, time_s + CLICK_S);
    oscillator.connect(gain).connect(this.output);
    oscillator.start(time_s);
    oscillator.stop(time_s + CLICK_S);
  }

  /** Position in the level of the sound that reaches the player now. */
  getTime() {
    return (
      this.context.currentTime -
      getOutputLatency(this.context) -
      this.started_at_s
    );
  }

  stop() {
    this.output.disconnect();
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
