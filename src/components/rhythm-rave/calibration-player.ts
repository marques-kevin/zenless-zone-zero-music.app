import {
  CALIBRATION_BEAT_S,
  CALIBRATION_BEATS_PER_BAR,
} from "@/lib/rhythm-rave/calibration";
import { getOutputLatency } from "./song-player";

const START_DELAY_S = 0.4;
const VOLUME = 0.7;

/** Plays a bar of drums in a loop, without any file to download. */
export class CalibrationPlayer {
  private context = new AudioContext();
  private started_at_s: number;

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  constructor() {
    const gain = this.context.createGain();
    gain.gain.value = VOLUME;
    gain.connect(this.context.destination);

    const source = this.context.createBufferSource();
    source.buffer = this.createBar();
    source.loop = true;
    source.connect(gain);
    this.started_at_s = this.context.currentTime + START_DELAY_S;
    source.start(this.started_at_s);
    this.resume();
  }

  /** A kick on each beat, higher and with a snare on the last one. */
  private createBar() {
    const { sampleRate } = this.context;
    const beat_length = CALIBRATION_BEAT_S * sampleRate;
    const length = Math.round(beat_length * CALIBRATION_BEATS_PER_BAR);
    const buffer = this.context.createBuffer(1, length, sampleRate);
    const samples = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      const beat = Math.floor(i / beat_length);
      const time_s = (i - beat * beat_length) / sampleRate;
      const is_last = beat === CALIBRATION_BEATS_PER_BAR - 1;
      // The pitch falls quickly, which gives a sharp attack.
      const kick =
        Math.sin(
          2 * Math.PI * (60 * time_s + 5 * (1 - Math.exp(-time_s * 45))),
        ) * Math.exp(-time_s * 14);
      const click =
        Math.sin(2 * Math.PI * (is_last ? 1800 : 1200) * time_s) *
        Math.exp(-time_s * 90);
      const snare = is_last
        ? (Math.random() * 2 - 1) * Math.exp(-time_s * 22)
        : 0;
      samples[i] = kick * 0.6 + click * 0.25 + snare * 0.35;
    }

    return buffer;
  }

  /** Time since the first beat, as the browser believes it is heard. */
  getTime() {
    return (
      this.context.currentTime -
      getOutputLatency(this.context) -
      this.started_at_s
    );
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
