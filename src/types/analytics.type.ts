import { MODAL_KEYS } from "@/constants/modal-keys";

type BaseEvent<T, A, D = {}> = {
  category: T;
  action?: A;
  data?: D;
};

type TracksEvents =
  | BaseEvent<"tracks", "play", { track_id: string }>
  | BaseEvent<"tracks", "playing", { track_id: string }>
  | BaseEvent<"tracks", "pause">
  | BaseEvent<"tracks", "download", { track_id: string }>
  | BaseEvent<"tracks", "like", { track_id: string }>
  | BaseEvent<"tracks", "unlike", { track_id: string }>;

type ModalsEvents =
  | BaseEvent<"modal", "open", { type: MODAL_KEYS }>
  | BaseEvent<"modal", "close">;

type AudioEvents = BaseEvent<
  "audio",
  "loaded",
  { duration: number; track_id: string }
>;

type RhythmRaveGameData = {
  track_id: string;
  attempt: number;
  perfect: number;
  total: number;
  perfect_percent: number;
  /** Numbers of the missed sequences, from 1: "3,12". */
  failed_sequences: string;
  /** Median of the presses, negative when early. Absent without a press. */
  press_delay_ms?: number;
  offset_ms: number;
};

type AuthEvents = BaseEvent<"auth", "login"> | BaseEvent<"auth", "logout">;

type ProfileEvents = BaseEvent<
  "profile",
  "change-profile-picture",
  { character: string }
>;

type DownloadAppEvents = BaseEvent<"download-app", "button-navbar-clicked">;

type BuyMeCoffeeEvents =
  | BaseEvent<"buy-me-coffee", "button-navbar-clicked">
  | BaseEvent<"buy-me-coffee", "clicked-on-link">;

export type RhythmRaveEvents =
  | BaseEvent<
      "rhythm-rave",
      "start",
      {
        track_id: string;
        /** 1 for the first game on this song since the page was opened. */
        attempt: number;
      }
    >
  | BaseEvent<"rhythm-rave", "finish", RhythmRaveGameData & { rank: string }>
  | BaseEvent<
      "rhythm-rave",
      "quit",
      RhythmRaveGameData & {
        /** How far in the song the player stopped. */
        progress_percent: number;
      }
    >
  | BaseEvent<"rhythm-rave", "load-error", { track_id: string; reason: string }>
  | BaseEvent<"rhythm-rave", "calibrate", { offset_ms: number }>
  | BaseEvent<
      "rhythm-rave",
      "tutorial",
      {
        outcome: "finish" | "skip" | "quit";
        /** The lesson the player was in, from 1. */
        lesson: number;
        misses: number;
      }
    >;

type TwoLanesGameData = {
  track_id: string;
  score: number;
  accuracy_percent: number;
  rank: string;
  /** The hero ran out of life. */
  is_over: boolean;
  offset_ms: number;
};

export type TwoLanesEvents =
  | BaseEvent<"two-lanes", "start", { track_id: string }>
  | BaseEvent<"two-lanes", "finish", TwoLanesGameData>
  | BaseEvent<"two-lanes", "quit", TwoLanesGameData>
  | BaseEvent<"two-lanes", "load-error", { track_id: string; reason: string }>;

type GlobalEvents = BaseEvent<"global", "reload">;

export type AnalyticsEntity =
  | TracksEvents
  | ModalsEvents
  | AudioEvents
  | AuthEvents
  | ProfileEvents
  | DownloadAppEvents
  | GlobalEvents
  | BuyMeCoffeeEvents
  | RhythmRaveEvents
  | TwoLanesEvents;
