import { doc, getFirestore, runTransaction } from "firebase/firestore";
import { FirebaseService } from "@/services/firebase.service";
import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
  RhythmRaveSavedScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";
import { compareToBest } from "@/lib/rhythm-rave/best-score";

/** Best scores live in the user's own document, one entry per track. */
export class RhythmRaveRepositoryFirebase implements IRhythmRaveRepository {
  constructor(private firebase: FirebaseService) {}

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
}
