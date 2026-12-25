import { describe, expect, it } from "vitest";
import {
  CALIBRATION_BEAT_S,
  CALIBRATION_TAPS,
  measureDelay,
} from "../calibration";

const JITTER_S = [0.02, -0.03, 0.01, -0.01, 0.03, 0, -0.02, 0.02, -0.03, 0.01];

const createTaps = (delay_s: number) =>
  Array.from(
    { length: CALIBRATION_TAPS },
    (_, i) =>
      (i + 5) * CALIBRATION_BEAT_S + delay_s + JITTER_S[i % JITTER_S.length],
  );

describe("measureDelay", () => {
  it.each([-150, -40, 0, 120, 300, 400])("finds a delay of %i ms", (delay) => {
    const measured = measureDelay(createTaps(delay / 1000));
    expect(Math.abs(measured! - delay)).toBeLessThanOrEqual(10);
  });

  it("ignores the first taps and a stray one", () => {
    const taps = createTaps(0.12);
    taps[0] += 0.3;
    taps[1] -= 0.25;
    taps[6] += 0.3;
    expect(Math.abs(measureDelay(taps)! - 120)).toBeLessThanOrEqual(10);
  });

  it("accepts a skipped beat", () => {
    const taps = createTaps(0.12).map((tap, i) =>
      i > 4 ? tap + CALIBRATION_BEAT_S : tap,
    );
    expect(Math.abs(measureDelay(taps)! - 120)).toBeLessThanOrEqual(10);
  });

  it("refuses taps that do not follow the beat", () => {
    const another_tempo = Array.from(
      { length: CALIBRATION_TAPS },
      (_, i) => i * 0.45,
    );
    const twice_as_fast = Array.from(
      { length: CALIBRATION_TAPS },
      (_, i) => (i * CALIBRATION_BEAT_S) / 2,
    );
    expect(measureDelay(another_tempo)).toBeNull();
    expect(measureDelay(twice_as_fast)).toBeNull();
    expect(measureDelay([])).toBeNull();
  });
});
