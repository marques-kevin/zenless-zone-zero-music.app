import { ThunkAction } from "redux-thunk";
import { GameResult } from "@/lib/rhythm-rave/types";
import { RhythmRaveBestScore } from "@/interfaces/IRhythmRaveRepository";
import { RootState } from "../store";

export type SaveResultOutcome =
  | { status: "signed_out" }
  | { status: "error" }
  | { status: "saved"; is_new_best: boolean; best: RhythmRaveBestScore };

/**
 * Keeps the result of a signed-in player when it beats their best score, the
 * highest number of perfect hits. Never throws, and never asks to sign in.
 */
export const $rhythm_rave_save_result =
  (
    result: GameResult
  ): ThunkAction<Promise<SaveResultOutcome>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return { status: "signed_out" };

    const key = { user_id: auth.user.id, title_id: result.title_id };

    try {
      const current = await di.RhythmRaveRepository.fetch_best_score(key);
      // Without the current score, writing could replace a better one.
      if (current.error) return { status: "error" };

      const best: RhythmRaveBestScore = {
        perfect: result.perfect,
        total: result.total,
        rank: result.rank,
      };

      if (result.perfect <= (current.data?.perfect ?? 0)) {
        return {
          status: "saved",
          is_new_best: false,
          best: current.data ?? best,
        };
      }

      const stored = await di.RhythmRaveRepository.store_best_score({
        ...key,
        score: best,
      });
      if (stored.error) return { status: "error" };

      return { status: "saved", is_new_best: true, best };
    } catch (error) {
      console.error(error);
      return { status: "error" };
    }
  };
