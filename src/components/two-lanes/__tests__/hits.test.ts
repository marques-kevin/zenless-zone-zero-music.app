import { expect, it } from "vitest";
import { i_ask_level } from "../../../lib/two-lanes/levels/i-ask";
import { getHits } from "../hits";

it("plays one sound per time, even with both lanes", () => {
  const hits = getHits(i_ask_level);
  expect(new Set(hits).size).toBe(hits.length);
  expect(hits).toContain(
    Math.max(...i_ask_level.notes.map(({ time_s }) => time_s)),
  );
});
