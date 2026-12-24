import { FirebaseService } from "@/services/firebase.service";
import { FirebaseUtils } from "@/utils/FirebaseUtils";
import {
  arrayUnion,
  getFirestore,
  collection,
  doc,
  getDocs,
  query,
  where,
  runTransaction,
  Timestamp,
} from "firebase/firestore";

import {
  IAskMusicsRepository,
  SubmitAskMusicResult,
} from "@/interfaces/IAskMusicsRepository";
import { IRepositoryResponse } from "@/interfaces/IRepositoryResponse";
import { AskMusic, AskMusicStatus } from "@/types/ask-music.type";
import {
  encode_url_as_firestore_doc_id,
  normalize_youtube_url,
} from "@/utils/youtube-url";

type AskMusicDoc = {
  url: string;
  users: string[];
  status: AskMusicStatus;
  cancel_reason?: string;
  created_at: Timestamp;
  updated_at: Timestamp;
};

const map_doc_to_ask_music = (data: AskMusicDoc): AskMusic => ({
  url: data.url,
  users: data.users || [],
  status: data.status || "pending",
  cancel_reason: data.cancel_reason,
  created_at: data.created_at.toDate(),
  updated_at: data.updated_at.toDate(),
});

export class AskMusicsRepositoryFirebase
  extends FirebaseUtils
  implements IAskMusicsRepository
{
  constructor(private firebase: FirebaseService) {
    super();
  }

  private get_collection_ref() {
    const db = getFirestore(this.firebase.getInstance());
    return collection(db, "ask-musics");
  }

  /**
   * Creates the request, or joins it if another player already made it. The
   * transaction covers two players who submit the same song at the same time.
   */
  private async submit_request(params: {
    user_id: string;
    url: string;
  }): Promise<"submitted" | "already_requested"> {
    const doc_ref = doc(
      this.get_collection_ref(),
      encode_url_as_firestore_doc_id(params.url)
    );

    return runTransaction(doc_ref.firestore, async (transaction) => {
      const existing = await transaction.get(doc_ref);
      const now = Timestamp.now();

      if (!existing.exists()) {
        transaction.set(doc_ref, {
          url: params.url,
          users: [params.user_id],
          status: "pending",
          created_at: now,
          updated_at: now,
        });
        return "submitted";
      }

      if ((existing.data() as AskMusicDoc).users.includes(params.user_id)) {
        return "already_requested";
      }

      transaction.update(doc_ref, {
        users: arrayUnion(params.user_id),
        updated_at: now,
      });
      return "submitted";
    });
  }

  async submit_requests(params: {
    user_id: string;
    urls: string[];
  }): Promise<IRepositoryResponse<SubmitAskMusicResult>> {
    try {
      const submitted_urls: string[] = [];
      const already_requested_urls: string[] = [];
      const invalid_lines: string[] = [];

      for (const raw_url of params.urls) {
        const normalized_url = normalize_youtube_url(raw_url);

        if (!normalized_url) {
          invalid_lines.push(raw_url);
          continue;
        }

        const outcome = await this.submit_request({
          user_id: params.user_id,
          url: normalized_url,
        });

        if (outcome === "already_requested") {
          already_requested_urls.push(normalized_url);
          continue;
        }

        submitted_urls.push(normalized_url);
      }

      return {
        error: false,
        data: {
          submitted_urls,
          already_requested_urls,
          invalid_lines,
        },
      };
    } catch (error: any) {
      console.error(error);

      return {
        error: true,
        code: "UNKNOWN_ERROR",
        message: error.message,
      };
    }
  }

  async fetch_user_requests(params: {
    user_id: string;
  }): Promise<IRepositoryResponse<AskMusic[]>> {
    try {
      const ask_musics_ref = this.get_collection_ref();
      const user_requests_query = query(
        ask_musics_ref,
        where("users", "array-contains", params.user_id)
      );
      const snapshots = await getDocs(user_requests_query);

      const requests = snapshots.docs
        .map((snapshot) => map_doc_to_ask_music(snapshot.data() as AskMusicDoc))
        .sort((a, b) => b.updated_at.getTime() - a.updated_at.getTime());

      return {
        error: false,
        data: requests,
      };
    } catch (error: any) {
      console.error(error);

      return {
        error: true,
        code: "UNKNOWN_ERROR",
        message: error.message,
      };
    }
  }
}
