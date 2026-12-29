import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  advance,
  createGame,
  getLastTime,
  getResult,
  press,
  release,
} from "@/lib/two-lanes/engine";
import { GameEvent, Lane, Level, Result } from "@/lib/two-lanes/types";
import { Labels, Renderer } from "./canvas/renderer";
import { Metronome } from "./metronome";

type Phase = "idle" | "playing" | "paused" | "finished";

const COUNT_IN_BEATS = 4;
const END_DELAY_S = 1;

// `event.code` is the place of the key: the same on every keyboard layout.
const KEYS: Record<string, Lane> = {
  ArrowUp: "top",
  KeyW: "top",
  KeyD: "top",
  KeyF: "top",
  ArrowDown: "bottom",
  KeyS: "bottom",
  KeyJ: "bottom",
  KeyK: "bottom",
};

// Placeholder texts: translated with the final screens.
const LABELS: Labels = {
  perfect: "PERFECT",
  great: "GREAT",
  good: "GOOD",
  miss: "MISS",
  dodge: "DODGE",
};

const button_class =
  "min-h-[3rem] rounded-full bg-teal-400 px-8 font-extrabold text-zinc-950 outline-none hover:bg-teal-300 focus-visible:ring-4 focus-visible:ring-white";

/** Playable board of the second game. Not on a page of the site yet. */
export const TwoLanes: React.FC<{ level: Level; offset_ms: number }> = ({
  level,
  offset_ms,
}) => {
  const canvas_ref = useRef<HTMLCanvasElement>(null);
  const renderer_ref = useRef<Renderer | null>(null);
  const player_ref = useRef<Metronome | null>(null);
  const game_ref = useRef(createGame(level));
  /** Lane of each finger or key that is down. */
  const inputs_ref = useRef(new Map<string, Lane>());
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<Result | null>(null);

  const getTime = useCallback(
    () => (player_ref.current?.getTime() ?? 0) - offset_ms / 1000,
    [offset_ms],
  );

  const react = (events: GameEvent[]) =>
    renderer_ref.current?.react(game_ref.current, events);

  const start = () => {
    player_ref.current ??= new Metronome();
    player_ref.current.resume();
    player_ref.current.start({
      bpm: level.bpm,
      duration_s: level.duration_s,
      count_in_beats: COUNT_IN_BEATS,
    });
    game_ref.current = createGame(level);
    inputs_ref.current.clear();
    renderer_ref.current?.reset();
    setPhase("playing");
  };

  const resume = () => {
    player_ref.current?.resume();
    setPhase("playing");
  };

  const down = (id: string, lane: Lane, timestamp_ms: number) => {
    if (inputs_ref.current.has(id)) return;
    inputs_ref.current.set(id, lane);
    const age_s = Math.max(0, performance.now() - timestamp_ms) / 1000;
    react(press(game_ref.current, lane, getTime() - age_s));
  };

  const up = (id: string, timestamp_ms: number) => {
    const lane = inputs_ref.current.get(id);
    if (!lane) return;
    inputs_ref.current.delete(id);
    // Another finger still holds the lane.
    if ([...inputs_ref.current.values()].includes(lane)) return;
    const age_s = Math.max(0, performance.now() - timestamp_ms) / 1000;
    react(release(game_ref.current, lane, getTime() - age_s));
  };

  useEffect(() => {
    if (!canvas_ref.current) return;
    const renderer = new Renderer(canvas_ref.current, LABELS);
    renderer.is_motion_reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    renderer_ref.current = renderer;
    renderer.draw(game_ref.current, -COUNT_IN_BEATS);
    return () => {
      player_ref.current?.close();
      player_ref.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const end_s = getLastTime(level) + END_DELAY_S;
    let frame = 0;

    const tick = () => {
      const game = game_ref.current;
      const time_s = getTime();
      react(advance(game, time_s));
      renderer_ref.current?.draw(game, time_s);
      if (game.is_over || time_s >= end_s) {
        player_ref.current?.stop();
        setResult(getResult(game));
        setPhase("finished");
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const pause = () => {
      player_ref.current?.pause();
      setPhase("paused");
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Escape") return pause();
      const lane = KEYS[event.code];
      if (!lane || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (!event.repeat) down(event.code, lane, event.timeStamp);
    };
    const onKeyUp = (event: KeyboardEvent) => up(event.code, event.timeStamp);
    const onVisibilityChange = () => document.hidden && pause();

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [phase, level, getTime]);

  return (
    <div
      data-phase={phase}
      dir="ltr"
      onPointerDown={(event) => {
        if (phase !== "playing") return;
        const is_left = event.clientX < window.innerWidth / 2;
        down(
          `pointer-${event.pointerId}`,
          is_left ? "top" : "bottom",
          event.timeStamp,
        );
      }}
      onPointerUp={(event) => up(`pointer-${event.pointerId}`, event.timeStamp)}
      onPointerCancel={(event) =>
        up(`pointer-${event.pointerId}`, event.timeStamp)
      }
      onContextMenu={(event) => event.preventDefault()}
      className="relative h-[100dvh] touch-none select-none overflow-hidden bg-zinc-950 text-zinc-50"
    >
      <canvas ref={canvas_ref} className="block h-full w-full" />
      {phase !== "playing" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-950/75 p-6 text-center">
          {phase === "finished" && result && (
            <div role="status" className="font-extrabold">
              <div className="text-6xl">{result.rank ?? "–"}</div>
              <div className="tabular-nums">
                {result.score} · {result.accuracy.toFixed(1)}% · x
                {result.max_combo}
              </div>
            </div>
          )}
          <button
            type="button"
            autoFocus
            onClick={phase === "paused" ? resume : start}
            className={button_class}
          >
            {phase === "paused" ? "Resume" : "Start"}
          </button>
        </div>
      )}
    </div>
  );
};
