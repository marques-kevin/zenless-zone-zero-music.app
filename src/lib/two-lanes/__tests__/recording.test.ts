import { describe, expect, it } from "vitest";
import { getBotActions } from "../bot";
import { createGame, getResult } from "../engine";
import { pinking_level } from "../levels/pinking";
import { getOutro } from "../outro";
import { Action, applyAction, getSpan, playAction } from "../recording";

/** The same numbers on each run. */
const createRandom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** A player who is late, early, forgets notes and pauses, on a slow screen. */
const playBadly = (seed: number, mistakes: number) => {
  const random = createRandom(seed);
  const game = createGame(pinking_level);
  const actions: Action[] = [];
  const inputs = getBotActions(pinking_level)
    .filter(() => random() > mistakes)
    .map((input) => ({
      ...input,
      time_s: input.time_s + (random() - 0.5) * (0.06 + mistakes),
    }))
    .sort((a, b) => a.time_s - b.time_s);

  let next = 0;
  for (let time_s = -3; time_s < getOutro(pinking_level).end_s;) {
    time_s += 0.004 + random() * 0.05;
    // A press reaches the game after a frame that is already past it.
    while (next < inputs.length && inputs[next].time_s <= time_s - 0.01) {
      playAction(game, actions, inputs[next++]);
    }
    playAction(game, actions, { type: "advance", time_s });
    if (random() < 0.002) playAction(game, actions, { type: "let-go", time_s });
  }
  return { game, actions };
};

describe("a recorded game", () => {
  it.each([
    [1, 0],
    [2, 0.02],
    [3, 0.05],
    [4, 0.1],
    [5, 0.3],
  ])("gives the same one again (%i)", (seed, mistakes) => {
    const { game, actions } = playBadly(seed, mistakes);
    const again = createGame(pinking_level);
    actions.forEach((action) => applyAction(again, action));
    expect(getResult(again)).toEqual(getResult(game));
    expect(again.targets).toEqual(game.targets);
    expect(again.life).toBe(game.life);
  });

  it("keeps only what matters", () => {
    const { actions } = playBadly(1, 0);
    expect(actions.length).toBeLessThan(2000);
  });
});

describe("the video of a game", () => {
  it("goes from the calm before the countdown to the end", () => {
    const { actions } = playBadly(1, 0);
    const span = getSpan({ level: pinking_level, actions }, false);
    expect(span.from_s).toBe(-3);
    expect(span.to_s).toBe(getOutro(pinking_level).end_s);
  });

  it("stops a little after the last blow of a lost game", () => {
    const game = createGame(pinking_level);
    const actions: Action[] = [];
    for (let time_s = 0; !game.is_over; time_s += 0.02) {
      playAction(game, actions, { type: "advance", time_s });
    }
    const lost_s = Math.max(...game.targets.map(({ judged_s }) => judged_s));
    const { to_s } = getSpan({ level: pinking_level, actions }, true);
    expect(to_s).toBeGreaterThan(lost_s);
    expect(to_s).toBeLessThan(lost_s + 1);
  });
});
