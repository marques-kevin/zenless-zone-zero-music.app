import { expect, it } from "vitest";
import { i_ask_level } from "../../../lib/two-lanes/levels/i-ask";
import {
  advance,
  createGame,
  press,
  release,
} from "../../../lib/two-lanes/engine";
import { readPatterns } from "../../../lib/two-lanes/notation";
import { getHits, isHit } from "../hits";

it("plays one sound per time, even with both lanes", () => {
  const hits = getHits(i_ask_level);
  expect(new Set(hits).size).toBe(hits.length);
  expect(hits).toContain(
    Math.max(...i_ask_level.notes.map(({ time_s }) => time_s)),
  );
});

it("sounds when a press hits an enemy, not when it hits nothing", () => {
  const game = createGame(i_ask_level);
  const first = i_ask_level.notes[0];
  if (!("lane" in first)) throw new Error("Expected a lane");
  const other = first.lane === "top" ? "bottom" : "top";
  expect(isHit(press(game, first.lane, first.time_s - 1))).toBe(false);
  expect(isHit(press(game, other, first.time_s))).toBe(false);
  expect(isHit(press(game, first.lane, first.time_s + 0.02))).toBe(true);
  // The next enemies are missed by then, and nothing is close.
  expect(isHit(press(createGame(i_ask_level), "top", 0.0001 + 999))).toBe(
    false,
  );
});

it("sounds when a hold is let go in time", () => {
  const notes = readPatterns([{ bottom: "[=======]......." }], 120);
  const [hold] = notes;
  if (hold.type !== "hold") throw new Error("Expected a hold");
  const start = () => {
    const game = createGame({ ...i_ask_level, notes });
    press(game, "bottom", hold.time_s);
    return game;
  };
  expect(isHit(release(start(), "bottom", hold.end_s + 0.05))).toBe(true);
  // Too early: it is missed.
  expect(isHit(release(start(), "bottom", hold.end_s - 0.4))).toBe(false);
  // Never let go: nothing to answer.
  expect(isHit(advance(start(), hold.end_s + 0.2))).toBe(false);
});
