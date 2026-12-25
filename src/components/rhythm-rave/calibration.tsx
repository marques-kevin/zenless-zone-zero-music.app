import React, { useCallback, useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import clsx from "clsx";
import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import {
  CALIBRATION_BEAT_S,
  CALIBRATION_BEATS_PER_BAR,
  CALIBRATION_TAPS,
  getHitDistance,
  measureDelay,
} from "@/lib/rhythm-rave/calibration";
import { PERFECT_WINDOW_S } from "@/lib/rhythm-rave/engine";
import { CalibrationPlayer } from "./calibration-player";
import { Disc, HitDisc } from "./disc";
import { MAX_OFFSET_MS } from "./use-offset";

const OFFSET_STEP_MS = 10;
const DISC_COLORS = ["#3b82f6", "#a3e635", "#fb923c"];
/** Taps further than this from the last disc are not meant for it. */
const SCALE_S = 0.3;
const MARKS_COUNT = 5;
/** A player may still be tapping when the buttons replace the disc. */
const STEPPER_DELAY_MS = 1000;

const RING_RADIUS = 46;
const RING_GAP_DEG = 8;

type Step = "measure" | "check";
type Mark = { id: number; distance_s: number };

const clampOffset = (value: number) =>
  Math.max(-MAX_OFFSET_MS, Math.min(MAX_OFFSET_MS, value));

const stopPropagation = (event: React.SyntheticEvent) =>
  event.stopPropagation();

/** One segment per tap, around the disc. */
const TapsRing: React.FC<{ count: number }> = ({ count }) => {
  const segment_deg = 360 / CALIBRATION_TAPS;

  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
      {Array.from({ length: CALIBRATION_TAPS }, (_, i) => (
        <circle
          key={i}
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="5"
          pathLength={360}
          strokeDasharray={`${segment_deg - RING_GAP_DEG} 360`}
          strokeDashoffset={-(i * segment_deg + RING_GAP_DEG / 2)}
          className={i < count ? "stroke-lime-400" : "stroke-zinc-700"}
        />
      ))}
    </svg>
  );
};

/** Nothing moves with the beat here: the player must follow the sound only. */
const Measure: React.FC<{ taps_count: number; is_unsteady: boolean }> = (
  props,
) => (
  <>
    <div className="max-w-md space-y-2 text-center">
      <h2 dir="auto" className="text-2xl font-extrabold italic md:text-3xl">
        <FormattedMessage id="rhythm-rave/calibration/tap" />
      </h2>
      <p dir="auto" className="text-sm text-zinc-300 md:text-base">
        <FormattedMessage id="rhythm-rave/calibration/tap-help" />
      </p>
      <p
        dir="auto"
        role="status"
        className="min-h-[2.5rem] text-sm font-semibold text-amber-300"
      >
        {props.is_unsteady && (
          <FormattedMessage id="rhythm-rave/calibration/unsteady" />
        )}
      </p>
    </div>
    <div className="relative flex aspect-square w-[min(60vw,40vh,16rem)] shrink-0 items-center justify-center">
      <TapsRing count={props.taps_count} />
      <div
        key={props.taps_count}
        className={clsx(
          "flex w-[74%] justify-center",
          props.taps_count > 0 &&
            "duration-150 animate-in zoom-in-90 motion-reduce:animate-none",
        )}
      >
        <HitDisc />
      </div>
    </div>
  </>
);

const Scale: React.FC<{ marks: Mark[] }> = ({ marks }) => {
  const last = marks[marks.length - 1];
  const getPosition = (distance_s: number) =>
    `${50 + (distance_s / SCALE_S) * 50}%`;

  return (
    // Time goes from left to right, like the discs, in Arabic too.
    <div dir="ltr" className="w-full max-w-md">
      <div className="relative h-8 overflow-hidden rounded-full border-2 border-zinc-700 bg-zinc-950">
        <div
          style={{
            left: getPosition(-PERFECT_WINDOW_S),
            right: getPosition(-PERFECT_WINDOW_S),
          }}
          className="absolute inset-y-0 bg-lime-400/25"
        />
        <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-lime-400" />
        {marks.map((mark, i) => (
          <div
            key={mark.id}
            style={{
              left: getPosition(mark.distance_s),
              opacity: (i + 1 + MARKS_COUNT - marks.length) / MARKS_COUNT,
            }}
            className={clsx(
              "absolute inset-y-1 w-1.5 -translate-x-1/2 rounded-full",
              mark === last ? "bg-white" : "bg-zinc-300",
            )}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between gap-2 text-xs font-semibold text-zinc-400">
        <span>
          <FormattedMessage id="rhythm-rave/calibration/early" />
        </span>
        <span className="text-lime-400">
          <FormattedMessage id="rhythm-rave/perfect" />
        </span>
        <span>
          <FormattedMessage id="rhythm-rave/calibration/late" />
        </span>
      </div>
    </div>
  );
};

const Stepper: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
}> = ({ offset_ms, onChange }) => {
  const [is_ready, setIsReady] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setIsReady(true), STEPPER_DELAY_MS);
    return () => clearTimeout(timeout);
  }, []);

  const button_class =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-zinc-600 bg-zinc-900 outline-none hover:bg-zinc-700 focus-visible:ring-4 focus-visible:ring-white";

  return (
    <div
      dir="ltr"
      onPointerDown={stopPropagation}
      className="flex items-center gap-4"
    >
      <button
        type="button"
        disabled={!is_ready}
        onClick={() => onChange(offset_ms - OFFSET_STEP_MS)}
        className={button_class}
      >
        <MinusIcon className="h-5 w-5" strokeWidth={3} />
        <span className="sr-only">
          <FormattedMessage id="rhythm-rave/calibration/decrease" />
        </span>
      </button>
      <div role="status" className="min-w-[8rem] text-center">
        <div dir="auto" className="text-xs font-semibold text-zinc-400">
          <FormattedMessage id="rhythm-rave/offset" />
        </div>
        <div dir="auto" className="text-xl font-extrabold tabular-nums">
          <FormattedMessage
            id="rhythm-rave/offset-value"
            values={{ offset: <bdi key="offset">{offset_ms}</bdi> }}
          />
        </div>
      </div>
      <button
        type="button"
        disabled={!is_ready}
        onClick={() => onChange(offset_ms + OFFSET_STEP_MS)}
        className={button_class}
      >
        <PlusIcon className="h-5 w-5" strokeWidth={3} />
        <span className="sr-only">
          <FormattedMessage id="rhythm-rave/calibration/increase" />
        </span>
      </button>
    </div>
  );
};

/** A short loop of the game, to see and feel the delay before keeping it. */
const Check: React.FC<{
  offset_ms: number;
  marks: Mark[];
  getTime: () => number;
  onChange: (value: number) => void;
}> = ({ offset_ms, marks, getTime, onChange }) => {
  const lights_ref = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      const beat = getTime() / CALIBRATION_BEAT_S;
      lights_ref.current.forEach((element, i) => {
        if (!element) return;
        const age =
          (((beat - i) % CALIBRATION_BEATS_PER_BAR) +
            CALIBRATION_BEATS_PER_BAR) %
          CALIBRATION_BEATS_PER_BAR;
        const is_lit = beat >= 0 && age < 1;
        element.style.opacity = String(is_lit ? 1 - age : 0);
      });
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [getTime]);

  return (
    <>
      <div className="max-w-md space-y-2 text-center">
        <h2 dir="auto" className="text-2xl font-extrabold italic md:text-3xl">
          <FormattedMessage id="rhythm-rave/calibration/check" />
        </h2>
        <p dir="auto" className="text-sm text-zinc-300 md:text-base">
          <FormattedMessage id="rhythm-rave/calibration/check-help" />
        </p>
      </div>
      <div
        dir="ltr"
        className="relative flex w-full max-w-md items-center justify-between"
      >
        <div className="absolute inset-x-4 h-4 border-y-2 border-black bg-gradient-to-b from-zinc-500 via-zinc-800 to-zinc-950" />
        {Array.from({ length: CALIBRATION_BEATS_PER_BAR }, (_, i) => {
          const is_hit = i === CALIBRATION_BEATS_PER_BAR - 1;
          return (
            <div
              key={i}
              className={clsx(
                "relative flex items-center justify-center",
                is_hit ? "w-[26%]" : "w-[19%]",
              )}
            >
              {is_hit ? <HitDisc /> : <Disc is_open color={DISC_COLORS[i]} />}
              <div
                ref={(element) => {
                  lights_ref.current[i] = element;
                }}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,#fff7d680_25%,#fde68a26_50%,#fff7d6cc_70%)] shadow-[0_0_0_4px_#fff,0_0_22px_8px_#fff1b8] will-change-[opacity]"
              />
            </div>
          );
        })}
      </div>
      <Scale marks={marks} />
      <Stepper offset_ms={offset_ms} onChange={onChange} />
    </>
  );
};

const pill_class =
  "rounded-full border-2 px-5 py-2 font-extrabold italic outline-none focus-visible:ring-4 focus-visible:ring-white md:px-9 md:text-lg";
const secondary_class =
  "border-zinc-600 bg-zinc-900 text-zinc-50 hover:bg-zinc-700";

/**
 * Finds how late the sound reaches the player: they tap along with a beat,
 * then check the result on a small board and keep it.
 */
const CalibrationContent: React.FC<{
  offset_ms: number;
  onSave: (value: number) => void;
}> = (props) => {
  const content_ref = useRef<HTMLDivElement>(null);
  const player_ref = useRef<CalibrationPlayer | null>(null);
  const [step, setStep] = useState<Step>("measure");
  const [taps, setTaps] = useState<number[]>([]);
  const [is_unsteady, setIsUnsteady] = useState(false);
  const [offset_ms, setOffset] = useState(props.offset_ms);
  const [marks, setMarks] = useState<Mark[]>([]);

  useEffect(() => {
    const player = new CalibrationPlayer();
    player_ref.current = player;

    const onVisibilityChange = () => {
      if (document.hidden) player.pause();
      else player.resume();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      player.close();
      player_ref.current = null;
    };
  }, []);

  /** Same clock as the game: judged with the delay being tried. */
  const getTime = useCallback(
    () => (player_ref.current?.getTime() ?? -1) - offset_ms / 1000,
    [offset_ms],
  );

  const changeOffset = (value: number) => {
    setOffset(clampOffset(value));
    // The former taps were judged with another delay.
    setMarks([]);
  };

  const goTo = (next: Step) => {
    setStep(next);
    setTaps([]);
    setMarks([]);
    setIsUnsteady(false);
    // The button just pressed goes away.
    content_ref.current?.focus();
  };

  const tap = (event_timestamp_ms: number) => {
    const player = player_ref.current;
    if (!player) return;

    // The event can be handled a few milliseconds after the actual press.
    const age_s = Math.max(0, performance.now() - event_timestamp_ms) / 1000;

    if (step === "check") {
      const distance_s = getHitDistance(getTime() - age_s);
      if (Math.abs(distance_s) > SCALE_S) return;
      setMarks((current) => [
        ...current.slice(1 - MARKS_COUNT),
        { id: event_timestamp_ms, distance_s },
      ]);
      return;
    }

    const time_s = player.getTime() - age_s;
    // The first beat has not been heard yet.
    if (time_s < -CALIBRATION_BEAT_S / 2) return;

    const next = [...taps, time_s];
    if (next.length < CALIBRATION_TAPS) {
      setTaps(next);
      return;
    }

    const delay_ms = measureDelay(next);
    if (delay_ms === null) {
      setTaps([]);
      setIsUnsteady(true);
      return;
    }
    goTo("check");
    setOffset(clampOffset(delay_ms));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // The game behind also listens to Space.
    event.stopPropagation();
    if (event.code !== "Space") return;
    if (step === "check" && (event.target as Element).closest("button")) return;
    event.preventDefault();
    if (!event.repeat) tap(event.timeStamp);
  };

  return (
    <DialogPrimitive.Content
      ref={content_ref}
      aria-describedby={undefined}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        content_ref.current?.focus();
      }}
      onPointerDown={(event) => {
        if (event.isPrimary) tap(event.timeStamp);
      }}
      onKeyDown={onKeyDown}
      onKeyUp={(event) => {
        // Keeps Space from also clicking a focused button.
        if (event.code === "Space" && step === "measure") {
          event.preventDefault();
        }
      }}
      className="fixed inset-0 z-50 flex h-[100dvh] touch-manipulation select-none flex-col bg-zinc-800 text-zinc-50 outline-none"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 bg-black px-3 py-2 md:px-6 md:py-3 [@media(max-height:500px)]:py-1">
        <DialogPrimitive.Title className="text-xl font-extrabold italic md:text-2xl">
          <FormattedMessage id="rhythm-rave/calibration/title" />
        </DialogPrimitive.Title>
        <DialogPrimitive.Close
          onPointerDown={stopPropagation}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 outline-none hover:bg-zinc-800 focus-visible:ring-4 focus-visible:ring-white"
        >
          <XIcon className="h-5 w-5" />
          <span className="sr-only">
            <FormattedMessage id="rhythm-rave/calibration/close" />
          </span>
        </DialogPrimitive.Close>
      </div>

      <div className="flex min-h-0 flex-1 overflow-y-auto p-4 [@media(max-height:500px)]:py-2">
        <div className="m-auto flex w-full flex-col items-center gap-5 md:gap-8 landscape:[@media(max-height:500px)]:grid landscape:[@media(max-height:500px)]:max-w-4xl landscape:[@media(max-height:500px)]:grid-cols-2 landscape:[@media(max-height:500px)]:justify-items-center landscape:[@media(max-height:500px)]:gap-x-8 landscape:[@media(max-height:500px)]:gap-y-3">
          {step === "measure" ? (
            <Measure taps_count={taps.length} is_unsteady={is_unsteady} />
          ) : (
            <Check
              offset_ms={offset_ms}
              marks={marks}
              getTime={getTime}
              onChange={changeOffset}
            />
          )}
        </div>
      </div>

      <div
        onPointerDown={stopPropagation}
        className="flex shrink-0 flex-wrap justify-center gap-3 bg-black px-3 py-3 md:py-4 [@media(max-height:500px)]:py-2"
      >
        {step === "measure" ? (
          <button
            type="button"
            onClick={() => goTo("check")}
            className={clsx(pill_class, secondary_class)}
          >
            <FormattedMessage id="rhythm-rave/calibration/by-hand" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => goTo("measure")}
              className={clsx(pill_class, secondary_class)}
            >
              <FormattedMessage id="rhythm-rave/calibration/retry" />
            </button>
            <button
              type="button"
              onClick={() => props.onSave(offset_ms)}
              className={clsx(
                pill_class,
                "border-orange-300 bg-orange-500 text-zinc-950 hover:bg-orange-400",
              )}
            >
              <FormattedMessage id="rhythm-rave/calibration/save" />
            </button>
          </>
        )}
      </div>
    </DialogPrimitive.Content>
  );
};

/** Button that opens the calibration over the screen it is on. */
export const Calibration: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
  /** The button. */
  children: React.ReactElement;
}> = (props) => {
  const [is_open, setIsOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={is_open} onOpenChange={setIsOpen}>
      <DialogPrimitive.Trigger asChild>{props.children}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <CalibrationContent
          offset_ms={props.offset_ms}
          onSave={(value) => {
            props.onChange(value);
            setIsOpen(false);
          }}
        />
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
