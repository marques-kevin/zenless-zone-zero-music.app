import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { HourglassIcon, PauseIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { formatTime } from "@/lib/utils";
import {
  getLight,
  getResult,
  isAccelerationNext,
} from "@/lib/rhythm-rave/engine";
import { Song, SONGS } from "@/lib/rhythm-rave/songs";
import { Game, GameResult } from "@/lib/rhythm-rave/types";
import { connector, ContainerProps } from "./container/rhythm-rave.container";
import { Calibration } from "./calibration";
import { Disc, DISC_SIZE, HitDisc } from "./disc";
import { Gauge } from "./gauge";
import { Result } from "./result";
import {
  Backdrop,
  Crowd,
  moveScene,
  PerfectBurst,
  StageEdge,
  Woofers,
} from "./scene";
import { BestScores, SongSelect } from "./song-select";
import { getPrivacyUrl } from "@/utils/get-privacy-url";
import { useOffset } from "./use-offset";
import { TutorialGuide, TutorialSignal } from "./tutorial";
import { useRhythmRave } from "./use-rhythm-rave";
import { isTutorialSeen, useTutorial } from "./use-tutorial";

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
  "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)";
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

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const { locale } = useIntl();
  const exit_url = locale === "en" ? "/" : `/${locale}/`;
  const lights_ref = useRef<Array<HTMLDivElement | null>>([]);
  const glows_ref = useRef<Array<HTMLDivElement | null>>([]);
  const fans_ref = useRef<Array<SVGGElement | null>>([]);
  const woofers_ref = useRef<Array<SVGGElement | null>>([]);
  const is_motion_reduced_ref = useRef(false);
  const [is_pressed, setIsPressed] = useState(false);
  const { offset_ms, setOffset } = useOffset();
  const [song, setSong] = useState<Song>(SONGS[0]);
  const [best_scores, setBestScores] = useState<BestScores>({});
  const { chart } = song;
  const discs = useMemo(
    () => Array.from({ length: chart.discs_count }, (_, i) => i + 1),
    [chart],
  );

  const draw = useCallback(
    (game: Game, time_s: number, beat: number) => {
      discs.forEach((disc, i) => {
        const element = lights_ref.current[i];
        const glow = glows_ref.current[i];
        if (!element || !glow) return;

        const light = getLight(game, disc, time_s);
        const max_opacity = is_motion_reduced_ref.current
          ? REDUCED_MOTION_LIGHT
          : 1;
        // Stays at full brightness for a moment before fading out.
        const brightness = Math.min(1, (light?.intensity ?? 0) * 1.6);
        element.style.opacity = String(brightness * max_opacity);
        glow.style.opacity = element.style.opacity;
        if (light) {
          // The colour only tells two sequences in a row apart.
          element.style.color =
            light.sequence_index % 2 === 0 ? "#ffc91f" : "#cfc4ff";
        }
      });

      if (is_motion_reduced_ref.current) return;

      moveScene(
        { fans: fans_ref.current, woofers: woofers_ref.current },
        beat,
      );
    },
    [discs],
  );

  const {
    phase,
    countdown,
    remaining_s,
    prepare,
    start,
    pause,
    resume,
    quit,
    ...song_game
  } = useRhythmRave(chart, offset_ms, draw, props.onEvent);

  const { tutorial, ...guide } = useTutorial(
    offset_ms,
    draw,
    props.onEvent,
    start,
  );
  const is_tutorial = tutorial !== null;
  // The tutorial is played on the board of the game.
  const game = tutorial?.game ?? song_game.game;
  const board_index = is_tutorial ? 0 : song_game.board_index;
  const hit = is_tutorial ? guide.hit : song_game.hit;

  const startTutorial = guide.start;
  const openTutorial = useCallback(() => {
    try {
      // Both need the user gesture. The song loads during the tutorial.
      prepare();
      startTutorial();
    } catch {
      // Without sound, `start` shows the error.
      start();
    }
  }, [prepare, start, startTutorial]);

  const has_played = Object.keys(best_scores).length > 0;
  const play = useCallback(() => {
    if (has_played || isTutorialSeen()) start();
    else openTutorial();
  }, [has_played, openTutorial, start]);

  const reportCalibration = (value: number) =>
    props.onEvent({
      category: "rhythm-rave",
      action: "calibrate",
      data: { offset_ms: value },
    });

  const { onPauseSitePlayer, onAnnouncementSeen } = props;
  useEffect(() => {
    onPauseSitePlayer();
    onAnnouncementSeen();
  }, [onPauseSitePlayer, onAnnouncementSeen]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      is_motion_reduced_ref.current = query.matches;
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { user_id, onFetchBestScores, onSaveResult } = props;
  useEffect(() => {
    let is_current = true;
    setBestScores({});
    if (user_id) {
      onFetchBestScores().then((scores) => {
        // A game may have ended in the meantime: its score is more recent.
        if (is_current) setBestScores((saved) => ({ ...scores, ...saved }));
      });
    }
    return () => {
      is_current = false;
    };
  }, [user_id, onFetchBestScores]);

  const saveResult = useCallback(
    async (result: GameResult) => {
      const outcome = await onSaveResult(result);
      if (outcome.status === "saved") {
        setBestScores((scores) => ({
          ...scores,
          [result.title_id]: outcome.best,
        }));
      }
      return outcome;
    },
    [onSaveResult],
  );

  const leaderboard = {
    user_id: user_id ?? null,
    onFetch: props.onFetchLeaderboard,
    onSetName: props.onSetPlayerName,
    onSignIn: props.onSignIn,
  };

  const is_selecting =
    !is_tutorial &&
    (phase === "idle" || phase === "loading" || phase === "error");
  const is_playing = phase === "playing";
  const is_hitting = is_playing || is_tutorial;

  // After an in-app navigation, Gatsby takes the focus away from Start.
  useEffect(() => {
    if (!is_selecting || phase === "loading") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat) return;
      if ((event.target as Element).closest("a, button, input")) return;
      event.preventDefault();
      play();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [is_selecting, phase, play]);

  useEffect(() => {
    if (!is_hitting) return;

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
  }, [is_hitting, hit]);

  const result = getResult(game);
  const { open_discs } = game.sequences[board_index];
  const last_judged_index =
    game.judgements.filter((judgement) => judgement !== null).length - 1;
  const last_judgement = game.judgements[last_judged_index];

  return (
    <div
      data-phase={is_tutorial ? "tutorial" : phase}
      onPointerDown={(event) => {
        if (!is_hitting) return;
        setIsPressed(true);
        hit(event.timeStamp);
      }}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      className={clsx(
        "relative flex h-[100dvh] select-none flex-col overflow-hidden bg-zinc-950 text-zinc-50",
        is_hitting && "touch-none",
      )}
    >
      <Backdrop />
      <Woofers ref={woofers_ref} />
      <Crowd ref={fans_ref} />
      <StageEdge />
      {/* Dims all the scenery, so that the discs and the lights lead. */}
      <div className="pointer-events-none absolute inset-0 bg-[#0b0214]/45" />

      {!is_tutorial && result.perfect >= result.total / 2 && (
        <div className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_32px_6px_#a855f7] md:shadow-[inset_0_0_60px_10px_#a855f7]" />
      )}

      {/* Above the overlays, so that the exit is always reachable. */}
      <div className="relative z-30 flex items-center justify-between gap-3 p-3 md:p-4 [@media(max-height:500px)]:px-6">
        <div className="w-10 shrink-0 md:w-36 [@media(max-height:500px)]:w-32">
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

        <div className="flex shrink-0 items-center justify-end gap-2 md:w-36 [@media(max-height:500px)]:w-32">
          {is_playing && (
            <div className="flex h-7 items-center gap-1 rounded-full border-2 border-zinc-700 bg-zinc-950 px-2 text-xs font-semibold tabular-nums md:px-3 md:text-sm">
              <HourglassIcon className="hidden h-4 w-4 text-amber-400 md:block" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/time-left" />
              </span>
              {formatTime(remaining_s)}
            </div>
          )}
          {!is_selecting && (
            <button
              type="button"
              onPointerDown={stopPropagation}
              onClick={() => {
                guide.quit();
                quit();
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 hover:bg-zinc-800"
            >
              <XIcon className="h-5 w-5" />
              <span className="sr-only">
                <FormattedMessage id="rhythm-rave/songs" />
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="relative flex h-8 shrink-0 justify-center">
        {is_playing && isAccelerationNext(game, board_index) && (
          <div className="self-start rounded-full border-2 border-amber-300 bg-black px-4 py-1 text-sm font-extrabold italic text-amber-200">
            <FormattedMessage id="rhythm-rave/acceleration" />
          </div>
        )}
      </div>

      <div className="relative flex flex-1 items-center px-3 md:px-12 [@media(max-height:500px)]:px-[8%]">
        <div className="absolute inset-x-6 h-4 border-y-2 border-black bg-gradient-to-b from-zinc-500 via-zinc-800 to-zinc-950 shadow-[0_6px_14px_#000000b3] md:inset-x-16 md:h-7 [@media(max-height:500px)]:inset-x-[10%] [@media(max-height:500px)]:h-5" />

        <div className="relative flex h-full w-full items-center justify-between">
          {discs.map((disc, i) => (
            <div
              key={disc}
              className="relative flex h-full w-[12.6%] items-center justify-center"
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
              <div
                ref={(element) => {
                  glows_ref.current[i] = element;
                }}
                style={{ opacity: 0 }}
                className={clsx(
                  "pointer-events-none absolute rounded-full bg-[radial-gradient(circle,#fff7d680_25%,#fde68a26_50%,#fff7d6cc_70%)] shadow-[0_0_0_4px_#fff,0_0_22px_8px_#fff1b8] will-change-[opacity]",
                  DISC_SIZE,
                )}
              />
            </div>
          ))}

          <div className="relative flex h-full w-[16.5%] items-center justify-center md:w-[14.5%] [@media(max-height:500px)]:w-[14.5%]">
            <HitDisc />
            {is_tutorial && <TutorialSignal count={guide.count} />}

            {last_judgement && is_hitting && guide.count === null && (
              <React.Fragment key={last_judged_index}>
                {last_judgement === "perfect" && <PerfectBurst />}
                <div
                  className={clsx(
                    "absolute bottom-[calc(50%+2.25rem)] right-0 whitespace-nowrap text-lg font-extrabold italic duration-150 animate-in fade-in zoom-in-50 [text-shadow:0_0_5px_#000,0_0_3px_#000,0_3px_0_#000] motion-reduce:animate-none md:bottom-[calc(50%+4.25rem)] md:right-auto md:text-4xl [@media(max-height:500px)]:bottom-[calc(50%+3.5rem)] [@media(max-height:500px)]:right-auto [@media(max-height:500px)]:text-2xl",
                    last_judgement === "perfect"
                      ? "text-amber-300"
                      : "text-white",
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
              <span dir="auto" className="uppercase">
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
          className="absolute bottom-4 right-4 h-16 w-20 md:bottom-6 md:right-10 md:h-24 md:w-32 [@media(max-height:500px)]:bottom-4 [@media(max-height:500px)]:right-6 [@media(max-height:500px)]:h-16 [@media(max-height:500px)]:w-20"
        >
          {/* Only with a mouse: touch screens rarely come with a keyboard. */}
          <kbd
            dir="auto"
            className={clsx(
              "absolute bottom-1 right-full mr-3 hidden whitespace-nowrap rounded-lg border-2 bg-zinc-900 px-5 py-1.5 font-sans text-base font-extrabold md:mr-5 md:px-8 md:text-lg [@media(hover:hover)_and_(pointer:fine)]:block",
              is_pressed
                ? "translate-y-1 border-amber-300 text-amber-300"
                : "border-zinc-400 text-zinc-50 shadow-[0_4px_0_#a1a1aa]",
            )}
          >
            <FormattedMessage id="rhythm-rave/space-key" />
          </kbd>
          <div className="absolute bottom-0 h-3/5 w-full rounded-[50%] border-2 border-black bg-gradient-to-b from-zinc-500 to-zinc-900 shadow-[0_6px_16px_4px_#000000b3]" />
          <div className="absolute bottom-[10%] left-[7%] h-1/2 w-[86%] rounded-[50%] bg-zinc-950" />
          <div
            className={clsx(
              "absolute left-[12%] h-3/5 w-[76%] rounded-[50%] border-b-8",
              is_pressed
                ? "bottom-[22%] border-amber-600 bg-gradient-to-b from-white to-amber-300 shadow-[0_0_24px_8px_#fbbf24]"
                : "bottom-[34%] border-red-900 bg-gradient-to-b from-orange-400 to-red-600",
            )}
          />
        </div>
      </div>

      {tutorial && <TutorialGuide tutorial={tutorial} onSkip={guide.skip} />}

      {is_selecting && (
        <SongSelect
          selected={song}
          best_scores={best_scores}
          exit_url={exit_url}
          is_loading={phase === "loading"}
          has_error={phase === "error"}
          offset_ms={offset_ms}
          onOffsetChange={setOffset}
          onCalibrated={reportCalibration}
          privacy_url={getPrivacyUrl(locale)}
          onSelect={setSong}
          onStart={play}
          onTutorial={openTutorial}
          leaderboard={leaderboard}
        />
      )}

      {phase === "paused" && (
        <Overlay>
          <Button onClick={resume} autoFocus>
            <FormattedMessage id="rhythm-rave/resume" />
          </Button>
          <Calibration
            offset_ms={offset_ms}
            onChange={setOffset}
            onChanged={reportCalibration}
          >
            <button
              type="button"
              className="flex items-center gap-2 rounded-full border-2 border-zinc-600 bg-zinc-900 px-6 py-2 font-extrabold italic outline-none hover:bg-zinc-700 focus-visible:ring-4 focus-visible:ring-white"
            >
              <SlidersHorizontalIcon className="h-4 w-4" />
              <FormattedMessage id="rhythm-rave/calibrate" />
            </button>
          </Calibration>
        </Overlay>
      )}

      {phase === "finished" && (
        <Result
          result={result}
          song={song}
          leaderboard={leaderboard}
          onSongs={quit}
          onSave={saveResult}
          onRestart={start}
        />
      )}
    </div>
  );
};

export const RhythmRave = connector(Wrapper);
