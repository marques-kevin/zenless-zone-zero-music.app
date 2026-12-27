import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "@/database/tracks";
import {
  advance,
  createGame,
  getBoardIndex,
  getLastHit,
  getResult,
  getSounds,
  press,
} from "@/lib/rhythm-rave/engine";
import { PressDelays, addPress, getGameStats } from "@/lib/rhythm-rave/stats";
import { Chart, Game } from "@/lib/rhythm-rave/types";
import { RhythmRaveEvents } from "@/types/analytics.type";
import { getCdnUrl } from "@/utils/get-cdn-url";
import { SongPlayer } from "./song-player";

export type Phase =
  "idle" | "loading" | "error" | "playing" | "paused" | "finished";

const COUNT_IN_BEATS = 4;
const END_DELAY_S = 1;

/**
 * Runs a game: sound, clock, presses and phases. `onFrame` is called on each
 * animation frame, outside React, to draw what moves. `offset_ms` is how late
 * the sound reaches the player, beyond what the browser reports. `onEvent` gets
 * what the statistics keep.
 */
export const useRhythmRave = (
  chart: Chart,
  offset_ms: number,
  onFrame: (game: Game, time_s: number, beat: number) => void,
  onEvent: (event: RhythmRaveEvents) => void,
) => {
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [game, setGameState] = useState(() => createGame(chart));
  const [board_index, setBoardIndex] = useState(0);
  const [countdown, setCountdown] = useState(COUNT_IN_BEATS);
  const [remaining_s, setRemaining] = useState(0);

  const phase_ref = useRef<Phase>("idle");
  const game_ref = useRef(game);
  const player_ref = useRef<SongPlayer | null>(null);
  const loading_ref = useRef<Promise<void> | null>(null);
  const on_frame_ref = useRef(onFrame);
  on_frame_ref.current = onFrame;
  const on_event_ref = useRef(onEvent);
  on_event_ref.current = onEvent;
  const attempts_ref = useRef<Record<string, number>>({});
  const press_delays_ref = useRef<PressDelays>({});
  /** Whether the game in progress still has to be reported as quit. */
  const is_running_ref = useRef(false);
  const offset_ref = useRef(offset_ms);
  offset_ref.current = offset_ms;

  const getTime = useCallback(
    (player: SongPlayer) => player.getTime() - offset_ref.current / 1000,
    [],
  );

  const setPhase = useCallback((next: Phase) => {
    phase_ref.current = next;
    setPhaseState(next);
  }, []);

  const setGame = useCallback((next: Game) => {
    game_ref.current = next;
    setGameState(next);
  }, []);

  const beat_s = 60 / chart.bpm;

  const getStats = useCallback(() => {
    const { title_id } = game_ref.current;
    return {
      track_id: title_id,
      attempt: attempts_ref.current[title_id],
      ...getGameStats(game_ref.current, press_delays_ref.current),
      offset_ms: offset_ref.current,
    };
  }, []);

  /** Once per game, whatever way it is left before the end. */
  const reportQuit = useCallback(() => {
    const player = player_ref.current;
    if (!is_running_ref.current || !player) return;
    is_running_ref.current = false;

    const start_s = chart.start_s ?? 0;
    const duration_s = getLastHit(game_ref.current) + END_DELAY_S - start_s;
    const played_s = getTime(player) - start_s;
    const progress = Math.max(0, Math.min(1, played_s / duration_s));
    on_event_ref.current({
      category: "rhythm-rave",
      action: "quit",
      data: { ...getStats(), progress_percent: Math.round(progress * 100) },
    });
  }, [chart, getStats, getTime]);

  const launch = useCallback(() => {
    const new_game = createGame(chart);
    setGame(new_game);
    setBoardIndex(0);
    player_ref.current?.start(
      {
        start_s: chart.start_s ?? 0,
        first_beat_s: chart.first_beat_s,
        count_in_s: COUNT_IN_BEATS * beat_s,
      },
      getSounds(new_game),
    );

    const attempt = (attempts_ref.current[chart.title_id] ?? 0) + 1;
    attempts_ref.current[chart.title_id] = attempt;
    press_delays_ref.current = {};
    is_running_ref.current = true;
    on_event_ref.current({
      category: "rhythm-rave",
      action: "start",
      data: { track_id: chart.title_id, attempt },
    });

    // The tab may have been hidden while the track was loading.
    if (document.hidden) {
      player_ref.current?.pause();
      setPhase("paused");
    } else {
      setPhase("playing");
    }
  }, [chart, beat_s, setGame, setPhase]);

  /**
   * Loads the song before the game starts. A failure is reported by `start`.
   * Call it from a user gesture: browsers keep the sound locked otherwise.
   */
  const prepare = useCallback(() => {
    if (player_ref.current) return;

    const player = new SongPlayer();
    const load = async () => {
      const track = tracks.find((t) => t.title_id === chart.title_id);
      if (!track) throw new Error(`Unknown track ${chart.title_id}`);
      await player.load(getCdnUrl(track.source));
    };
    player_ref.current = player;
    loading_ref.current = load();
    loading_ref.current.catch(() => {});
  }, [chart]);

  const start = useCallback(async () => {
    if (phase_ref.current === "loading" || phase_ref.current === "playing") {
      return;
    }

    let player: SongPlayer | null = null;

    try {
      prepare();
      player = player_ref.current;
      player?.resume();
      if (!player?.is_loaded) {
        setPhase("loading");
        await loading_ref.current;
        // The page may have been left during the download.
        if (player_ref.current !== player) return;
      }
      launch();
    } catch (error) {
      console.error(error);
      player?.close();
      if (player && player_ref.current !== player) return;
      player_ref.current = null;
      setPhase("error");
      on_event_ref.current({
        category: "rhythm-rave",
        action: "load-error",
        data: { track_id: chart.title_id, reason: String(error).slice(0, 200) },
      });
    }
  }, [chart, launch, prepare, setPhase]);

  const pause = useCallback(() => {
    if (phase_ref.current !== "playing") return;
    player_ref.current?.pause();
    setPhase("paused");
  }, [setPhase]);

  const resume = useCallback(() => {
    if (phase_ref.current !== "paused") return;
    player_ref.current?.resume();
    setPhase("playing");
  }, [setPhase]);

  /** Back to the choice of a song. The sound stays loaded. */
  const quit = useCallback(() => {
    reportQuit();
    player_ref.current?.pause();
    setPhase("idle");
  }, [reportQuit, setPhase]);

  const hit = useCallback(
    (event_timestamp_ms: number) => {
      const player = player_ref.current;
      if (phase_ref.current !== "playing" || !player) return;

      // The event can be handled a few milliseconds after the actual press.
      const age_s = Math.max(0, performance.now() - event_timestamp_ms) / 1000;
      const time_s = getTime(player) - age_s;
      press_delays_ref.current = addPress(
        press_delays_ref.current,
        game_ref.current,
        time_s,
      );
      const next = press(game_ref.current, time_s);
      if (next !== game_ref.current) setGame(next);
    },
    [getTime, setGame],
  );

  useEffect(() => {
    if (phase !== "playing") return;

    const end_s = getLastHit(game_ref.current) + END_DELAY_S;
    let frame = 0;

    const tick = () => {
      const player = player_ref.current;
      if (!player) return;

      const time_s = getTime(player);
      const next = advance(game_ref.current, time_s);
      if (next !== game_ref.current) setGame(next);

      setBoardIndex(getBoardIndex(next, time_s));
      setCountdown(Math.ceil((chart.first_beat_s - time_s) / beat_s));
      setRemaining(Math.ceil(end_s - Math.max(chart.start_s ?? 0, time_s)));
      on_frame_ref.current(
        next,
        time_s,
        (time_s - chart.first_beat_s) / beat_s,
      );

      if (time_s >= end_s) {
        player.fadeOut();
        setPhase("finished");
        is_running_ref.current = false;
        on_event_ref.current({
          category: "rhythm-rave",
          action: "finish",
          data: { ...getStats(), rank: getResult(next).rank ?? "none" },
        });
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, chart, beat_s, getStats, getTime, setGame, setPhase]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [pause]);

  // The tab is closed, or shows another site.
  useEffect(() => {
    window.addEventListener("pagehide", reportQuit);
    return () => window.removeEventListener("pagehide", reportQuit);
  }, [reportQuit]);

  // The player holds the sound of one song: another one needs its own.
  useEffect(() => {
    setGame(createGame(chart));
    setBoardIndex(0);

    return () => {
      reportQuit();
      player_ref.current?.close();
      player_ref.current = null;
    };
  }, [chart, reportQuit, setGame]);

  return {
    phase,
    game,
    board_index,
    // 3, 2, 1, 0 for the start signal, then nothing.
    countdown: countdown >= 0 && countdown < COUNT_IN_BEATS ? countdown : null,
    remaining_s,
    prepare,
    start,
    pause,
    resume,
    hit,
    quit,
  };
};
