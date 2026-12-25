import { ThunkAction } from "redux-thunk";
import { GameResult } from "@/lib/rhythm-rave/types";
import {
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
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

/**
 * Best scores of a signed-in player, by score key. Empty when they can't be
 * read: the player can still play.
 */
export const $rhythm_rave_fetch_best_scores =
  (): ThunkAction<
    Promise<Record<string, RhythmRaveBestScore>>,
    RootState,
    any,
    any
  > =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return {};

    try {
      const scores = await di.RhythmRaveRepository.fetch_best_scores({
        user_id: auth.user.id,
      });
      return scores.error ? {} : scores.data;
    } catch (error) {
      console.error(error);
      return {};
    }
  };

const ANNOUNCEMENT_SEEN_KEY = "rhythm_rave_announcement_was_seen";

export const $rhythm_rave_fetch_if_announcement_seen =
  (): ThunkAction<Promise<boolean>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di } = getState();
    return !!(await di.LocalstorageService.getItem(ANNOUNCEMENT_SEEN_KEY));
  };

/** Also called when the game is opened: it needs no announcement any more. */
export const $rhythm_rave_mark_announcement_seen =
  (): ThunkAction<void, RootState, any, any> => (_dispatch, getState) => {
    const { di } = getState();
    di.LocalstorageService.setItem(ANNOUNCEMENT_SEEN_KEY, "true");
  };
