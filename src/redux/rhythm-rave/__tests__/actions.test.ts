import { beforeEach, describe, expect, it, vi } from "vitest";
import { RhythmRaveRepositoryInMemory } from "../../../repositories/rhythm-rave.repository.in-memory";
import { GameResult } from "../../../lib/rhythm-rave/types";
import {
  $rhythm_rave_fetch_best_scores,
  $rhythm_rave_fetch_if_announcement_seen,
  $rhythm_rave_fetch_leaderboard,
  $rhythm_rave_mark_announcement_seen,
  $rhythm_rave_save_result,
  $rhythm_rave_set_player_name,
} from "../actions";

const user = { id: "user-1", email: "user@test.com" };
const failure = { error: true, code: "UNKNOWN_ERROR", message: "offline" };

const resultOf = (perfect: number): GameResult => ({
  title_id: "pinking",
  perfect,
  fail: 60 - perfect,
  total: 60,
  rank: perfect >= 45 ? "S" : "A",
});

describe("$rhythm_rave_save_result", () => {
  let repository: RhythmRaveRepositoryInMemory;

  const save = (result: GameResult, signed_in = true) => {
    const state = {
      di: { RhythmRaveRepository: repository },
      auth: { user: signed_in ? user : null },
    };
    return $rhythm_rave_save_result(result)(
      vi.fn() as any,
      () => state as any,
      undefined,
    );
  };

  const stored = () => repository.scores[`${user.id}/pinking`];

  beforeEach(() => {
    repository = new RhythmRaveRepositoryInMemory();
  });

  it("stores a first score", async () => {
    const best = { perfect: 30, total: 60, rank: "A" };
    expect(await save(resultOf(30))).toEqual({
      status: "saved",
      is_new_best: true,
      best,
    });
    expect(stored()).toEqual(best);
  });

  it("replaces a beaten score", async () => {
    await save(resultOf(30));
    expect(await save(resultOf(50))).toMatchObject({ is_new_best: true });
    expect(stored()).toMatchObject({ perfect: 50, rank: "S" });
  });

  it.each([30, 50])("keeps the best of 50 after a %i", async (n) => {
    await save(resultOf(50));
    const best = stored();
    expect(await save(resultOf(n))).toEqual({
      status: "saved",
      is_new_best: false,
      best,
    });
    expect(stored()).toBe(best);
  });

  it("does not count a first game without a perfect as a best", async () => {
    expect(await save(resultOf(0))).toMatchObject({ is_new_best: false });
    expect(stored()).toBeUndefined();
  });

  it("does not touch the database for a signed-out player", async () => {
    const save_if_best = vi.spyOn(repository, "save_if_best");
    expect(await save(resultOf(50), false)).toEqual({ status: "signed_out" });
    expect(save_if_best).not.toHaveBeenCalled();
  });

  it("reports a failed save, returned or thrown", async () => {
    const save_if_best = vi.spyOn(repository, "save_if_best");
    save_if_best.mockResolvedValueOnce(failure as any);
    expect(await save(resultOf(50))).toEqual({ status: "error" });

    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    save_if_best.mockRejectedValueOnce(new Error("offline"));
    expect(await save(resultOf(50))).toEqual({ status: "error" });
  });
});

describe("$rhythm_rave_fetch_best_scores", () => {
  const best = { perfect: 46, total: 60, rank: "S" as const };

  const fetchScores = (
    repository: RhythmRaveRepositoryInMemory,
    is_in = true,
  ) =>
    $rhythm_rave_fetch_best_scores()(
      vi.fn() as any,
      () =>
        ({
          di: { RhythmRaveRepository: repository },
          auth: { user: is_in ? user : null },
        }) as any,
      undefined,
    );

  it("returns only the scores of the player", async () => {
    const repository = new RhythmRaveRepositoryInMemory();
    repository.scores = { "user-1/pinking": best, "user-2/other": best };
    expect(await fetchScores(repository)).toEqual({ pinking: best });
  });

  it("returns nothing for a signed-out player, without a read", async () => {
    const repository = new RhythmRaveRepositoryInMemory();
    const fetch = vi.spyOn(repository, "fetch_best_scores");
    expect(await fetchScores(repository, false)).toEqual({});
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns nothing when the scores can't be read", async () => {
    const repository = new RhythmRaveRepositoryInMemory();
    vi.spyOn(repository, "fetch_best_scores").mockResolvedValue(failure as any);
    expect(await fetchScores(repository)).toEqual({});
  });
});

describe("the leaderboards", () => {
  const title_id = "rhythm-rave-event-theme-pinking";
  const score = { perfect: 50, total: 60, rank: "S" as const };
  let repository: RhythmRaveRepositoryInMemory;

  const run = (thunk: any, user_id: string | null) => {
    const state = {
      di: { RhythmRaveRepository: repository },
      auth: { user: user_id ? { id: user_id } : null },
    };
    const dispatch = (action: any): any =>
      action(dispatch, () => state, undefined);
    return dispatch(thunk);
  };
  const save = (user_id: string, perfect: number) =>
    run(
      $rhythm_rave_save_result({ ...resultOf(perfect), title_id }),
      user_id,
    );
  const read = (user_id: string | null) =>
    run($rhythm_rave_fetch_leaderboard(title_id), user_id);

  beforeEach(() => {
    repository = new RhythmRaveRepositoryInMemory();
  });

  it("list a new best score under a generated name", async () => {
    await save("user-1", 50);
    await save("user-2", 60);
    await save("user-2", 10);

    const { players, me } = await read("user-1");
    expect(players).toMatchObject([
      { user_id: "user-2", perfect: 60, position: 1 },
      { user_id: "user-1", perfect: 50, position: 2 },
    ]);
    expect(me).toEqual(players[1]);
    expect(me.name).toMatch(/^[a-z]+-[a-z]+-[a-z]+$/);
    expect((await read(null)).me).toBeNull();
  });

  it("list the scores made before they existed", async () => {
    repository.scores = { [`user-1/${title_id}`]: score };
    await run($rhythm_rave_fetch_best_scores(), "user-1");
    await vi.waitFor(async () =>
      expect((await read("user-1")).me).toMatchObject({ perfect: 50 }),
    );
  });

  it("show the name that the player chose", async () => {
    await save("user-1", 50);
    expect(await run($rhythm_rave_set_player_name("Zoe"), "user-1")).toBe(true);
    await save("user-1", 55);
    expect((await read("user-1")).me).toMatchObject({
      name: "Zoe",
      perfect: 55,
    });
  });

  it("never lose a saved score when they can't be written", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(repository, "publish_scores").mockRejectedValue(new Error("x"));
    expect(await save("user-1", 50)).toMatchObject({ status: "saved" });
    vi.mocked(console.error).mockRestore();
  });

  it("report a failure to read them or to save a name", async () => {
    vi.spyOn(repository, "fetch_leaderboard").mockResolvedValue(failure as any);
    vi.spyOn(repository, "set_player_name").mockResolvedValue(failure as any);
    expect(await read("user-1")).toBeNull();
    expect(await run($rhythm_rave_set_player_name("Zoe"), "user-1")).toBe(
      false,
    );
  });
});

describe("the announcement of the game", () => {
  it("is seen once it has been marked as such", async () => {
    const storage = new Map<string, string>();
    const state = {
      di: {
        LocalstorageService: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value),
        },
      },
    };
    const run = (thunk: any) => thunk(vi.fn(), () => state, undefined);

    expect(await run($rhythm_rave_fetch_if_announcement_seen())).toBe(false);
    run($rhythm_rave_mark_announcement_seen());
    expect(await run($rhythm_rave_fetch_if_announcement_seen())).toBe(true);
  });
});
