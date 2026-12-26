import { useCallback, useEffect, useRef, useState } from "react";
import { getSounds } from "@/lib/rhythm-rave/engine";
import {
  LESSONS,
  TUTORIAL_BEAT_S,
  Tutorial,
  advanceTutorial,
  createTutorial,
  getCount,
  isOver,
  pressTutorial,
} from "@/lib/rhythm-rave/tutorial";
import { Game } from "@/lib/rhythm-rave/types";
import { LocalstorageServiceWindow } from "@/services/localstorage.service.window";
import { RhythmRaveEvents } from "@/types/analytics.type";
import { BeatPlayer } from "./beat-player";

const STORAGE_KEY = "rhythm-rave/tutorial-seen";
// Under the sounds of the discs, which the player has to follow.
const VOLUME = 0.35;

const storage = new LocalstorageServiceWindow();

export const isTutorialSeen = () => storage.getItem(STORAGE_KEY) !== null;

/**
 * Runs the guided try-out before a first game. `onFrame` is called on each
 * animation frame, as in a game. `onPlay` is called when the player finishes
 * or skips it, to go on with the song.
 */
export const useTutorial = (
  offset_ms: number,
  onFrame: (game: Game, time_s: number, beat: number) => void,
  onEvent: (event: RhythmRaveEvents) => void,
  onPlay: () => void,
) => {
  const [tutorial, setTutorialState] = useState<Tutorial | null>(null);
  const [count, setCount] = useState<number | null>(null);

  const tutorial_ref = useRef<Tutorial | null>(null);
  const player_ref = useRef<BeatPlayer | null>(null);
  const on_frame_ref = useRef(onFrame);
  on_frame_ref.current = onFrame;
  const on_event_ref = useRef(onEvent);
  on_event_ref.current = onEvent;
  const on_play_ref = useRef(onPlay);
  on_play_ref.current = onPlay;
  const offset_ref = useRef(offset_ms);
  offset_ref.current = offset_ms;

  const getTime = useCallback(
    (player: BeatPlayer) => player.getTime() - offset_ref.current / 1000,
    [],
  );

  const setTutorial = useCallback((next: Tutorial | null) => {
    tutorial_ref.current = next;
    setTutorialState(next);
  }, []);

  /** Call it from a user gesture: browsers keep the sound locked otherwise. */
  const start = useCallback(() => {
    const player = new BeatPlayer(TUTORIAL_BEAT_S, VOLUME);
    const next = createTutorial();
    player.schedule(getSounds(next.game));
    player_ref.current = player;
    setCount(null);
    setTutorial(next);
  }, [setTutorial]);

  const stop = useCallback(
    (outcome: "finish" | "skip" | "quit") => {
      const current = tutorial_ref.current;
      if (!current) return;

      player_ref.current?.close();
      player_ref.current = null;
      setTutorial(null);
      on_event_ref.current({
        category: "rhythm-rave",
        action: "tutorial",
        data: {
          outcome,
          lesson: Math.min(current.lesson + 1, LESSONS.length),
          misses: current.misses,
        },
      });
      if (outcome === "quit") return;

      storage.setItem(STORAGE_KEY, "true");
      on_play_ref.current();
    },
    [setTutorial],
  );

  const skip = useCallback(() => stop("skip"), [stop]);
  const quit = useCallback(() => stop("quit"), [stop]);

  const hit = useCallback(
    (event_timestamp_ms: number) => {
      const player = player_ref.current;
      const current = tutorial_ref.current;
      if (!player || !current) return;

      // The event can be handled a few milliseconds after the actual press.
      const age_s = Math.max(0, performance.now() - event_timestamp_ms) / 1000;
      const next = pressTutorial(current, getTime(player) - age_s);
      if (next !== current) setTutorial(next);
    },
    [getTime, setTutorial],
  );

  const is_active = tutorial !== null;

  useEffect(() => {
    if (!is_active) return;
    let frame = 0;

    const tick = () => {
      const player = player_ref.current;
      const current = tutorial_ref.current;
      if (!player || !current) return;

      const time_s = getTime(player);
      if (isOver(current, time_s)) {
        stop("finish");
        return;
      }

      const next = advanceTutorial(current, time_s);
      if (next !== current) {
        setTutorial(next);
        const is_new_try =
          next.game.sequences[0] !== current.game.sequences[0];
        if (is_new_try) player.schedule(getSounds(next.game));
      }
      setCount(getCount(next, time_s));
      on_frame_ref.current(next.game, time_s, time_s / TUTORIAL_BEAT_S);

      frame = requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) player_ref.current?.pause();
      else player_ref.current?.resume();
    };

    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", quit);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", quit);
    };
  }, [is_active, getTime, quit, setTutorial, stop]);

  // Leaving for another page of the site.
  useEffect(() => quit, [quit]);

  return { tutorial, count, start, skip, quit, hit };
};
