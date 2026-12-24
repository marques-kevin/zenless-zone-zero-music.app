import React, { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Link } from "gatsby";
import { HourglassIcon, PauseIcon, XIcon } from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { formatTime } from "@/lib/utils";
import { pinking_hard_chart } from "@/lib/rhythm-rave/charts/pinking";
import {
  getLight,
  getResult,
  isAccelerationNext,
} from "@/lib/rhythm-rave/engine";
import { Game } from "@/lib/rhythm-rave/types";
import { connector, ContainerProps } from "./container/rhythm-rave.container";
import { Disc, HitDisc } from "./disc";
import { Gauge } from "./gauge";
import { Result } from "./result";
import { Backdrop, Crowd, FANS_COUNT, PerfectBurst, StageEdge } from "./scene";
import { MAX_OFFSET_MS, useOffset } from "./use-offset";
import { useRhythmRave } from "./use-rhythm-rave";

const chart = pinking_hard_chart;
const BEAT_S = 60 / chart.bpm;
const DISCS = Array.from({ length: chart.discs_count }, (_, i) => i + 1);
const DISC_COLORS = [
  "#d946ef",
  "#3b82f6",
  "#22d3ee",
  "#a3e635",
  "#fde047",
  "#fb923c",
];
const REDUCED_MOTION_LIGHT = 0.5;

// An almost white core with sharp coloured edges, fading at both ends.
const LIGHT_MASK =
  "linear-gradient(to bottom, transparent, #000 38%, #000 62%, transparent)";
const LIGHT_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, currentColor, #fffbeb 7%, transparent 30%, transparent 70%, #fffbeb 93%, currentColor), radial-gradient(ellipse 75% 34% at center, #fffdf5 45%, transparent)",
  backgroundColor: "currentColor",
  maskImage: LIGHT_MASK,
  WebkitMaskImage: LIGHT_MASK,
};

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
    className="rounded-full bg-orange-500 px-8 py-3 font-extrabold italic text-zinc-950 outline-none hover:bg-orange-400 focus-visible:ring-4 focus-visible:ring-orange-300"
  >
    {props.children}
  </button>
);

const Overlay: React.FC<{ children: React.ReactNode }> = (props) => (
  <div className="absolute inset-0 z-20 flex overflow-y-auto bg-zinc-950/80 px-6 py-3 text-center">
    <div className="m-auto flex w-full flex-col items-center gap-4 md:gap-6">
      {props.children}
    </div>
  </div>
);

const OffsetSetting: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
}> = (props) => (
  <label className="flex w-full max-w-sm flex-col gap-2 text-sm">
    <span className="flex justify-between font-semibold">
      <FormattedMessage id="rhythm-rave/offset" />
      <span className="tabular-nums">
        <FormattedMessage
          id="rhythm-rave/offset-value"
          values={{ offset: props.offset_ms }}
        />
      </span>
    </span>
    <input
      type="range"
      min={-MAX_OFFSET_MS}
      max={MAX_OFFSET_MS}
      step={10}
      value={props.offset_ms}
      onChange={(event) => props.onChange(Number(event.target.value))}
      className="w-full accent-orange-500"
    />
    <span className="text-xs text-zinc-400">
      <FormattedMessage id="rhythm-rave/offset-help" />
    </span>
  </label>
);

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const { locale } = useIntl();
  const exit_url = locale === "en" ? "/" : `/${locale}/`;
  const lights_ref = useRef<Array<HTMLDivElement | null>>([]);
  const fans_ref = useRef<Array<SVGGElement | null>>([]);
  const is_motion_reduced_ref = useRef(false);
  const [is_pressed, setIsPressed] = useState(false);
  const { offset_ms, setOffset } = useOffset();

  const draw = useCallback((game: Game, time_s: number) => {
    DISCS.forEach((disc, i) => {
      const element = lights_ref.current[i];
      if (!element) return;

      const light = getLight(game, disc, time_s);
      const max_opacity = is_motion_reduced_ref.current
        ? REDUCED_MOTION_LIGHT
        : 1;
      // Stays at full brightness for a moment before fading out.
      const brightness = Math.min(1, (light?.intensity ?? 0) * 1.6);
      element.style.opacity = String(brightness * max_opacity);
      if (light) {
        // The colour only tells two sequences in a row apart.
        element.style.color =
          light.sequence_index % 2 === 0 ? "#ffc91f" : "#cfc4ff";
      }
    });

    if (is_motion_reduced_ref.current) return;

    // Up on the beat, one fan out of two on each side of the beat.
    const beat = (time_s - chart.first_beat_s) / BEAT_S;
    for (let i = 0; i < FANS_COUNT; i += 1) {
      const jump = Math.abs(Math.cos(Math.PI * (beat + (i % 2) / 2)));
      fans_ref.current[i]?.setAttribute(
        "transform",
        `translate(0 ${(-22 * jump).toFixed(1)})`,
      );
    }
  }, []);

  const {
    phase,
    game,
    board_index,
    countdown,
    remaining_s,
    start,
    pause,
    resume,
    hit,
  } = useRhythmRave(chart, offset_ms, draw);

  const { onPauseSitePlayer } = props;
  useEffect(() => {
    onPauseSitePlayer();
  }, [onPauseSitePlayer]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      is_motion_reduced_ref.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // After an in-app navigation, Gatsby takes the focus away from Start.
  useEffect(() => {
    if (phase !== "idle") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      if ((event.target as Element).closest("a, button, input")) return;
      event.preventDefault();
      start();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [phase, start]);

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
  const is_playing = phase === "playing";

  return (
    <div
      data-phase={phase}
      onPointerDown={(event) => {
        if (!is_playing) return;
        setIsPressed(true);
        hit(event.timeStamp);
      }}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      className={clsx(
        "relative flex h-[100dvh] select-none flex-col overflow-hidden bg-zinc-950 text-zinc-50",
        is_playing && "touch-none",
      )}
    >
      <Backdrop />
      <Crowd ref={fans_ref} />
      <StageEdge />

      {result.perfect >= result.total / 2 && (
        <div className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_60px_10px_#a855f7]" />
      )}

      {/* Above the overlays, so that the exit is always reachable. */}
      <div className="relative z-30 flex items-center justify-between gap-3 p-3 md:p-4">
        <div className="w-20 shrink-0 md:w-28">
          {is_playing && (
            <button
              type="button"
              onPointerDown={stopPropagation}
              onClick={pause}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 hover:bg-zinc-800"
            >
              <PauseIcon className="h-5 w-5" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/pause" />
              </span>
            </button>
          )}
        </div>

        {is_playing && <Gauge result={result} />}

        <div className="flex w-20 shrink-0 items-center justify-end gap-2 md:w-28">
          {is_playing && (
            <div className="flex items-center gap-1 text-xs font-semibold tabular-nums md:text-sm">
              <HourglassIcon className="hidden h-4 w-4 text-amber-400 md:block" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/time-left" />
              </span>
              {formatTime(remaining_s)}
            </div>
          )}
          <Link
            to={exit_url}
            onPointerDown={stopPropagation}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 hover:bg-zinc-800"
          >
            <XIcon className="h-5 w-5" />
            <span className="sr-only">
              <FormattedMessage id="rhythm-rave/exit" />
            </span>
          </Link>
        </div>
      </div>

      <div className="relative flex h-8 shrink-0 justify-center">
        {is_playing && isAccelerationNext(game, board_index) && (
          <div className="self-start rounded-full bg-black px-4 py-1 text-sm font-extrabold italic">
            <FormattedMessage id="rhythm-rave/acceleration" />
          </div>
        )}
      </div>

      <div className="relative flex flex-1 items-center px-2 md:px-12">
        <div className="absolute inset-x-6 h-4 border-y-2 border-black bg-zinc-800 md:inset-x-16 md:h-6" />

        <div className="relative flex h-full w-full items-center justify-between">
          {DISCS.map((disc, i) => (
            <div
              key={disc}
              className="relative flex h-full w-[12.5%] items-center justify-center"
            >
              <div
                ref={(element) => {
                  lights_ref.current[i] = element;
                }}
                style={{ opacity: 0, ...LIGHT_STYLE }}
                className="pointer-events-none absolute -inset-y-[22%] w-4/5 will-change-[opacity]"
              />
              <Disc
                is_open={open_discs.includes(disc)}
                color={DISC_COLORS[i % DISC_COLORS.length]}
              />
            </div>
          ))}

          <div className="relative flex h-full w-[14.5%] items-center justify-center">
            <HitDisc />

            {last_judgement && is_playing && (
              <React.Fragment key={last_judged_index}>
                {last_judgement === "perfect" && <PerfectBurst />}
                <div
                  className={clsx(
                    "absolute bottom-[calc(50%+2.25rem)] text-sm font-extrabold italic duration-150 animate-in fade-in zoom-in-50 [text-shadow:0_0_4px_#000,0_2px_0_#000] motion-reduce:animate-none md:bottom-[calc(50%+4.25rem)] md:text-3xl",
                    last_judgement === "perfect"
                      ? "text-amber-300"
                      : "text-zinc-300",
                  )}
                >
                  <FormattedMessage id={`rhythm-rave/${last_judgement}`} />
                </div>
              </React.Fragment>
            )}
          </div>
        </div>

        {countdown !== null && is_playing && (
          <div className="absolute inset-x-0 top-0 text-center text-6xl font-extrabold italic text-amber-300 [text-shadow:0_4px_0_#000]">
            {countdown > 0 ? (
              countdown
            ) : (
              <span className="uppercase">
                <FormattedMessage id="rhythm-rave/go" />
              </span>
            )}
          </div>
        )}
      </div>

      {/* Leaves the crowd visible below the discs. */}
      <div className="relative h-[22%] shrink-0">
        <div
          aria-hidden
          className="absolute bottom-4 right-4 h-16 w-20 md:bottom-6 md:right-10 md:h-24 md:w-32"
        >
          <div className="absolute bottom-0 h-3/5 w-full rounded-[50%] border-2 border-black bg-zinc-800" />
          <div
            className={clsx(
              "absolute left-[12%] h-3/5 w-[76%] rounded-[50%] border-b-8",
              is_pressed
                ? "bottom-[22%] border-amber-600 bg-amber-300"
                : "bottom-[34%] border-red-800 bg-red-500",
            )}
          />
        </div>
      </div>

      {(phase === "idle" || phase === "loading") && (
        <Overlay>
          <h1 className="text-4xl font-extrabold italic md:text-6xl">
            Rhythm Rave
          </h1>
          <p className="max-w-md text-sm text-zinc-300 md:text-base">
            <FormattedMessage id="rhythm-rave/rules" />{" "}
            <FormattedMessage id="rhythm-rave/controls" />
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
          <OffsetSetting offset_ms={offset_ms} onChange={setOffset} />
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
          <OffsetSetting offset_ms={offset_ms} onChange={setOffset} />
        </Overlay>
      )}

      {phase === "finished" && (
        <Result
          result={result}
          exit_url={exit_url}
          onSave={props.onSaveResult}
          onRestart={start}
        />
      )}
    </div>
  );
};

export const RhythmRave = connector(Wrapper);
