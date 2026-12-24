import { beforeEach, describe, expect, it, vi } from "vitest";
import { RhythmRaveRepositoryInMemory } from "../../../repositories/rhythm-rave.repository.in-memory";
import { GameResult } from "../../../lib/rhythm-rave/types";
import { $rhythm_rave_save_result } from "../actions";

const user = { id: "user-1", email: "user@test.com" };
const key = { user_id: user.id, title_id: "pinking" };
const failure = { error: true, code: "UNKNOWN_ERROR", message: "offline" };

const resultOf = (perfect: number): GameResult => ({
  title_id: key.title_id,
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
      undefined
    );
  };

  const stored = async () => {
    const response = await repository.fetch_best_score(key);
    return response.error ? null : response.data;
  };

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
    expect(await stored()).toEqual(best);
  });

  it("replaces a beaten score", async () => {
    await save(resultOf(30));
    expect(await save(resultOf(50))).toMatchObject({ is_new_best: true });
    expect(await stored()).toMatchObject({ perfect: 50, rank: "S" });
  });

  it.each([30, 50])("writes nothing for %i when the best is 50", async (n) => {
    await save(resultOf(50));
    const store = vi.spyOn(repository, "store_best_score");
    expect(await save(resultOf(n))).toMatchObject({
      status: "saved",
      is_new_best: false,
      best: { perfect: 50 },
    });
    expect(store).not.toHaveBeenCalled();
  });

  it("does not count a first game without a perfect as a best", async () => {
    expect(await save(resultOf(0))).toMatchObject({ is_new_best: false });
    expect(await stored()).toBeNull();
  });

  it("does not touch the database for a signed-out player", async () => {
    const fetch = vi.spyOn(repository, "fetch_best_score");
    const store = vi.spyOn(repository, "store_best_score");
    expect(await save(resultOf(50), false)).toEqual({ status: "signed_out" });
    expect(fetch).not.toHaveBeenCalled();
    expect(store).not.toHaveBeenCalled();
  });

  it("writes nothing when the current best cannot be read", async () => {
    vi.spyOn(repository, "fetch_best_score").mockResolvedValue(failure as any);
    const store = vi.spyOn(repository, "store_best_score");
    expect(await save(resultOf(50))).toEqual({ status: "error" });
    expect(store).not.toHaveBeenCalled();
  });

  it("reports a failed write, returned or thrown", async () => {
    const store = vi.spyOn(repository, "store_best_score");
    store.mockResolvedValueOnce(failure as any);
    expect(await save(resultOf(50))).toEqual({ status: "error" });

    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    store.mockRejectedValueOnce(new Error("offline"));
    expect(await save(resultOf(50))).toEqual({ status: "error" });
  });
});
