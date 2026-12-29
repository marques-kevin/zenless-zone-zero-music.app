/** From the lowest sounds to the highest ones. */
export const BAND_COUNT = 20;
const LOWEST_HZ = 45;
const HIGHEST_HZ = 11000;

/** Goes up at once, falls more slowly. */
const RISE_S = 0.015;
const FALL_S = 0.16;
/** How long it takes to get used to a louder or a quieter part. */
const ADAPT_S = 3;
const MIN_RANGE = 0.16;

/** Loudness of each band, from 0 to 1, in the output of an AnalyserNode. */
export const getBandLevels = (bins: Uint8Array, sample_rate: number) => {
  const bin_hz = sample_rate / 2 / bins.length;
  const getHz = (i: number) =>
    LOWEST_HZ * (HIGHEST_HZ / LOWEST_HZ) ** (i / BAND_COUNT);
  return Array.from({ length: BAND_COUNT }, (_, i) => {
    const from = Math.min(bins.length - 1, Math.round(getHz(i) / bin_hz));
    const to = Math.max(from + 1, Math.round(getHz(i + 1) / bin_hz));
    const part = bins.subarray(from, to);
    return part.reduce((sum, value) => sum + value, 0) / part.length / 255;
  });
};

const approach = (
  from: number,
  to: number,
  elapsed_s: number,
  time_s: number,
) => from + (to - from) * (1 - Math.exp(-elapsed_s / time_s));

/**
 * Heights of the bars, from 0 to 1. A song of today is loud all the time: each
 * band is compared with its own last seconds, so that its hits stand out.
 */
export class Equalizer {
  private low: number[] = [];
  private high: number[] = [];
  heights: number[] = Array(BAND_COUNT).fill(0);

  reset() {
    this.low = [];
    this.high = [];
    this.heights = Array(BAND_COUNT).fill(0);
  }

  follow(levels: number[], elapsed_s: number) {
    this.heights = levels.map((level, i) => {
      const low = approach(this.low[i] ?? level, level, elapsed_s, ADAPT_S);
      const high = approach(this.high[i] ?? level, level, elapsed_s, ADAPT_S);
      this.low[i] = Math.min(low, level);
      this.high[i] = Math.max(high, level);
      const range = Math.max(MIN_RANGE, this.high[i] - this.low[i]);
      const goal = Math.min(1, (level - this.low[i]) / range);
      const time_s = goal > this.heights[i] ? RISE_S : FALL_S;
      return approach(this.heights[i], goal, elapsed_s, time_s);
    });
    return this.heights;
  }
}

/** Without a song, for the metronome: the low bars jump on the beat. */
export const getBeatLevels = (pulse: number) =>
  Array.from(
    { length: BAND_COUNT },
    (_, i) =>
      pulse ** 2 * (1 - i / BAND_COUNT) * (0.6 + (0.4 * ((i * 7) % 3)) / 2),
  );
