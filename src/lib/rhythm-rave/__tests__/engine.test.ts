import { describe, expect, it } from "vitest";
import {
  PERFECT_WINDOW_S,
  advance,
  createGame,
  getBoardIndex,
  getDuration,
  getLight,
  getResult,
  getSounds,
  isAccelerationNext,
  press,
} from "../engine";
import { Chart, Game } from "../types";
import { tracks } from "../../../database/tracks";
import { CHARTS } from "../charts";
import { pinking_chart } from "../charts/pinking";

// 120 BPM, first beat at 1 s. Hits at 4 s, 6 s and 6.75 s: the third sequence
// starts on the hit of the second one.
const chart: Chart = {
  title_id: "test",
  bpm: 120,
  first_beat_s: 1,
  discs_count: 6,
  sequences: [
    { start_beat: 0, step_beats: 1, open_discs: [1, 2, 3, 4, 5, 6] },
    { start_beat: 7, step_beats: 0.5, open_discs: [1, 3, 5] },
    { start_beat: 10, step_beats: 0.25, open_discs: [1, 3, 5] },
  ],
};

const withPerfects = (perfect: number, total: number): Game => ({
  ...createGame(chart),
  judgements: Array.from({ length: total }, (_, i) =>
    i < perfect ? "perfect" : "fail",
  ),
});

describe("createGame", () => {
  it("places the hit one step after the last disc, closed or not", () => {
    expect(createGame(chart).sequences.map((s) => s.hit_s)).toEqual([
      4, 6, 6.75,
    ]);
  });
});

describe("press", () => {
  it("is perfect up to 150 ms early or late", () => {
    const game = createGame(chart);
    expect(press(game, 3.86).judgements[0]).toBe("perfect");
    expect(press(game, 4).judgements[0]).toBe("perfect");
    expect(press(game, 4.14).judgements[0]).toBe("perfect");
  });

  it("fails the sequence in progress when it is too early", () => {
    const game = press(createGame(chart), 3.8);
    expect(game.judgements).toEqual(["fail", null, null]);
    // The sequence is lost, even with a good press afterwards.
    expect(press(game, 4).judgements).toEqual(["fail", null, null]);
  });

  it("does nothing before the first sequence or between two sequences", () => {
    const game = createGame(chart);
    expect(press(game, 0.5)).toBe(game);
    const after_first = press(game, 4);
    expect(press(after_first, 4.3)).toBe(after_first);
  });

  it("ignores a double press, even when the next sequence has started", () => {
    const game = press(press(createGame(chart), 4), 6);
    expect(press(game, 6.1)).toBe(game);
  });

  // The third sequence of the chart starts on the hit of the second one.
  it("only costs one sequence when the press is late", () => {
    const game = press(createGame(chart), 6.17);
    expect(game.judgements).toEqual(["fail", "fail", null]);
    expect(press(game, 6.75).judgements[2]).toBe("perfect");
  });

  it("only costs one sequence when an early press is tried again", () => {
    const game = press(press(createGame(chart), 5.83), 6.02);
    expect(game.judgements).toEqual(["fail", "fail", null]);
  });

  it("fails the next sequence on a press far from the judged hit", () => {
    const game = press(createGame(chart), 4);
    // Closer to the first hit (4 s) than to the second one (6 s).
    expect(press(game, 4.6).judgements).toEqual(["perfect", "fail", null]);
  });

  it("does not reward mashing", () => {
    let game = createGame(chart);
    for (let time_s = 0; time_s < 7; time_s += 0.05) game = press(game, time_s);
    expect(getResult(game).perfect).toBe(0);
  });
});

describe("any board and speed", () => {
  const cases = [4, 6, 7].flatMap((discs_count) =>
    [0.25, 0.125, 0.0625].map((step_s) => ({ discs_count, step_s })),
  );

  it.each(cases)("$discs_count discs, $step_s s", ({ discs_count, step_s }) => {
    const game = createGame({
      ...chart,
      discs_count,
      sequences: [
        { start_beat: 0, step_beats: step_s * 2, open_discs: [1, discs_count] },
      ],
    });
    const hit_s = 1 + discs_count * step_s;

    expect(game.sequences[0].hit_s).toBeCloseTo(hit_s);
    expect(press(game, hit_s).judgements).toEqual(["perfect"]);
    expect(press(game, hit_s - 0.14).judgements).toEqual(["perfect"]);
    expect(press(game, hit_s - 0.16).judgements).toEqual(["fail"]);
    expect(press(game, hit_s + 0.16).judgements).toEqual(["fail"]);
    expect(
      getLight(game, discs_count, hit_s - step_s + 0.001)?.intensity,
    ).toBeGreaterThan(0.9);
    expect(getLight(game, 2, hit_s - 0.001)).toBeNull();
  });
});

describe("advance", () => {
  it("fails a sequence once its window is closed", () => {
    const game = createGame(chart);
    expect(advance(game, 4.14)).toBe(game);
    expect(advance(game, 4.16).judgements).toEqual(["fail", null, null]);
  });

  it("keeps a perfect", () => {
    const game = press(createGame(chart), 4);
    expect(advance(game, 10).judgements).toEqual(["perfect", "fail", "fail"]);
  });
});

describe("getResult", () => {
  it("gives a result that can be saved as is", () => {
    const game = advance(press(createGame(chart), 4), 10);
    expect(getResult(game)).toEqual({
      title_id: "test",
      perfect: 1,
      fail: 2,
      total: 3,
      rank: "A",
    });
  });

  it("ranks on the share of perfect hits", () => {
    const rank = (perfect: number) => getResult(withPerfects(perfect, 60)).rank;
    expect([5, 6, 11, 12, 44, 45, 59, 60].map(rank)).toEqual([
      null,
      "B",
      "B",
      "A",
      "A",
      "S",
      "S",
      "S+",
    ]);
  });
});

describe("getSounds", () => {
  it("plays a sound on each step, softer when closed, then claps the hit", () => {
    expect(getSounds(createGame(chart)).slice(7, 14)).toEqual([
      { sound: "tick", time_s: 4.5 },
      { sound: "soft-tick", time_s: 4.75 },
      { sound: "tick", time_s: 5 },
      { sound: "soft-tick", time_s: 5.25 },
      { sound: "tick", time_s: 5.5 },
      { sound: "soft-tick", time_s: 5.75 },
      { sound: "clap", time_s: 6 },
    ]);
  });

  it("does not depend on the presses", () => {
    const game = createGame(chart);
    expect(getSounds(press(game, 3.9))).toEqual(getSounds(game));
    expect(getSounds(advance(game, 10))).toEqual(getSounds(game));
  });
});

describe("getDuration", () => {
  it("counts from the start of the sound to the last hit", () => {
    expect(getDuration(chart)).toBeCloseTo(6.75);
    expect(getDuration({ ...chart, start_s: 0.5 })).toBeCloseTo(6.25);
  });
});

describe("board", () => {
  it("shows a sequence until its hit", () => {
    const game = createGame(chart);
    expect([0, 3.99, 4, 6, 99].map((t) => getBoardIndex(game, t))).toEqual([
      0, 0, 1, 2, 2,
    ]);
  });

  it("announces an acceleration during the sequence before it", () => {
    const game = createGame(chart);
    expect([0, 1, 2].map((i) => isAccelerationNext(game, i))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("lights an open disc on its step and never a closed one", () => {
    const game = createGame(chart);
    expect(getLight(game, 2, 1.49)).toBeNull();
    expect(getLight(game, 2, 1.5)).toEqual({ sequence_index: 0, intensity: 1 });
    expect(getLight(game, 2, 2.2)).toBeNull();
    expect(getLight(game, 2, 4.75)).toBeNull();
    expect(getLight(game, 3, 5)?.sequence_index).toBe(1);
  });
});

describe("pinking chart", () => {
  it("covers the whole track", () => {
    const { sequences } = createGame(pinking_chart);
    expect(sequences).toHaveLength(60);
    expect(sequences[0].hit_s).toBeCloseTo(1.695);
    expect(sequences[sequences.length - 1].hit_s).toBeCloseTo(75.695);
  });
});

describe.each(CHARTS)("$title_id chart", (chart) => {
  const { sequences } = createGame(chart);
  const start_s = chart.start_s ?? 0;
  const end_s = tracks.find((t) => t.title_id === chart.title_id)!.duration;

  it("starts early and ends before the song", () => {
    expect(sequences[0].start_s).toBeGreaterThanOrEqual(start_s);
    expect(sequences[0].hit_s).toBeLessThan(start_s + 6);
    const last_hit_s = sequences[sequences.length - 1].hit_s;
    expect(last_hit_s).toBeLessThan(end_s - 1);
  });

  it("lasts about as long as the songs of the event", () => {
    expect(getDuration(chart)).toBeGreaterThan(70);
    expect(getDuration(chart)).toBeLessThan(110);
  });

  it("starts the sound during the count-in, not before", () => {
    const lead_s = chart.first_beat_s - start_s;
    expect(lead_s).toBeGreaterThanOrEqual(0);
    expect(lead_s).toBeLessThanOrEqual((4 * 60) / chart.bpm);
  });

  it("can be played without a miss", () => {
    const game = sequences.reduce(
      (current, { hit_s }) => press(current, hit_s),
      createGame(chart),
    );
    expect(getResult(game)).toMatchObject({
      perfect: sequences.length,
      fail: 0,
      rank: "S+",
    });
  });

  it("stays on the beat grid", () => {
    chart.sequences.forEach(({ start_beat }) => {
      expect(Number.isInteger(start_beat * 4)).toBe(true);
    });
  });

  it("lights the first disc of a sequence after the previous one", () => {
    sequences.slice(1).forEach((sequence, index) => {
      expect(sequence.start_s).toBeGreaterThan(sequences[index].start_s);
    });
  });

  it("only uses known discs, in order", () => {
    sequences.forEach(({ open_discs }) => {
      expect(open_discs.length).toBeGreaterThan(0);
      expect(open_discs).toEqual(
        [1, 2, 3, 4, 5, 6].filter((disc) => open_discs.includes(disc)),
      );
    });
  });

  it("never has two hits in the same window", () => {
    sequences.slice(1).forEach((sequence, index) => {
      expect(sequence.hit_s - sequences[index].hit_s).toBeGreaterThan(
        2 * PERFECT_WINDOW_S,
      );
    });
  });

  it.each([0.5, 1, 2])("never gives an S for %i presses per second", (rate) => {
    const phases = Array.from({ length: 50 }, (_, i) => i / 50 / rate);

    phases.forEach((phase_s) => {
      let game = createGame(chart);
      for (let time_s = start_s + phase_s; time_s < end_s; time_s += 1 / rate) {
        game = press(game, time_s);
      }
      expect(["S", "S+"]).not.toContain(getResult(advance(game, end_s)).rank);
    });
  });

  it("never has a light before the last hit", () => {
    // The transcribed one does, in one place.
    if (chart === pinking_chart) return;
    sequences.slice(1).forEach(({ start_s }, index) => {
      expect(start_s - sequences[index].hit_s).toBeGreaterThan(-0.001);
    });
  });
});
