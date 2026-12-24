import React, { useState } from "react";
import clsx from "clsx";
import { Link } from "gatsby";
import { SlidersHorizontalIcon, Undo2Icon } from "lucide-react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { RhythmRaveBestScore } from "@/interfaces/IRhythmRaveRepository";
import { getScoreKey } from "@/lib/rhythm-rave/best-score";
import { PlayableSong, SONGS } from "@/lib/rhythm-rave/songs";
import { Level } from "@/lib/rhythm-rave/types";
import { formatTime } from "@/lib/utils";
import { OffsetSetting } from "./offset-setting";

/** By score key: one entry per song and level. */
export type BestScores = Record<string, RhythmRaveBestScore>;

const LEVELS: Level[] = ["easy", "hard"];

const RankBadge: React.FC<{ score: RhythmRaveBestScore | undefined }> = ({
  score,
}) => (
  <span className="flex h-9 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 text-xl font-extrabold italic md:h-11 md:w-11 md:text-2xl">
    {score?.rank ? (
      <span className="bg-gradient-to-br from-white via-sky-200 to-blue-500 bg-clip-text pr-0.5 text-transparent">
        {score.rank}
      </span>
    ) : (
      <span className="text-zinc-600">–</span>
    )}
  </span>
);

const SongList: React.FC<{
  selected: PlayableSong;
  best_scores: BestScores;
  is_loading: boolean;
  onSelect: (song: PlayableSong) => void;
}> = (props) => (
  <div className="flex max-h-max min-h-[7.25rem] flex-1 flex-col overflow-hidden rounded-md border-2 border-zinc-950 bg-gradient-to-br from-zinc-400 to-zinc-600 landscape:max-h-none landscape:min-h-0">
    <div className="flex shrink-0 justify-between bg-zinc-900 px-5 py-2 text-sm font-bold text-zinc-400 md:py-3">
      <span>
        <FormattedMessage id="rhythm-rave/song-title" />
      </span>
      <span className="flex gap-3 text-center">
        {LEVELS.map((level) => (
          <span key={level} className="w-10 md:w-11">
            <FormattedMessage id={`rhythm-rave/level/${level}`} />
          </span>
        ))}
      </span>
    </div>
    <ul className="min-h-0 space-y-2 overflow-y-auto p-3 md:space-y-3 md:p-4">
      {SONGS.map((song) => {
        const { charts, track, title } = song;
        const is_selected = track.title_id === props.selected.track.title_id;

        return (
          <li key={track.title_id}>
            <button
              type="button"
              aria-pressed={is_selected}
              disabled={!charts || props.is_loading}
              onClick={() => charts && props.onSelect({ ...song, charts })}
              className={clsx(
                "flex min-h-[3rem] w-full items-center justify-between gap-3 rounded-sm bg-zinc-900 px-4 py-1.5 text-left font-extrabold outline-none ring-lime-400 focus-visible:ring-4 md:min-h-[3.75rem] md:text-lg",
                is_selected && "ring-2",
                charts ? "text-white" : "bg-zinc-900/85 text-zinc-400"
              )}
            >
              <span>{title}</span>
              {charts ? (
                <span className="flex gap-3">
                  {LEVELS.map((level) => (
                    <RankBadge
                      key={level}
                      score={
                        props.best_scores[
                          getScoreKey({ title_id: track.title_id, level })
                        ]
                      }
                    />
                  ))}
                </span>
              ) : (
                <span className="shrink-0 text-xs font-semibold">
                  <FormattedMessage id="rhythm-rave/not-playable" />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  </div>
);

const RecordCard: React.FC<{
  song: PlayableSong;
  level: Level;
  best_score: RhythmRaveBestScore | undefined;
  is_loading: boolean;
  onLevelChange: (level: Level) => void;
}> = ({ song, level, best_score, is_loading, onLevelChange }) => (
  <div className="flex min-h-[7rem] basis-64 flex-col overflow-hidden rounded-md border-2 border-zinc-950 bg-gradient-to-br from-red-500 to-red-700 shadow-2xl landscape:h-full landscape:w-[42%] landscape:shrink-0 landscape:basis-auto">
    <div className="relative flex min-h-0 flex-1 justify-center overflow-hidden p-3 md:p-5 [@media(max-height:500px)]:p-2">
      <div className="relative aspect-square h-full rounded-full border-4 border-zinc-950 shadow-xl">
        <img
          src={song.track.playlist_cover}
          alt=""
          className="h-full w-full rounded-full object-cover"
        />
        <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_20deg,transparent,#ffffff40_8%,transparent_17%_50%,#ffffff40_58%,transparent_67%)]" />
        <div className="absolute inset-[36%] rounded-full border-4 border-zinc-950 bg-red-600 shadow-[inset_0_0_0_3px_#fca5a5]">
          <div className="absolute inset-[30%] rounded-full border border-red-300 bg-red-700" />
        </div>
      </div>
      <div className="absolute bottom-2 left-2 -rotate-3 bg-lime-400 px-2 py-1 font-extrabold leading-tight text-zinc-950 shadow">
        <div className="text-[10px] uppercase">
          <FormattedMessage id="rhythm-rave/duration" />
        </div>
        <div className="tabular-nums">{formatTime(song.track.duration)}</div>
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
      <div className="flex shrink-0 rounded-full border-2 border-zinc-700 bg-zinc-950 p-0.5">
        {LEVELS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === level}
            disabled={is_loading}
            onClick={() => onLevelChange(value)}
            className={clsx(
              "rounded-full px-3 py-1.5 text-sm font-extrabold italic outline-none focus-visible:ring-4 focus-visible:ring-white md:px-4",
              value === level
                ? "bg-red-500 text-zinc-950"
                : "text-zinc-400 hover:text-white"
            )}
          >
            <FormattedMessage id={`rhythm-rave/level/${value}`} />
          </button>
        ))}
      </div>
    </div>
  </div>
);

const pill_class =
  "flex items-center gap-2 rounded-full border-2 px-6 py-2 font-extrabold italic outline-none focus-visible:ring-4 focus-visible:ring-white aria-disabled:opacity-60 md:px-9 md:text-lg";

/** First screen of the game, where the player picks a song. */
export const SongSelect: React.FC<{
  selected: PlayableSong;
  level: Level;
  best_scores: BestScores;
  exit_url: string;
  is_loading: boolean;
  has_error: boolean;
  offset_ms: number;
  onOffsetChange: (value: number) => void;
  onSelect: (song: PlayableSong) => void;
  onLevelChange: (level: Level) => void;
  onStart: () => void;
}> = (props) => {
  const [is_calibrating, setIsCalibrating] = useState(false);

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
          level={props.level}
          best_score={
            props.best_scores[getScoreKey(props.selected.charts[props.level])]
          }
          is_loading={props.is_loading}
          onLevelChange={props.onLevelChange}
        />
      </div>

      <div className="shrink-0 bg-black px-3 py-2 md:px-8 md:py-4 [@media(max-height:500px)]:py-2">
        <p role="status" className="sr-only">
          {props.is_loading && <FormattedMessage id="rhythm-rave/loading" />}
        </p>
        {is_calibrating && (
          <div
            id="rhythm-rave-calibration"
            className="mb-3 flex justify-center md:justify-end"
          >
            <OffsetSetting
              offset_ms={props.offset_ms}
              onChange={props.onOffsetChange}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="min-w-[14rem] flex-1 text-xs text-zinc-400 md:text-sm">
            {props.has_error ? (
              <p role="alert" className="font-semibold text-red-400">
                <FormattedMessage id="rhythm-rave/error" />
              </p>
            ) : (
              <p>
                <FormattedMessage id="rhythm-rave/rules" />{" "}
                <FormattedMessage id="rhythm-rave/controls" />
              </p>
            )}
          </div>
          <div className="ml-auto flex gap-3">
            <button
              type="button"
              aria-expanded={is_calibrating}
              aria-controls="rhythm-rave-calibration"
              onClick={() => setIsCalibrating(!is_calibrating)}
              className={clsx(
                pill_class,
                "border-zinc-600 bg-zinc-900 hover:bg-zinc-700"
              )}
            >
              <SlidersHorizontalIcon className="h-4 w-4" />
              <FormattedMessage id="rhythm-rave/calibrate" />
            </button>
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
