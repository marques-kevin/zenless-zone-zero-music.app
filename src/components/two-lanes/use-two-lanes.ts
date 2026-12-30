import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import { createGame, getResult } from "@/lib/two-lanes/engine";
import { FADE_S, getOutro } from "@/lib/two-lanes/outro";
import { Action, playAction, Recording } from "@/lib/two-lanes/recording";
import { LessonId, getLesson, tutorial_level } from "@/lib/two-lanes/tutorial";
import { GameEvent, Lane, Level, Result } from "@/lib/two-lanes/types";
import { TwoLanesEvents } from "@/types/analytics.type";
import { Labels, Renderer } from "./canvas/renderer";
import { Art, loadImages } from "./canvas/sprites";
import { isHit } from "./hits";
import { Clock, createMetronomeClock, createSongClock } from "./clock";

export type Phase =
  "idle" | "loading" | "error" | "playing" | "paused" | "finished";
type Mode = "song" | "tutorial";

// `event.code` is the place of the key: the same on every keyboard layout.
const KEYS: Record<string, Lane> = {
  KeyE: "top",
  KeyI: "top",
  ArrowUp: "top",
  KeyD: "bottom",
  KeyJ: "bottom",
  ArrowDown: "bottom",
};

/**
 * Runs a game on the canvas: sound, clock, presses and phases. `offset_ms` is
 * how late the sound reaches the player, beyond what the browser reports.
 */
export const useTwoLanes = (params: {
  canvas_ref: RefObject<HTMLCanvasElement>;
  level: Level;
  offset_ms: number;
  labels: Labels;
  /** null: simple shapes. */
  art?: Art | null;
  onEvent: (event: TwoLanesEvents) => void;
}) => {
  const { canvas_ref, level, labels, art = null } = params;
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [mode, setMode] = useState<Mode>("song");
  const [result, setResult] = useState<Result | null>(null);
  /** What it takes to show the last game again. */
  const [replay, setReplay] = useState<{
    recording: Recording;
    song: AudioBuffer;
  } | null>(null);
  const [lesson, setLesson] = useState<LessonId>("tap");

  const phase_ref = useRef<Phase>("idle");
  const mode_ref = useRef<Mode>("song");
  const renderer_ref = useRef<Renderer | null>(null);
  const clocks_ref = useRef<Partial<Record<Mode, Clock>>>({});
  const game_ref = useRef(createGame(level));
  const actions_ref = useRef<Action[]>([]);
  /** Kept across a pause: the sound fades once. */
  const is_fading_ref = useRef(false);
  /** Lane of each finger or key that is down. */
  const inputs_ref = useRef(new Map<string, Lane>());
  const offset_ref = useRef(params.offset_ms);
  offset_ref.current = params.offset_ms;
  const on_event_ref = useRef(params.onEvent);
  on_event_ref.current = params.onEvent;

  const setPhase = useCallback((next: Phase) => {
    phase_ref.current = next;
    setPhaseState(next);
  }, []);

  const getClock = () => clocks_ref.current[mode_ref.current];
  const getTime = useCallback(
    () => (getClock()?.getTime() ?? 0) - offset_ref.current / 1000,
    [],
  );

  const act = (action: Action) =>
    playAction(game_ref.current, actions_ref.current, action);
  const react = (events: GameEvent[]) =>
    renderer_ref.current?.react(game_ref.current, events);

  const report = useCallback(
    (action: "finish" | "quit") => {
      if (mode_ref.current !== "song") return;
      const { score, accuracy, rank, is_over } = getResult(game_ref.current);
      on_event_ref.current({
        category: "two-lanes",
        action,
        data: {
          track_id: level.id,
          score,
          accuracy_percent: Math.round(accuracy),
          rank: rank ?? "none",
          is_over,
          offset_ms: offset_ref.current,
        },
      });
    },
    [level],
  );

  const releaseAll = () => {
    inputs_ref.current.clear();
    act({ type: "let-go", time_s: getTime() });
  };

  const pause = useCallback(() => {
    if (phase_ref.current !== "playing") return;
    getClock()?.pause();
    releaseAll();
    setPhase("paused");
  }, [setPhase]);

  const resume = useCallback(() => {
    if (phase_ref.current !== "paused") return;
    getClock()?.resume();
    setPhase("playing");
  }, [setPhase]);

  const start = useCallback(
    async (next_mode: Mode) => {
      if (["loading", "playing"].includes(phase_ref.current)) return;
      getClock()?.pause();
      mode_ref.current = next_mode;
      setMode(next_mode);

      const is_tutorial = next_mode === "tutorial";
      let clock: Clock | undefined;
      try {
        clock = clocks_ref.current[next_mode] ??= is_tutorial
          ? createMetronomeClock(tutorial_level)
          : createSongClock(level);
        clock.resume();
        setPhase("loading");
        await clock.load();
        // The page may have been left during the download.
        if (clocks_ref.current[next_mode] !== clock) return;

        const played = is_tutorial ? tutorial_level : level;
        game_ref.current = createGame(played, is_tutorial);
        releaseAll();
        actions_ref.current = [];
        renderer_ref.current?.reset();
        setLesson("tap");
        is_fading_ref.current = false;
        clock.start();
        setPhase("playing");
        if (!is_tutorial) {
          on_event_ref.current({
            category: "two-lanes",
            action: "start",
            data: { track_id: level.id },
          });
        }
        // The tab may have been hidden while the track was loading.
        if (document.hidden) pause();
      } catch (error) {
        console.error(error);
        clock?.close();
        if (clock && clocks_ref.current[next_mode] !== clock) return;
        delete clocks_ref.current[next_mode];
        setPhase("error");
        on_event_ref.current({
          category: "two-lanes",
          action: "load-error",
          data: { track_id: level.id, reason: String(error).slice(0, 200) },
        });
      }
    },
    [level, pause, setPhase],
  );

  const quit = useCallback(() => {
    if (["playing", "paused"].includes(phase_ref.current)) report("quit");
    getClock()?.pause();
    setPhase("idle");
  }, [report, setPhase]);

  const down = useCallback(
    (id: string, lane: Lane, timestamp_ms: number) => {
      if (phase_ref.current !== "playing" || inputs_ref.current.has(id)) return;
      inputs_ref.current.set(id, lane);
      // The event can be handled a few milliseconds after the actual press.
      const age_s = Math.max(0, performance.now() - timestamp_ms) / 1000;
      const events = act({ type: "press", lane, time_s: getTime() - age_s });
      // Before the picture: the sound has to follow the finger.
      if (isHit(events)) getClock()?.hit();
      react(events);
    },
    [getTime],
  );

  const up = useCallback(
    (id: string, timestamp_ms: number) => {
      const lane = inputs_ref.current.get(id);
      if (!lane) return;
      inputs_ref.current.delete(id);
      // Another finger still holds the lane.
      if ([...inputs_ref.current.values()].includes(lane)) return;
      const age_s = Math.max(0, performance.now() - timestamp_ms) / 1000;
      const events = act({ type: "release", lane, time_s: getTime() - age_s });
      if (isHit(events)) getClock()?.hit();
      react(events);
    },
    [getTime],
  );

  useEffect(() => {
    if (!canvas_ref.current) return;
    const renderer = new Renderer(canvas_ref.current, labels);
    renderer_ref.current = renderer;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const redraw = () => {
      renderer.is_motion_reduced = query.matches;
      if (phase_ref.current !== "playing") {
        const time_s = phase_ref.current === "paused" ? getTime() : -9;
        renderer.draw(game_ref.current, time_s);
      }
    };
    redraw();
    query.addEventListener("change", redraw);
    window.addEventListener("resize", redraw);
    return () => {
      query.removeEventListener("change", redraw);
      window.removeEventListener("resize", redraw);
    };
  }, [canvas_ref, labels, getTime]);

  useEffect(() => {
    let is_current = true;
    const show = (...params: Parameters<Renderer["setArt"]>) => {
      renderer_ref.current?.setArt(...params);
      if (["playing", "paused"].includes(phase_ref.current)) return;
      renderer_ref.current?.draw(game_ref.current, -9);
    };
    if (!art) show(null);
    else {
      loadImages(art).then((images) => {
        if (is_current) show(art, images);
      });
    }
    return () => {
      is_current = false;
    };
  }, [art, canvas_ref, labels]);

  // Another song was chosen. Its clock is new: the cleanup at the end of this
  // hook closes the clocks when the level changes.
  useEffect(() => {
    if (["loading", "playing", "paused"].includes(phase_ref.current)) return;
    game_ref.current = createGame(level);
    renderer_ref.current?.reset();
    renderer_ref.current?.draw(game_ref.current, -9);
  }, [level]);

  useEffect(() => {
    if (phase !== "playing") return;
    const outro = getOutro(game_ref.current.level);
    let frame = 0;

    const tick = () => {
      const game = game_ref.current;
      const time_s = getTime();
      react(act({ type: "advance", time_s }));
      renderer_ref.current?.draw(game, time_s);
      if (mode_ref.current === "tutorial") setLesson(getLesson(time_s));

      if (time_s >= outro.fade_from_s && !is_fading_ref.current) {
        is_fading_ref.current = true;
        getClock()?.finish(FADE_S);
      }
      if (game.is_over || time_s >= outro.end_s) {
        if (!is_fading_ref.current) getClock()?.finish();
        releaseAll();
        setResult(getResult(game));
        const song = getClock()?.getSong();
        const recording = { level: game.level, actions: actions_ref.current };
        setReplay(song ? { recording, song } : null);
        report("finish");
        setPhase("finished");
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Escape") return pause();
      const lane = KEYS[event.code];
      if (!lane || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      if (!event.repeat) down(event.code, lane, event.timeStamp);
    };
    const onKeyUp = (event: KeyboardEvent) => up(event.code, event.timeStamp);
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibilityChange);
    // Keys released in another window are never reported.
    window.addEventListener("blur", pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", pause);
    };
  }, [phase, down, up, pause, getTime, report, setPhase]);

  useEffect(
    () => () => {
      if (["playing", "paused"].includes(phase_ref.current)) report("quit");
      Object.values(clocks_ref.current).forEach((clock) => clock.close());
      clocks_ref.current = {};
    },
    [report],
  );

  return {
    phase,
    is_tutorial: mode === "tutorial",
    lesson,
    result,
    replay,
    start,
    pause,
    resume,
    quit,
    down,
    up,
  };
};
