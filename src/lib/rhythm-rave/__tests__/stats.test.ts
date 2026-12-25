import { describe, expect, it } from "vitest";
import { advance, createGame, press } from "../engine";
import { PressDelays, addPress, getGameStats } from "../stats";

// 120 BPM, first beat at 1 s. Hits at 4 s, 6 s and 8 s.
const game = createGame({
  title_id: "test",
  bpm: 120,
  first_beat_s: 1,
  discs_count: 6,
  sequences: [
    { start_beat: 0, step_beats: 1, open_discs: [1] },
    { start_beat: 7, step_beats: 0.5, open_discs: [1] },
    { start_beat: 11, step_beats: 0.5, open_discs: [1] },
  ],
});

const pressAll = (times_s: number[]) =>
  times_s.reduce<PressDelays>((d, time_s) => addPress(d, game, time_s), {});

describe("addPress", () => {
  it("keeps the first press around each hit, early or late", () => {
    const delays = pressAll([3.9, 4.05, 6.2]);
    expect(delays[0]).toBeCloseTo(-0.1);
    expect(delays[1]).toBeCloseTo(0.2);
  });

  it("ignores a press far from any hit", () => {
    expect(pressAll([0, 4.4, 5.6])).toEqual({});
  });
});

describe("getGameStats", () => {
  it("sums up a finished game", () => {
    const finished = advance(press(game, 6), 10);
    expect(getGameStats(finished, pressAll([4.2, 6, 8.17]))).toEqual({
      perfect: 1,
      total: 3,
      perfect_percent: 33,
      failed_sequences: "1,3",
      press_delay_ms: 170,
    });
  });

  it("only counts the sequences played before leaving", () => {
    expect(getGameStats(advance(game, 5), {})).toEqual({
      perfect: 0,
      total: 3,
      perfect_percent: 0,
      failed_sequences: "1",
    });
  });
});
