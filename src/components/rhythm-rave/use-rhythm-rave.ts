import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "@/database/tracks";
import {
  advance,
  createGame,
  getBoardIndex,
  getLastHit,
  getLightTimes,
  getResult,
  press,
} from "@/lib/rhythm-rave/engine";
import { Chart, Game } from "@/lib/rhythm-rave/types";
import { getCdnUrl } from "@/utils/get-cdn-url";
import { SongPlayer } from "./song-player";

export type Phase =
  "idle" | "loading" | "error" | "playing" | "paused" | "finished";

const COUNT_IN_BEATS = 4;
const END_DELAY_S = 1;

/**
 * Runs a game: sound, clock, presses and phases. `onFrame` is called on each
 * animation frame, outside React, to draw what moves. `offset_ms` is how late
 * the sound reaches the player, beyond what the browser reports.
 */
export const useRhythmRave = (
  chart: Chart,
  offset_ms: number,
  onFrame: (game: Game, time_s: number) => void,
) => {
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [game, setGameState] = useState(() => createGame(chart));
  const [board_index, setBoardIndex] = useState(0);
  const [countdown, setCountdown] = useState(COUNT_IN_BEATS);
  const [remaining_s, setRemaining] = useState(0);

  const phase_ref = useRef<Phase>("idle");
  const game_ref = useRef(game);
  const player_ref = useRef<SongPlayer | null>(null);
  const on_frame_ref = useRef(onFrame);
  on_frame_ref.current = onFrame;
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

  const launch = useCallback(() => {
    const new_game = createGame(chart);
    setGame(new_game);
    setBoardIndex(0);
    player_ref.current?.start(
      COUNT_IN_BEATS * beat_s - chart.first_beat_s,
      getLightTimes(new_game),
    );

    // The tab may have been hidden while the track was loading.
    if (document.hidden) {
      player_ref.current?.pause();
      setPhase("paused");
    } else {
      setPhase("playing");
    }
  }, [chart, beat_s, setGame, setPhase]);

  const start = useCallback(async () => {
    if (phase_ref.current === "loading" || phase_ref.current === "playing") {
      return;
    }

    if (player_ref.current) {
      player_ref.current.resume();
      launch();
      return;
    }

    setPhase("loading");
    let player: SongPlayer | null = null;

    try {
      const track = tracks.find((t) => t.title_id === chart.title_id);
      if (!track) throw new Error(`Unknown track ${chart.title_id}`);

      player = new SongPlayer();
      player_ref.current = player;
      await player.load(getCdnUrl(track.source));
      // The page may have been left during the download.
      if (player_ref.current !== player) return;
      launch();
    } catch (error) {
      console.error(error);
      player?.close();
      if (player && player_ref.current !== player) return;
      player_ref.current = null;
      setPhase("error");
    }
  }, [chart, launch, setPhase]);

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
    player_ref.current?.pause();
    setPhase("idle");
  }, [setPhase]);

  const hit = useCallback(
    (event_timestamp_ms: number) => {
      const player = player_ref.current;
      if (phase_ref.current !== "playing" || !player) return;

      // The event can be handled a few milliseconds after the actual press.
      const age_s = Math.max(0, performance.now() - event_timestamp_ms) / 1000;
      const perfect_before = getResult(game_ref.current).perfect;
      const next = press(game_ref.current, getTime(player) - age_s);
      if (getResult(next).perfect > perfect_before) player.clap();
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
      setRemaining(Math.ceil(Math.min(end_s, end_s - time_s)));
      on_frame_ref.current(next, time_s);

      if (time_s >= end_s) {
        player.fadeOut();
        setPhase("finished");
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, chart, beat_s, getTime, setGame, setPhase]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [pause]);

  // The player holds the sound of one song: another one needs its own.
  useEffect(() => {
    setGame(createGame(chart));
    setBoardIndex(0);

    return () => {
      player_ref.current?.close();
      player_ref.current = null;
    };
  }, [chart, setGame]);

  return {
    phase,
    game,
    board_index,
    // 3, 2, 1, 0 for the start signal, then nothing.
    countdown: countdown >= 0 && countdown < COUNT_IN_BEATS ? countdown : null,
    remaining_s,
    start,
    pause,
    resume,
    hit,
    quit,
  };
};
