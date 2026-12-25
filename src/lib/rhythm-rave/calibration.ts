export const CALIBRATION_BPM = 90;
export const CALIBRATION_BEAT_S = 60 / CALIBRATION_BPM;
export const CALIBRATION_BEATS_PER_BAR = 4;
export const CALIBRATION_TAPS = 12;

/** The first taps serve to find the beat: not measured. */
const WARM_UP_TAPS = 2;
const STEADY_WINDOW_S = 0.08;
const STEADY_RATIO = 0.7;
const STEP_MS = 10;

/**
 * A tap can be matched with the beat before it or the one after it. The sound
 * is often late and hardly ever early, so delays start from this value.
 */
const EARLIEST_DELAY_S = -0.2;

/** Remainder of the division, between `from` and `from + period`. */
const wrap = (value: number, period: number, from: number) => {
  const shifted = (value - from) % period;
  return (shifted < 0 ? shifted + period : shifted) + from;
};

const getMedian = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

/**
 * Delay between the beats and the taps, in milliseconds, or null when the taps
 * do not follow the beat. Times count from any beat.
 */
export const measureDelay = (taps_s: number[]): number | null => {
  const taps = taps_s.slice(WARM_UP_TAPS);
  if (taps.length === 0) return null;

  // Averaged on a circle, where the end of a beat touches the next one.
  const angles = taps.map((tap) => (tap / CALIBRATION_BEAT_S) * 2 * Math.PI);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const center_s =
    (Math.atan2(sum(angles.map(Math.sin)), sum(angles.map(Math.cos))) /
      (2 * Math.PI)) *
    CALIBRATION_BEAT_S;

  const deviations = taps.map((tap) =>
    wrap(tap - center_s, CALIBRATION_BEAT_S, -CALIBRATION_BEAT_S / 2),
  );
  const median = getMedian(deviations);
  const steady = deviations.filter(
    (deviation) => Math.abs(deviation - median) <= STEADY_WINDOW_S,
  );
  if (steady.length < taps.length * STEADY_RATIO) return null;

  const delay_s = wrap(
    center_s + getMedian(steady),
    CALIBRATION_BEAT_S,
    EARLIEST_DELAY_S,
  );
  // `|| 0` turns -0 into 0.
  return Math.round((delay_s * 1000) / STEP_MS) * STEP_MS || 0;
};

/** Distance of a tap from the nearest last beat of a bar, negative if early. */
export const getHitDistance = (time_s: number) => {
  const bar_s = CALIBRATION_BEATS_PER_BAR * CALIBRATION_BEAT_S;
  const hit_s = bar_s - CALIBRATION_BEAT_S;
  return wrap(time_s - hit_s, bar_s, -bar_s / 2);
};
