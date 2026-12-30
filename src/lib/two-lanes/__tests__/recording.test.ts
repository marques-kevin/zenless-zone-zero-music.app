import { describe, expect, it } from "vitest";
import { getBotActions } from "../bot";
import { createGame, getResult } from "../engine";
import { getHighlight } from "../highlight";
import { pinking_level } from "../levels/pinking";
import { getOutro } from "../outro";
import { Action, applyAction, playAction } from "../recording";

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

describe("the best moment", () => {
  const bar_s = 240 / pinking_level.bpm;

  it("lasts about 15 seconds, on whole bars", () => {
    const { from_s, to_s } = getHighlight(playBadly(1, 0).game);
    expect(to_s - from_s).toBeGreaterThanOrEqual(14);
    expect(to_s - from_s).toBeLessThanOrEqual(17);
    expect(from_s % bar_s).toBe(0);
  });

  it("avoids the missed enemies", () => {
    const play = (is_missed: (time_s: number) => boolean) => {
      const game = createGame(pinking_level);
      getBotActions(pinking_level).forEach((action) => {
        if (!is_missed(action.time_s)) applyAction(game, action);
      });
      applyAction(game, { type: "advance", time_s: 99 });
      return getHighlight(game);
    };
    const { from_s, to_s } = play(() => false);
    const other = play((time_s) => time_s > from_s + 2 && time_s < from_s + 6);
    expect(other).not.toEqual({ from_s, to_s });
  });

  it("stays in a game lost early", () => {
    const game = createGame(pinking_level);
    applyAction(game, { type: "advance", time_s: 7 });
    expect(game.is_over).toBe(true);
    expect(getHighlight(game)).toEqual({ from_s: 0, to_s: 4 * bar_s });
  });
});
