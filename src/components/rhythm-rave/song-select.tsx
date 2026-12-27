import React from "react";
import clsx from "clsx";
import { Link } from "gatsby";
import {
  GraduationCapIcon,
  ShieldIcon,
  SlidersHorizontalIcon,
  TrophyIcon,
  Undo2Icon,
} from "lucide-react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { RhythmRaveBestScore } from "@/interfaces/IRhythmRaveRepository";
import { getDuration } from "@/lib/rhythm-rave/engine";
import { Song, SONGS } from "@/lib/rhythm-rave/songs";
import { formatTime } from "@/lib/utils";
import { Calibration } from "./calibration";
import { Leaderboard, LeaderboardProps } from "./leaderboard";
import { RankBadge } from "./rank-badge";
import { Vinyl } from "./vinyl";

/** By title_id. */
export type BestScores = Record<string, RhythmRaveBestScore>;

const SongList: React.FC<{
  selected: Song;
  best_scores: BestScores;
  is_loading: boolean;
  onSelect: (song: Song) => void;
}> = (props) => (
  <div className="flex max-h-max min-h-[7.25rem] flex-1 flex-col overflow-hidden rounded-md border-2 border-zinc-950 bg-gradient-to-br from-zinc-400 to-zinc-600 landscape:max-h-none landscape:min-h-0">
    <div className="flex shrink-0 justify-between bg-zinc-900 px-7 py-2 text-sm font-bold text-zinc-400 md:px-8 md:py-3">
      <span>
        <FormattedMessage id="rhythm-rave/song-title" />
      </span>
    </div>
    <ul className="min-h-0 space-y-2 overflow-y-auto p-3 md:space-y-3 md:p-4">
      {SONGS.map((song) => {
        const { track, title } = song;
        const is_selected = track.title_id === props.selected.track.title_id;

        return (
          <li key={track.title_id}>
            <button
              type="button"
              aria-pressed={is_selected}
              disabled={props.is_loading}
              onClick={() => props.onSelect(song)}
              className={clsx(
                "flex min-h-[3rem] w-full items-center justify-between gap-3 rounded-sm bg-zinc-900 px-4 py-1.5 text-left font-extrabold outline-none ring-lime-400 focus-visible:ring-4 md:min-h-[3.75rem] md:text-lg",
                is_selected ? "ring-2" : "hover:bg-zinc-800"
              )}
            >
              <span>{title}</span>
              <RankBadge score={props.best_scores[track.title_id]} />
            </button>
          </li>
        );
      })}
    </ul>
  </div>
);

const RecordCard: React.FC<{
  song: Song;
  best_score: RhythmRaveBestScore | undefined;
  is_loading: boolean;
  leaderboard: LeaderboardProps;
}> = ({ song, best_score, is_loading, leaderboard }) => (
  <div className="flex min-h-[7rem] basis-64 flex-col overflow-hidden rounded-md border-2 border-zinc-950 bg-gradient-to-br from-red-500 to-red-700 shadow-2xl landscape:h-full landscape:w-[42%] landscape:shrink-0 landscape:basis-auto">
    <div className="relative flex min-h-0 flex-1 justify-center overflow-hidden p-3 md:p-5 [@media(max-height:500px)]:p-2">
      <Vinyl cover={song.track.playlist_cover} className="h-full" />
      <div className="absolute bottom-2 left-2 -rotate-3 bg-lime-400 px-2 py-1 font-extrabold leading-tight text-zinc-950 shadow">
        <div className="text-[10px] uppercase">
          <FormattedMessage id="rhythm-rave/duration" />
        </div>
        <div className="tabular-nums">{formatTime(getDuration(song.chart))}</div>
      </div>
    </div>
    <div className="flex shrink-0 items-center justify-between gap-3 bg-zinc-900 px-4 py-2 md:py-3 [@media(max-height:500px)]:py-1">
      <div>
        <h2 className="font-extrabold md:text-xl">{song.title}</h2>
        {best_score && (
          <p className="text-xs font-semibold tabular-nums text-zinc-300">
            <FormattedMessage
              id="rhythm-rave/best-score"
              values={{ perfect: best_score.perfect, total: best_score.total }}
            />
          </p>
        )}
      </div>
      <Leaderboard song={song} {...leaderboard}>
        <button
          type="button"
          disabled={is_loading}
          className="flex min-h-[2.5rem] shrink-0 items-center gap-2 rounded-full border-2 border-amber-400 bg-zinc-950 px-4 py-1 text-sm font-extrabold italic text-amber-300 outline-none hover:bg-zinc-800 focus-visible:ring-4 focus-visible:ring-white disabled:opacity-60"
        >
          <TrophyIcon className="h-4 w-4 shrink-0" />
          <FormattedMessage id="rhythm-rave/leaderboard/title" />
        </button>
      </Leaderboard>
    </div>
  </div>
);

const pill_class =
  "flex items-center gap-2 rounded-full border-2 px-6 py-2 font-extrabold italic outline-none focus-visible:ring-4 focus-visible:ring-white aria-disabled:opacity-60 md:px-9 md:text-lg";

/** First screen of the game, where the player picks a song. */
export const SongSelect: React.FC<{
  selected: Song;
  best_scores: BestScores;
  exit_url: string;
  is_loading: boolean;
  has_error: boolean;
  offset_ms: number;
  onOffsetChange: (value: number) => void;
  onCalibrated: (value: number) => void;
  privacy_url: string;
  onSelect: (song: Song) => void;
  onStart: () => void;
  onTutorial: () => void;
  leaderboard: LeaderboardProps;
}> = (props) => {
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-zinc-800">
      <div className="flex shrink-0 items-center gap-4 bg-black px-3 py-2 md:px-6 md:py-3 [@media(max-height:500px)]:py-1">
        <Link
          to={props.exit_url}
          className="flex h-9 w-14 items-center justify-center rounded-xl border-[3px] border-red-500 text-red-500 outline-none hover:bg-red-500/20 focus-visible:ring-4 focus-visible:ring-white"
        >
          <Undo2Icon className="h-5 w-5" strokeWidth={3} />
          <span className="sr-only">
            <FormattedMessage id="rhythm-rave/exit" />
          </span>
        </Link>
        <h1 className="text-xl font-extrabold italic md:text-2xl">
          Rhythm Rave
        </h1>
        <button
          type="button"
          disabled={props.is_loading}
          onClick={props.onTutorial}
          className="ml-auto flex items-center gap-2 rounded-full border-2 border-zinc-600 bg-zinc-900 px-3 py-1 text-sm font-extrabold italic outline-none hover:bg-zinc-700 focus-visible:ring-4 focus-visible:ring-white disabled:opacity-60"
        >
          <GraduationCapIcon className="h-4 w-4 shrink-0" />
          <span className="sr-only min-[480px]:not-sr-only">
            <FormattedMessage id="rhythm-rave/tutorial/title" />
          </span>
        </button>
        <Link
          to={props.privacy_url}
          className="rounded p-2 text-xs text-zinc-400 outline-none hover:text-zinc-50 focus-visible:ring-4 focus-visible:ring-white"
        >
          {/* The longest translations do not fit next to the title. */}
          <ShieldIcon className="h-4 w-4 min-[400px]:hidden" />
          <span className="sr-only underline min-[400px]:not-sr-only">
            <FormattedMessage id="privacy/title" />
          </span>
        </Link>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col-reverse justify-end gap-3 overflow-y-auto p-3 landscape:flex-row landscape:items-stretch landscape:justify-center md:p-8 [@media(max-height:500px)]:p-2 md:landscape:max-h-[620px] md:landscape:my-auto">
        <SongList
          selected={props.selected}
          best_scores={props.best_scores}
          is_loading={props.is_loading}
          onSelect={props.onSelect}
        />
        <RecordCard
          song={props.selected}
          best_score={props.best_scores[props.selected.track.title_id]}
          is_loading={props.is_loading}
          leaderboard={props.leaderboard}
        />
      </div>

      <div className="shrink-0 bg-black px-3 py-2 md:px-8 md:py-4 [@media(max-height:500px)]:py-2">
        <p role="status" className="sr-only">
          {props.is_loading && <FormattedMessage id="rhythm-rave/loading" />}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="min-w-[14rem] flex-1 text-xs text-zinc-400 md:text-sm">
            {props.has_error ? (
              <p dir="auto" role="alert" className="font-semibold text-red-400">
                <FormattedMessage id="rhythm-rave/error" />
              </p>
            ) : (
              <p dir="auto">
                <FormattedMessage id="rhythm-rave/rules" />{" "}
                <span className="font-bold text-zinc-50">
                  <FormattedMessage id="rhythm-rave/controls" />
                </span>
              </p>
            )}
          </div>
          <div className="ml-auto flex gap-3">
            <Calibration
              offset_ms={props.offset_ms}
              onChange={props.onOffsetChange}
              onChanged={props.onCalibrated}
            >
              <button
                type="button"
                disabled={props.is_loading}
                className={clsx(
                  pill_class,
                  "border-zinc-600 bg-zinc-900 hover:bg-zinc-700 disabled:opacity-60"
                )}
              >
                <SlidersHorizontalIcon className="h-4 w-4" />
                <FormattedMessage id="rhythm-rave/calibrate" />
              </button>
            </Calibration>
            <button
              type="button"
              autoFocus
              // Not `disabled`, which would drop the focus while loading.
              aria-disabled={props.is_loading}
              onClick={() => !props.is_loading && props.onStart()}
              onKeyDown={(event) => {
                // Enter still held from the button that led here.
                if (event.key === "Enter" && event.repeat) {
                  event.preventDefault();
                }
              }}
              className={clsx(
                pill_class,
                "border-orange-300 bg-orange-500 text-zinc-950 hover:bg-orange-400"
              )}
            >
              <FormattedMessage
                id={
                  props.is_loading ? "rhythm-rave/loading" : "rhythm-rave/start"
                }
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
