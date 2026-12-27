import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from "firebase/firestore";
import { FirebaseService } from "@/services/firebase.service";
import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";
import { compareToBest } from "@/lib/rhythm-rave/best-score";
import {
  getLeaderboardEntries,
  Leaderboard,
  LEADERBOARD_SIZE,
  LeaderboardEntry,
  rankPlayers,
} from "@/lib/rhythm-rave/leaderboard";
import { getDefaultPlayerName } from "@/lib/rhythm-rave/player-name";

const LEADERBOARDS = "rhythm-rave-leaderboards";

/**
 * Best scores live in the user's own document, one entry per song. That document
 * is private: the leaderboards are public copies, one document per player in
 * rhythm-rave-leaderboards/{title_id}/players.
 */
export class RhythmRaveRepositoryFirebase implements IRhythmRaveRepository {
  constructor(private firebase: FirebaseService) {}

  async fetch_best_scores(params: {
    user_id: string;
  }): Promise<IRepositoryResponse<Record<string, RhythmRaveBestScore>>> {
    try {
      const firestore = getFirestore(this.firebase.getInstance());
      const snapshot = await getDoc(doc(firestore, "users", params.user_id));

      return { error: false, data: snapshot.data()?.rhythm_rave ?? {} };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }

  async save_if_best(params: {
    user_id: string;
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<RhythmRaveSavedScore>> {
    try {
      const firestore = getFirestore(this.firebase.getInstance());
      const user_ref = doc(firestore, "users", params.user_id);

      const data = await runTransaction(firestore, async (transaction) => {
        const snapshot = await transaction.get(user_ref);
        const saved = compareToBest(
          params.score,
          snapshot.data()?.rhythm_rave?.[params.title_id],
        );

        if (saved.is_new_best) {
          // The document also holds the profile picture: merge, never replace.
          transaction.set(
            user_ref,
            { rhythm_rave: { [params.title_id]: params.score } },
            { merge: true },
          );
        }

        return saved;
      });

      return { error: false, data };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }

  async fetch_leaderboard(params: {
    title_id: string;
    user_id: string | null;
  }): Promise<IRepositoryResponse<Leaderboard>> {
    try {
      const firestore = getFirestore(this.firebase.getInstance());
      const players_ref = collection(
        firestore,
        LEADERBOARDS,
        params.title_id,
        "players",
      );
      const snapshot = await getDocs(
        query(players_ref, orderBy("perfect", "desc"), limit(LEADERBOARD_SIZE)),
      );
      const players = rankPlayers(
        snapshot.docs.map((player) => ({
          ...(player.data() as LeaderboardEntry),
          user_id: player.id,
        })),
      );

      const { user_id } = params;
      const listed = players.find((player) => player.user_id === user_id);
      if (listed || !user_id || players.length < LEADERBOARD_SIZE) {
        return { error: false, data: { players, me: listed ?? null } };
      }

      const mine = (await getDoc(doc(players_ref, user_id))).data() as
        | LeaderboardEntry
        | undefined;
      if (!mine) return { error: false, data: { players, me: null } };

      const better = await getCountFromServer(
        query(players_ref, where("perfect", ">", mine.perfect)),
      );
      const position = better.data().count + 1;

      return {
        error: false,
        data: { players, me: { ...mine, user_id, position } },
      };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }

  publish_scores(params: { user_id: string }) {
    return this.write_leaderboards(params.user_id);
  }

  set_player_name(params: { user_id: string; player_name: string }) {
    return this.write_leaderboards(params.user_id, params.player_name);
  }

  private async write_leaderboards(
    user_id: string,
    new_name?: string,
  ): Promise<IRepositoryResponse<null>> {
    try {
      const firestore = getFirestore(this.firebase.getInstance());
      const user_ref = doc(firestore, "users", user_id);

      await runTransaction(firestore, async (transaction) => {
        const user = (await transaction.get(user_ref)).data();
        const name =
          new_name ?? user?.player_name ?? getDefaultPlayerName(user_id);

        const entries = await Promise.all(
          Object.entries(
            getLeaderboardEntries(name, user?.rhythm_rave ?? {}),
          ).map(async ([title_id, entry]) => {
            const ref = doc(
              firestore,
              LEADERBOARDS,
              title_id,
              "players",
              user_id,
            );
            return { ref, entry, current: (await transaction.get(ref)).data() };
          }),
        );

        if (new_name !== undefined) {
          transaction.set(user_ref, { player_name: new_name }, { merge: true });
        }
        entries.forEach(({ ref, entry, current }) => {
          const is_up_to_date =
            current?.name === entry.name &&
            current.perfect === entry.perfect &&
            current.total === entry.total;
          if (!is_up_to_date) transaction.set(ref, entry);
        });
      });

      return { error: false, data: null };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }
}
