import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "gatsby";
import clsx from "clsx";
import {
  PauseIcon,
  SlidersHorizontalIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Calibration } from "@/components/rhythm-rave/calibration";
import { useOffset } from "@/components/rhythm-rave/use-offset";
import {
  BestScore,
  getBestScore,
  saveBestScore,
} from "@/lib/two-lanes/best-score";
import { getLevel, levels } from "@/lib/two-lanes/levels";
import { Level, Result as GameResult } from "@/lib/two-lanes/types";
import { LocalstorageServiceWindow } from "@/services/localstorage.service.window";
import { connector, ContainerProps } from "./container/two-lanes.container";
import { ShareButtons } from "./share/share-buttons";
import { SongSelect } from "./song-select";
import { useTwoLanes } from "./use-two-lanes";

const LEVEL_KEY = "two-lanes/level";
/** On trial with one song. */
const SHARED_LEVELS = ["rhythm-rave-event-theme-pinking"];
const TUTORIAL_KEY = "two-lanes/tutorial-seen";
const storage = new LocalstorageServiceWindow();
// A player may still be pressing when the game ends.
const RESTART_DELAY_MS = 800;

const button_class =
  "flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full px-6 py-2 text-center font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-white aria-disabled:opacity-60 disabled:opacity-50";
const primary_class = `${button_class} bg-teal-400 text-zinc-950 hover:bg-teal-300`;
const secondary_class = `${button_class} border-2 border-zinc-600 bg-zinc-900 hover:bg-zinc-700`;
const icon_class =
  "pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 outline-none hover:bg-zinc-800 focus-visible:ring-4 focus-visible:ring-white";

const Overlay: React.FC<{ children: React.ReactNode }> = (props) => (
  <div className="absolute inset-0 flex touch-auto overflow-y-auto bg-zinc-950/80 px-5 py-4 text-center">
    <div className="m-auto flex w-full max-w-lg flex-col items-center gap-4 [@media(max-height:500px)]:gap-2">
      {props.children}
    </div>
  </div>
);

const Result: React.FC<{ result: GameResult; is_new_best: boolean }> = ({
  result,
  is_new_best,
}) => (
  <div role="status" className="flex w-full flex-col items-center gap-3">
    <div className="text-7xl font-extrabold italic leading-none text-yellow-300 [@media(max-height:500px)]:text-5xl">
      {result.rank ?? "–"}
    </div>
    <p dir="auto" className="font-bold">
      {result.is_over ? (
        <FormattedMessage id="two-lanes/game-over" />
      ) : (
        is_new_best && <FormattedMessage id="rhythm-rave/new-best-score" />
      )}
    </p>
    <dl className="grid w-full max-w-sm grid-cols-3 gap-2 text-sm">
      {(
        [
          ["two-lanes/score", result.score],
          ["two-lanes/accuracy", `${result.accuracy.toFixed(1)}%`],
          ["two-lanes/combo", result.max_combo],
        ] as const
      ).map(([id, value]) => (
        <div key={id} className="rounded-lg bg-zinc-900 px-1 py-2">
          <dt className="text-xs text-zinc-400">
            <FormattedMessage id={id} />
          </dt>
          <dd className="font-extrabold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

const getBests = () =>
  Object.fromEntries(levels.map(({ id }) => [id, getBestScore(id)]));

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const intl = useIntl();
  const { locale } = intl;
  const canvas_ref = useRef<HTMLCanvasElement>(null);
  const { offset_ms, setOffset } = useOffset();
  const [level, setLevel] = useState<Level>(levels[0]);
  const [bests, setBests] = useState<Record<string, BestScore | null>>({});
  const [is_new_best, setIsNewBest] = useState(false);
  const [can_restart, setCanRestart] = useState(false);

  const labels = useMemo(() => {
    const read = (id: string) =>
      intl.formatMessage({ id }).toLocaleUpperCase(locale);
    return {
      perfect: read("rhythm-rave/perfect"),
      great: read("two-lanes/great"),
      good: read("two-lanes/good"),
      miss: read("rhythm-rave/fail"),
      dodge: read("two-lanes/dodge"),
    };
  }, [intl, locale]);

  const game = useTwoLanes({
    canvas_ref,
    level,
    offset_ms,
    labels,
    onEvent: props.onEvent,
  });
  const { phase, result, is_tutorial, start } = game;

  const { onPauseSitePlayer } = props;
  useEffect(() => {
    onPauseSitePlayer();
    setBests(getBests());
    setLevel(getLevel(storage.getItem(LEVEL_KEY)));
  }, [onPauseSitePlayer]);

  const selectLevel = (id: string) => {
    storage.setItem(LEVEL_KEY, id);
    setLevel(getLevel(id));
  };

  useEffect(() => {
    if (phase !== "finished" || !result) return;
    setCanRestart(false);
    if (is_tutorial) storage.setItem(TUTORIAL_KEY, "true");
    else {
      setIsNewBest(saveBestScore(result));
      setBests(getBests());
    }
    const timeout = setTimeout(() => setCanRestart(true), RESTART_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [phase, result, is_tutorial]);

  const leaveTutorial = () => {
    storage.setItem(TUTORIAL_KEY, "true");
    game.quit();
    start("song");
  };
  const play = () => {
    const has_played = Object.values(bests).some(Boolean);
    const is_first = !has_played && storage.getItem(TUTORIAL_KEY) === null;
    start(is_first ? "tutorial" : "song");
  };

  const is_loading = phase === "loading";
  const calibration = (
    <Calibration
      offset_ms={offset_ms}
      onChange={setOffset}
      onChanged={() => {}}
    >
      <button type="button" disabled={is_loading} className={secondary_class}>
        <SlidersHorizontalIcon className="h-4 w-4 shrink-0" />
        <FormattedMessage id="rhythm-rave/calibrate" />
      </button>
    </Calibration>
  );
  const songs_button = (
    <button type="button" onClick={game.quit} className={secondary_class}>
      <FormattedMessage id="rhythm-rave/exit" />
    </button>
  );

  return (
    <div
      data-phase={phase}
      dir="ltr"
      onContextMenu={(event) => event.preventDefault()}
      className="relative h-[100dvh] select-none overflow-hidden bg-zinc-950 text-zinc-50"
    >
      <canvas
        ref={canvas_ref}
        className="block h-full w-full touch-none"
        onPointerDown={(event) => {
          // Keeps the release, even when the finger slides over a button.
          event.currentTarget.setPointerCapture(event.pointerId);
          const is_left = event.clientX < window.innerWidth / 2;
          game.down(
            `pointer-${event.pointerId}`,
            is_left ? "top" : "bottom",
            event.timeStamp,
          );
        }}
        onPointerUp={(event) =>
          game.up(`pointer-${event.pointerId}`, event.timeStamp)
        }
        onPointerCancel={(event) =>
          game.up(`pointer-${event.pointerId}`, event.timeStamp)
        }
      />

      {phase === "playing" && (
        <>
          <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-between">
            <button type="button" onClick={game.pause} className={icon_class}>
              <PauseIcon className="h-5 w-5" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/pause" />
              </span>
            </button>
            {is_tutorial ? (
              <button
                type="button"
                onClick={leaveTutorial}
                className="pointer-events-auto rounded-full border-2 border-zinc-600 bg-zinc-950 px-4 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-white"
              >
                <FormattedMessage id="rhythm-rave/tutorial/skip" />
              </button>
            ) : (
              <button type="button" onClick={game.quit} className={icon_class}>
                <XIcon className="h-5 w-5" />
                <span className="sr-only">
                  <FormattedMessage id="rhythm-rave/exit" />
                </span>
              </button>
            )}
          </div>
          {is_tutorial && (
            <p
              role="status"
              dir="auto"
              className="pointer-events-none absolute inset-x-4 bottom-3 mx-auto max-w-xl rounded-xl bg-zinc-950/90 px-4 py-2 text-center font-bold [@media(max-height:500px)]:bottom-2 [@media(max-height:500px)]:py-1 [@media(max-height:500px)]:text-sm"
            >
              <FormattedMessage id={`two-lanes/lesson/${game.lesson}`} />
            </p>
          )}
        </>
      )}

      {(phase === "idle" || is_loading || phase === "error") && (
        <Overlay>
          <Link
            to={locale === "en" ? "/" : `/${locale}/`}
            className={clsx(icon_class, "absolute left-3 top-3")}
          >
            <Undo2Icon className="h-5 w-5" />
            <span className="sr-only">
              <FormattedMessage id="rhythm-rave/exit" />
            </span>
          </Link>
          <h1 className="text-4xl font-extrabold italic text-yellow-300 [@media(max-height:500px)]:text-2xl">
            Two Lanes
          </h1>
          <SongSelect
            levels={levels}
            selected_id={level.id}
            bests={bests}
            is_disabled={is_loading}
            onSelect={selectLevel}
          />
          <div dir="auto" className="space-y-1 text-sm text-zinc-300">
            <p>
              <FormattedMessage id="two-lanes/rules" />
            </p>
            <p className="font-bold text-zinc-50 [@media(hover:hover)_and_(pointer:fine)]:hidden">
              <FormattedMessage id="two-lanes/controls-touch" />
            </p>
            <p className="hidden font-bold text-zinc-50 [@media(hover:hover)_and_(pointer:fine)]:block">
              <FormattedMessage id="two-lanes/controls-keyboard" />
            </p>
          </div>
          {phase === "error" && (
            <p dir="auto" role="alert" className="font-bold text-red-400">
              <FormattedMessage id="rhythm-rave/error" />
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              autoFocus
              // Not `disabled`, which would drop the focus while loading.
              aria-disabled={is_loading}
              onClick={play}
              className={primary_class}
            >
              <FormattedMessage
                id={is_loading ? "rhythm-rave/loading" : "rhythm-rave/start"}
              />
            </button>
            <button
              type="button"
              disabled={is_loading}
              onClick={() => start("tutorial")}
              className={secondary_class}
            >
              <FormattedMessage id="rhythm-rave/tutorial/title" />
            </button>
            {calibration}
          </div>
        </Overlay>
      )}

      {phase === "paused" && (
        <Overlay>
          <button
            type="button"
            autoFocus
            onClick={game.resume}
            className={primary_class}
          >
            <FormattedMessage id="rhythm-rave/resume" />
          </button>
          {calibration}
          {songs_button}
        </Overlay>
      )}

      {phase === "finished" && result && (
        <Overlay>
          {is_tutorial ? (
            <p role="status" dir="auto" className="text-2xl font-extrabold">
              <FormattedMessage id="rhythm-rave/tutorial/done" />
            </p>
          ) : (
            <Result result={result} is_new_best={is_new_best} />
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={!can_restart}
              onClick={() => start("song")}
              className={primary_class}
            >
              <FormattedMessage
                id={is_tutorial ? "rhythm-rave/start" : "rhythm-rave/restart"}
              />
            </button>
            {songs_button}
          </div>
          {!is_tutorial && game.replay && SHARED_LEVELS.includes(level.id) && (
            <ShareButtons
              recording={game.replay.recording}
              song={game.replay.song}
              labels={labels}
              button_class={secondary_class}
            />
          )}
        </Overlay>
      )}
    </div>
  );
};

export const TwoLanes = connector(Wrapper);
