import { ThunkAction } from "redux-thunk";
import { GameResult } from "@/lib/rhythm-rave/types";
import { RhythmRaveSavedScore } from "@/interfaces/IRhythmRaveRepository";
import { getScoreKey } from "../../lib/rhythm-rave/best-score";
import { RootState } from "../store";

export type SaveResultOutcome =
  | { status: "signed_out" }
  | { status: "error" }
  | ({ status: "saved" } & RhythmRaveSavedScore);

/**
 * Keeps the result of a signed-in player when it beats their best score.
 * Never throws, and never asks to sign in.
 */
export const $rhythm_rave_save_result =
  (
    result: GameResult,
  ): ThunkAction<Promise<SaveResultOutcome>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return { status: "signed_out" };

    try {
      const saved = await di.RhythmRaveRepository.save_if_best({
        user_id: auth.user.id,
        score_key: getScoreKey(result),
        score: {
          perfect: result.perfect,
          total: result.total,
          rank: result.rank,
        },
      });
      if (saved.error) return { status: "error" };

      return { status: "saved", ...saved.data };
    } catch (error) {
      console.error(error);
      return { status: "error" };
    }
  };
