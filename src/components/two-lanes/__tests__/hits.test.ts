import { expect, it } from "vitest";
import { i_ask_level } from "../../../lib/two-lanes/levels/i-ask";
import { createGame, press } from "../../../lib/two-lanes/engine";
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
