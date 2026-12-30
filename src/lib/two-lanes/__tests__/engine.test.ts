import { describe, expect, it } from "vitest";
import { getBotActions } from "../bot";
import {
  MAX_SCORE,
  advance,
  createGame,
  getHeroLane,
  getLastTime,
  getResult,
  press,
  release,
} from "../engine";
import { Pattern, readPatterns } from "../notation";
import { apt_level } from "../levels/apt";
import { burning_desires_level } from "../levels/burning-desires";
import { no_batidao_level } from "../levels/no-batidao";
import { getLesson, tutorial_level } from "../tutorial";
import { Level } from "../types";

// At 120 bpm, a step lasts 0.125 s.
const createLevel = (...patterns: Pattern[]): Level => ({
  ...tutorial_level,
  notes: readPatterns(patterns, 120),
});

const play = (level: Level, delay_s = 0) => {
  const game = createGame(level);
  getBotActions(level, delay_s).forEach(({ type, lane, time_s }) =>
    (type === "press" ? press : release)(game, lane, time_s),
  );
  advance(game, 1000);
  return getResult(game);
};

describe("notation", () => {
  it("places the notes in seconds, with their side", () => {
    const notes = readPatterns(
      [{ top: "x...q...........", bottom: "x..............." }],
      120,
    );
    expect(notes).toEqual([
      { type: "tap", lane: "top", time_s: 0, side: "right", is_linked: true },
      {
        type: "tap",
        lane: "bottom",
        time_s: 0,
        side: "right",
        is_linked: true,
      },
      { type: "tap", lane: "top", time_s: 0.5, side: "left", is_linked: false },
    ]);
  });

  it("reads several bars", () => {
    const notes = readPatterns(
      [{ top: "................" }, { top: "....x..........." }],
      120,
    );
    expect(notes[0].time_s).toBe(2.5);
  });

  it("refuses a wrong length, an unknown symbol and a hold without end", () => {
    expect(() => readPatterns([{ top: "x..." }], 120)).toThrow();
    expect(() => readPatterns([{ top: "?..............." }], 120)).toThrow();
    expect(() => readPatterns([{ top: "[..............." }], 120)).toThrow();
  });
});

describe("a perfect player", () => {
  it.each([
    ["the tutorial", tutorial_level],
    ["Burning Desires", burning_desires_level],
    ["NO BATIDÃO", no_batidao_level],
    ["APT.", apt_level],
  ])("gets everything in %s", (_name, level) => {
    const result = play(level);
    expect(result.counts.miss).toBe(0);
    expect(result).toMatchObject({ rank: "S+", accuracy: 100 });
    expect(result.score).toBe(MAX_SCORE);
  });

  it("keeps the combo but loses accuracy when late", () => {
    const result = play(burning_desires_level, 0.06);
    expect(result.counts.miss).toBe(0);
    expect(result.accuracy).toBeLessThan(100);
  });
});

describe.each([burning_desires_level, no_batidao_level, apt_level])("$title", (level) => {
  const { notes, bpm } = level;

  it("has every kind of enemy, and both sides", () => {
    expect(new Set(notes.map(({ type }) => type)).size).toBe(6);
    expect(new Set(notes.map(({ side }) => side)).size).toBe(2);
  });

  it("can't be passed by pressing regularly without listening", () => {
    [1, 2, 4].forEach((steps) => {
      const game = createGame(level, true);
      const step_s = (60 / bpm / 4) * steps;
      for (let time_s = 0; time_s < getLastTime(level); time_s += step_s) {
        (["top", "bottom"] as const).forEach((lane) => {
          press(game, lane, time_s);
          release(game, lane, time_s + 0.03);
        });
      }
      expect(["S+", "S", "A"]).not.toContain(getResult(game).rank);
    });
  });
});

describe("tutorial", () => {
  it("explains each lesson in turn", () => {
    expect(getLesson(-2)).toBe("tap");
    expect(getLesson(60)).toBe("duo");
  });
});

describe("press", () => {
  const level = createLevel({
    top: "....x...........",
    bottom: "............x...",
  });

  it("judges the distance to the note", () => {
    const deltas = [0.02, -0.07, 0.11];
    const judgements = deltas.map((delta) => {
      const events = press(createGame(level), "top", 0.5 + delta);
      return events[0].type === "judged" && events[0].judgement;
    });
    expect(judgements).toEqual(["perfect", "great", "good"]);
  });

  it("does nothing on the wrong lane or far from a note", () => {
    const game = createGame(level);
    expect(press(game, "bottom", 0.5)[0].type).toBe("swing");
    expect(press(game, "top", 0.3)[0].type).toBe("swing");
    expect(game.combo).toBe(0);
    expect(game.life).toBe(100);
  });

  it("hits one note at a time", () => {
    const game = createGame(level);
    press(game, "top", 0.5);
    press(game, "top", 0.52);
    expect(getResult(game).counts.perfect).toBe(1);
  });
});

describe("a missed note", () => {
  it("costs life and the combo", () => {
    const game = createGame(createLevel({ bottom: "x...x..........." }));
    press(game, "bottom", 0);
    advance(game, 0.7);
    expect(game).toMatchObject({ combo: 0, max_combo: 1, life: 88 });
  });

  it("ends the game when no life is left, except in the tutorial", () => {
    const level = createLevel(
      { bottom: "x.x.x.x.x.x.x.x." },
      { bottom: "x.x............." },
    );
    const lost = createGame(level);
    const events = advance(lost, 10);
    expect(events[events.length - 1].type).toBe("game-over");
    expect(getResult(lost)).toMatchObject({ is_over: true, rank: null });

    const safe = createGame(level, true);
    advance(safe, 10);
    expect(safe.is_over).toBe(false);
  });
});

describe("hold", () => {
  const level = createLevel({
    bottom: "[=======].......",
    top: "....x...........",
  });

  it("lets the other lane be played", () => {
    const game = createGame(level);
    press(game, "bottom", 0);
    press(game, "top", 0.5);
    release(game, "top", 0.55);
    release(game, "bottom", 1);
    expect(getResult(game).counts.perfect).toBe(3);
  });

  it("is lost when released early, forgiven when released late", () => {
    const early = createGame(level);
    press(early, "bottom", 0);
    release(early, "bottom", 0.4);
    expect(getResult(early).counts.miss).toBe(1);

    const late = createGame(level);
    press(late, "bottom", 0);
    press(late, "top", 0.5);
    advance(late, 1.5);
    expect(getResult(late).counts).toMatchObject({ perfect: 2, good: 1 });
  });

  it("counts a missed start only once", () => {
    const game = createGame(createLevel({ bottom: "[=======]......." }));
    advance(game, 5);
    expect(game.life).toBe(88);
  });
});

describe("trap", () => {
  const level = createLevel({ bottom: "....^..........." });

  it("hurts a hero who stays on its lane", () => {
    const game = createGame(level);
    advance(game, 1);
    expect(getResult(game).counts.miss).toBe(1);
  });

  it("is avoided by a jump, even a little late", () => {
    [0.3, 0.55].forEach((time_s) => {
      const game = createGame(level);
      press(game, "top", time_s);
      release(game, "top", time_s + 0.05);
      advance(game, 1);
      expect([time_s, getResult(game).counts.miss]).toEqual([time_s, 0]);
    });
  });

  it("lets the hero fall back after the jump", () => {
    const game = createGame(level);
    press(game, "top", 0);
    expect(getHeroLane(game, 0.2)).toBe("top");
    release(game, "top", 0.1);
    expect(getHeroLane(game, 0.6)).toBe("bottom");
  });
});

describe("series and giant", () => {
  it("counts a series as a single hit in the combo", () => {
    const game = createGame(createLevel({ middle: "m...+...+......." }));
    [0, 0.5, 1].forEach((time_s, i) =>
      press(game, i % 2 ? "top" : "bottom", time_s),
    );
    expect(game.combo).toBe(1);
    expect(getResult(game).counts.perfect).toBe(3);
  });

  it("beats a giant with enough presses only", () => {
    const level = createLevel({ middle: "G=======g......." });
    const hit = (count: number) => {
      const game = createGame(level);
      for (let i = 0; i < count; i++) press(game, "top", i * 0.1);
      advance(game, 2);
      return getResult(game).counts;
    };
    expect(hit(5).perfect).toBe(1);
    expect(hit(4).miss).toBe(1);
  });
});
