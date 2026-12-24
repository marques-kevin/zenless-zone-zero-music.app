import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore";
import { FirebaseService } from "@/services/firebase.service";
import {
  IRhythmRaveRepository,
  RhythmRaveBestScore,
} from "@/interfaces/IRhythmRaveRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";

/** Best scores live in the user's own document, one entry per track. */
export class RhythmRaveRepositoryFirebase implements IRhythmRaveRepository {
  constructor(private firebase: FirebaseService) {}

  private getUserRef(user_id: string) {
    return doc(getFirestore(this.firebase.getInstance()), "users", user_id);
  }

  async fetch_best_score(params: {
    user_id: string;
    title_id: string;
  }): Promise<IRepositoryResponse<RhythmRaveBestScore | null>> {
    try {
      const snapshot = await getDoc(this.getUserRef(params.user_id));
      const scores = snapshot.data()?.rhythm_rave as
        | Record<string, RhythmRaveBestScore>
        | undefined;

      return { error: false, data: scores?.[params.title_id] ?? null };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }

  async store_best_score(params: {
    user_id: string;
    title_id: string;
    score: RhythmRaveBestScore;
  }): Promise<IRepositoryResponse<null>> {
    try {
      // The document also holds the profile picture: merge, never replace.
      await setDoc(
        this.getUserRef(params.user_id),
        { rhythm_rave: { [params.title_id]: params.score } },
        { merge: true }
      );

      return { error: false, data: null };
    } catch (error: any) {
      return { error: true, code: "UNKNOWN_ERROR", message: error.message };
    }
  }
}
