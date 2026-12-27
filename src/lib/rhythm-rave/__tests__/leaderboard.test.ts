import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { CHARTS } from "../charts";
import { getLeaderboardEntries, rankPlayers } from "../leaderboard";
import { getDefaultPlayerName, parsePlayerName } from "../player-name";

describe("rankPlayers", () => {
  it("shares a position between equal scores", () => {
    const players = [60, 60, 58, 40].map((perfect, i) => ({
      user_id: String(i),
      name: "name",
      perfect,
      total: 60,
    }));
    expect(rankPlayers(players).map((p) => p.position)).toEqual([1, 1, 3, 4]);
  });
});

describe("getLeaderboardEntries", () => {
  it("keeps only the scores that can be compared", () => {
    const [first, second, third] = CHARTS;
    const total = first.sequences.length;
    expect(
      getLeaderboardEntries("Zoe", {
        [first.title_id]: { perfect: 5, total },
        [second.title_id]: { perfect: 5, total: 1000 },
        [third.title_id]: { perfect: 0, total: third.sequences.length },
        [`${first.title_id}--easy`]: { perfect: 5, total },
      }),
    ).toEqual({ [first.title_id]: { name: "Zoe", perfect: 5, total } });
  });

  it("has the same number of hits as the Firestore rules", () => {
    const rules = readFileSync("firestore.rules", "utf-8");
    const totals = [...rules.matchAll(/'(rhythm-rave-event-[\w-]+)': (\d+)/g)];
    expect(
      Object.fromEntries(totals.map(([, id, total]) => [id, Number(total)])),
    ).toEqual(
      Object.fromEntries(CHARTS.map((c) => [c.title_id, c.sequences.length])),
    );
  });
});

describe("player names", () => {
  it("are generated, allowed, stable and rarely the same", () => {
    const names = Array.from({ length: 1000 }, (_, i) =>
      getDefaultPlayerName(`user-${i}`),
    );
    names.forEach((name) => {
      expect(name).toMatch(/^[a-z]+-[a-z]+-[a-z]+$/);
      expect(parsePlayerName(name)).toBe(name);
    });
    expect(getDefaultPlayerName("user-1")).toBe(names[1]);
    expect(new Set(names).size).toBeGreaterThan(950);
  });

  it("are cleaned before they are saved", () => {
    expect(parsePlayerName("  Zoé   の été ")).toBe("Zoé の été");
  });

  it.each(["", "a", "-ab", "a".repeat(25), "<b>", "a/b", "a\u202Eb"])(
    "refuse %j",
    (text) => expect(parsePlayerName(text)).toBeNull(),
  );
});
