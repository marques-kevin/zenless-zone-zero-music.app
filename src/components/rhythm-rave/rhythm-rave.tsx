import React, { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Link } from "gatsby";
import { PauseIcon, XIcon } from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { pinking_chart } from "@/lib/rhythm-rave/charts/pinking";
import {
  getLight,
  getResult,
  isAccelerationNext,
} from "@/lib/rhythm-rave/engine";
import { Game } from "@/lib/rhythm-rave/types";
import { connector, ContainerProps } from "./container/rhythm-rave.container";
import { useRhythmRave } from "./use-rhythm-rave";

const chart = pinking_chart;
const DISCS = Array.from({ length: chart.discs_count }, (_, i) => i + 1);
const DISC_COLORS = [
  "bg-fuchsia-500",
  "bg-blue-500",
  "bg-cyan-400",
  "bg-lime-400",
  "bg-yellow-300",
  "bg-orange-400",
];

const stopPropagation = (event: React.SyntheticEvent) =>
  event.stopPropagation();

const Button: React.FC<{
  onClick: () => void;
  autoFocus?: boolean;
  children: React.ReactNode;
}> = (props) => (
  <button
    type="button"
    autoFocus={props.autoFocus}
    onClick={props.onClick}
    className="rounded-full bg-orange-500 px-6 py-3 font-semibold text-zinc-950 outline-none hover:bg-orange-400 focus-visible:ring-4 focus-visible:ring-orange-300"
  >
    {props.children}
  </button>
);

const Overlay: React.FC<{ children: React.ReactNode }> = (props) => (
  <div
    onPointerDown={stopPropagation}
    className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-zinc-950/80 px-6 text-center"
  >
    {props.children}
  </div>
);

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const { locale } = useIntl();
  const lights_ref = useRef<Array<HTMLDivElement | null>>([]);
  const [is_pressed, setIsPressed] = useState(false);

  const drawLights = useCallback((game: Game, time_s: number) => {
    DISCS.forEach((disc, i) => {
      const element = lights_ref.current[i];
      if (!element) return;

      const light = getLight(game, disc, time_s);
      element.style.opacity = String(light?.intensity ?? 0);
      if (light) {
        // The colour only tells two sequences in a row apart.
        element.style.backgroundColor =
          light.sequence_index % 2 === 0 ? "#fde047" : "#ffffff";
      }
    });
  }, []);

  const { phase, game, board_index, countdown, start, pause, resume, hit } =
    useRhythmRave(chart, drawLights);

  const { onPauseSitePlayer } = props;
  useEffect(() => {
    onPauseSitePlayer();
  }, [onPauseSitePlayer]);

  useEffect(() => {
    if (phase !== "playing") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      if (event.repeat) return;
      setIsPressed(true);
      hit(event.timeStamp);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      // Keeps Space from also clicking a focused button.
      event.preventDefault();
      setIsPressed(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      setIsPressed(false);
    };
  }, [phase, hit]);

  const result = getResult(game);
  const { open_discs } = game.sequences[board_index];
  const last_judged_index =
    game.judgements.filter((judgement) => judgement !== null).length - 1;
  const last_judgement = game.judgements[last_judged_index];

  return (
    <div
      data-phase={phase}
      onPointerDown={(event) => {
        setIsPressed(true);
        hit(event.timeStamp);
      }}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      className="relative flex h-[100dvh] touch-none select-none flex-col overflow-hidden bg-gradient-to-b from-rose-950 to-zinc-950 text-zinc-50"
    >
      {/* Above the overlays, so that the exit is always reachable. */}
      <div className="relative z-30 flex items-center justify-between p-4">
        <div className="w-24">
          {phase === "playing" && (
            <button
              type="button"
              onPointerDown={stopPropagation}
              onClick={pause}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700"
            >
              <PauseIcon className="h-5 w-5" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/pause" />
              </span>
            </button>
          )}
        </div>
        <div className="font-semibold tabular-nums">
          <FormattedMessage
            id="rhythm-rave/score"
            values={{ perfect: result.perfect, total: result.total }}
          />
        </div>
        <div className="flex w-24 justify-end">
          <Link
            to={locale === "en" ? "/" : `/${locale}/`}
            onPointerDown={stopPropagation}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 hover:bg-zinc-700"
          >
            <XIcon className="h-5 w-5" />
            <span className="sr-only">
              <FormattedMessage id="rhythm-rave/exit" />
            </span>
          </Link>
        </div>
      </div>

      <div className="flex h-8 justify-center">
        {phase === "playing" && isAccelerationNext(game, board_index) && (
          <div className="rounded-full bg-black px-4 py-1 text-sm font-semibold">
            <FormattedMessage id="rhythm-rave/acceleration" />
          </div>
        )}
      </div>

      <div className="relative flex flex-1 items-center px-3 md:px-12">
        <div className="absolute inset-x-6 h-2 rounded bg-zinc-800 md:inset-x-16" />

        <div className="relative flex h-full w-full items-center justify-between">
          {DISCS.map((disc, i) => {
            const is_open = open_discs.includes(disc);

            return (
              <div
                key={disc}
                className="relative flex h-full w-[12%] items-center justify-center"
              >
                <div
                  ref={(element) => {
                    lights_ref.current[i] = element;
                  }}
                  style={{ opacity: 0 }}
                  className="absolute inset-y-0 w-4/5 rounded-full blur-sm"
                />
                <div
                  className={clsx(
                    "relative flex aspect-square w-full max-w-[96px] items-center justify-center rounded-full border border-zinc-700 bg-zinc-950",
                    !is_open && "scale-75"
                  )}
                >
                  {is_open ? (
                    <div
                      className={clsx(
                        "h-1/3 w-1/3 rounded-full",
                        DISC_COLORS[i % DISC_COLORS.length]
                      )}
                    />
                  ) : (
                    <XIcon className="h-1/2 w-1/2 text-zinc-600" />
                  )}
                </div>
              </div>
            );
          })}

          <div className="relative flex h-full w-[14%] items-center justify-center">
            <div
              className={clsx(
                "relative flex aspect-square w-full max-w-[112px] items-center justify-center rounded-full border-4 bg-zinc-950 transition-transform duration-75",
                is_pressed ? "scale-90 border-rose-300" : "border-rose-500"
              )}
            >
              <div className="h-1/3 w-1/3 rounded-full bg-rose-500" />
            </div>

            {last_judgement && phase === "playing" && (
              <div
                key={last_judged_index}
                className={clsx(
                  "absolute bottom-[calc(50%+3.75rem)] text-sm font-extrabold italic animate-in zoom-in-50 fade-in duration-150 md:text-2xl",
                  last_judgement === "perfect"
                    ? "text-amber-300"
                    : "text-zinc-400"
                )}
              >
                <FormattedMessage id={`rhythm-rave/${last_judgement}`} />
              </div>
            )}
          </div>
        </div>

        {countdown !== null && phase === "playing" && (
          <div className="absolute inset-x-0 top-1/4 text-center text-6xl font-extrabold italic text-amber-300">
            {countdown}
          </div>
        )}
      </div>

      <div className="h-16 px-4 text-center text-sm text-zinc-400">
        <FormattedMessage id="rhythm-rave/controls" />
      </div>

      {(phase === "idle" || phase === "loading") && (
        <Overlay>
          <h1 className="text-4xl font-extrabold italic">Rhythm Rave</h1>
          <p className="max-w-md text-zinc-300">
            <FormattedMessage id="rhythm-rave/rules" />
          </p>
          {phase === "loading" ? (
            <p role="status">
              <FormattedMessage id="rhythm-rave/loading" />
            </p>
          ) : (
            <Button onClick={start} autoFocus>
              <FormattedMessage id="rhythm-rave/start" />
            </Button>
          )}
        </Overlay>
      )}

      {phase === "error" && (
        <Overlay>
          <p role="alert">
            <FormattedMessage id="rhythm-rave/error" />
          </p>
          <Button onClick={start}>
            <FormattedMessage id="rhythm-rave/retry" />
          </Button>
        </Overlay>
      )}

      {phase === "paused" && (
        <Overlay>
          <Button onClick={resume} autoFocus>
            <FormattedMessage id="rhythm-rave/resume" />
          </Button>
        </Overlay>
      )}

      {phase === "finished" && (
        <Overlay>
          <div className="text-7xl font-extrabold italic text-amber-300">
            {result.rank ?? "–"}
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-lg">
            <dt>
              <FormattedMessage id="rhythm-rave/perfect" />
            </dt>
            <dd className="font-semibold tabular-nums">{result.perfect}</dd>
            <dt>
              <FormattedMessage id="rhythm-rave/fail" />
            </dt>
            <dd className="font-semibold tabular-nums">{result.fail}</dd>
          </dl>
          <Button onClick={start}>
            <FormattedMessage id="rhythm-rave/restart" />
          </Button>
        </Overlay>
      )}
    </div>
  );
};

export const RhythmRave = connector(Wrapper);
