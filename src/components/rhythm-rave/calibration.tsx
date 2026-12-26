import React, { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import clsx from "clsx";
import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import {
  CALIBRATION_BEAT_S,
  CALIBRATION_TAPS,
  measureDelay,
} from "@/lib/rhythm-rave/calibration";
import { BeatPlayer } from "./beat-player";
import { HitDisc } from "./disc";
import { MAX_OFFSET_MS } from "./use-offset";

const VOLUME = 0.7;
const OFFSET_STEP_MS = 10;
/** Without a tap for this long, the next one starts a new measure. */
const REST_MS = 1500;

const RING_RADIUS = 46;
const RING_GAP_DEG = 8;

type Status = "tapping" | "unsteady" | "saved";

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

const Stepper: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
}> = ({ offset_ms, onChange }) => {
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

/**
 * Finds how late the sound reaches the player, who taps along with a beat. The
 * result is kept at once. Nothing moves with the beat, so that they follow the
 * sound only.
 */
const CalibrationContent: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
}> = (props) => {
  const content_ref = useRef<HTMLDivElement>(null);
  const player_ref = useRef<BeatPlayer | null>(null);
  const last_tap_ms_ref = useRef(0);
  const [taps, setTaps] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>("tapping");

  useEffect(() => {
    const player = new BeatPlayer(CALIBRATION_BEAT_S, VOLUME);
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

  const tap = (event_timestamp_ms: number) => {
    const player = player_ref.current;
    if (!player) return;

    const rest_ms = event_timestamp_ms - last_tap_ms_ref.current;
    last_tap_ms_ref.current = event_timestamp_ms;
    // The player goes on tapping for a moment once the measure is done.
    if (status === "saved" && rest_ms < REST_MS) return;

    // The event can be handled a few milliseconds after the actual press.
    const age_s = Math.max(0, performance.now() - event_timestamp_ms) / 1000;
    const time_s = player.getTime() - age_s;
    // The first beat has not been heard yet.
    if (time_s < -CALIBRATION_BEAT_S / 2) return;

    const next = rest_ms < REST_MS ? [...taps, time_s] : [time_s];
    if (next.length < CALIBRATION_TAPS) {
      setTaps(next);
      if (status === "saved") setStatus("tapping");
      return;
    }

    const delay_ms = measureDelay(next);
    if (delay_ms === null) {
      setTaps([]);
      setStatus("unsteady");
      return;
    }
    setTaps(next);
    setStatus("saved");
    props.onChange(clampOffset(delay_ms));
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
      onKeyDown={(event) => {
        // The game behind also listens to Space.
        event.stopPropagation();
        if (event.code !== "Space") return;
        if ((event.target as Element).closest("button")) return;
        event.preventDefault();
        if (!event.repeat) tap(event.timeStamp);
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
        <div className="m-auto flex w-full max-w-4xl flex-col items-center justify-center gap-6 md:gap-8 landscape:[@media(max-height:500px)]:flex-row landscape:[@media(max-height:500px)]:gap-10">
          <div className="max-w-md space-y-2 text-center">
            <h2
              dir="auto"
              className="text-2xl font-extrabold italic md:text-3xl"
            >
              <FormattedMessage id="rhythm-rave/calibration/tap" />
            </h2>
            <p dir="auto" className="text-sm text-zinc-300 md:text-base">
              <FormattedMessage id="rhythm-rave/calibration/tap-help" />
            </p>
            {/* Keeps its height, so that the disc does not move. */}
            <p
              dir="auto"
              role="status"
              className={clsx(
                "min-h-[2.5rem] text-sm font-semibold",
                status === "saved" ? "text-lime-400" : "text-amber-300",
              )}
            >
              {status !== "tapping" && (
                <FormattedMessage id={`rhythm-rave/calibration/${status}`} />
              )}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-6 [@media(max-height:500px)]:gap-2">
            <div className="relative flex aspect-square w-[min(60vw,38vh,16rem)] items-center justify-center">
              <TapsRing count={taps.length} />
              <div
                key={taps.length}
                className={clsx(
                  "flex w-[74%] justify-center",
                  taps.length > 0 &&
                    "duration-150 animate-in zoom-in-90 motion-reduce:animate-none",
                )}
              >
                <HitDisc />
              </div>
            </div>
            <Stepper
              offset_ms={props.offset_ms}
              onChange={(value) => props.onChange(clampOffset(value))}
            />
          </div>
        </div>
      </div>
    </DialogPrimitive.Content>
  );
};

/** Button that opens the calibration over the screen it is on. */
export const Calibration: React.FC<{
  offset_ms: number;
  onChange: (value: number) => void;
  /** Called on closing, with the new offset, when it is not the same. */
  onChanged: (value: number) => void;
  /** The button. */
  children: React.ReactElement;
}> = (props) => {
  const initial_offset_ref = useRef(props.offset_ms);

  return (
    <DialogPrimitive.Root
      onOpenChange={(is_open) => {
        if (is_open) initial_offset_ref.current = props.offset_ms;
        else if (props.offset_ms !== initial_offset_ref.current) {
          props.onChanged(props.offset_ms);
        }
      }}
    >
      <DialogPrimitive.Trigger asChild>{props.children}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <CalibrationContent
          offset_ms={props.offset_ms}
          onChange={props.onChange}
        />
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
