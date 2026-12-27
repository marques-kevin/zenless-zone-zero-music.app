import { ThunkAction } from "redux-thunk";
import { Leaderboard } from "@/lib/rhythm-rave/leaderboard";
import { GameResult } from "@/lib/rhythm-rave/types";
import {
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
import { RootState } from "../store";

export type SaveResultOutcome =
  | { status: "signed_out" }
  | { status: "error" }
  | ({ status: "saved" } & RhythmRaveSavedScore);

/**
 * The leaderboards are only a copy of the best scores. A failure is not shown:
 * they are brought up to date again the next time the game is opened.
 */
const $rhythm_rave_publish_scores =
  (): ThunkAction<Promise<void>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return;

    try {
      const published = await di.RhythmRaveRepository.publish_scores({
        user_id: auth.user.id,
      });
      if (published.error) console.error(published.message);
    } catch (error) {
      console.error(error);
    }
  };

/**
 * Keeps the result of a signed-in player when it beats their best score.
 * Never throws, and never asks to sign in.
 */
export const $rhythm_rave_save_result =
  (
    result: GameResult,
  ): ThunkAction<Promise<SaveResultOutcome>, RootState, any, any> =>
  async (dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return { status: "signed_out" };

    try {
      const saved = await di.RhythmRaveRepository.save_if_best({
        user_id: auth.user.id,
        title_id: result.title_id,
        score: {
          perfect: result.perfect,
          total: result.total,
          rank: result.rank,
        },
      });
      if (saved.error) return { status: "error" };

      if (saved.data.is_new_best) {
        await dispatch($rhythm_rave_publish_scores());
      }

      return { status: "saved", ...saved.data };
    } catch (error) {
      console.error(error);
      return { status: "error" };
    }
  };

/**
 * Best scores of a signed-in player, by title_id. Empty when they can't be
 * read: the player can still play.
 */
export const $rhythm_rave_fetch_best_scores =
  (): ThunkAction<
    Promise<Record<string, RhythmRaveBestScore>>,
    RootState,
    any,
    any
  > =>
  async (dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return {};

    try {
      const scores = await di.RhythmRaveRepository.fetch_best_scores({
        user_id: auth.user.id,
      });
      if (scores.error) return {};

      // Scores made before the leaderboards existed, or not published in time.
      if (Object.keys(scores.data).length > 0) {
        dispatch($rhythm_rave_publish_scores());
      }

      return scores.data;
    } catch (error) {
      console.error(error);
      return {};
    }
  };

/** Public leaderboard of a song, null when it can't be read. */
export const $rhythm_rave_fetch_leaderboard =
  (
    title_id: string,
  ): ThunkAction<Promise<Leaderboard | null>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();

    try {
      const leaderboard = await di.RhythmRaveRepository.fetch_leaderboard({
        title_id,
        user_id: auth.user?.id ?? null,
      });
      return leaderboard.error ? null : leaderboard.data;
    } catch (error) {
      console.error(error);
      return null;
    }
  };

/** Returns false when the name could not be saved. */
export const $rhythm_rave_set_player_name =
  (player_name: string): ThunkAction<Promise<boolean>, RootState, any, any> =>
  async (_dispatch, getState) => {
    const { di, auth } = getState();
    if (!auth.user) return false;

    try {
      const saved = await di.RhythmRaveRepository.set_player_name({
        user_id: auth.user.id,
        player_name,
      });
      return !saved.error;
    } catch (error) {
      console.error(error);
      return false;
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
