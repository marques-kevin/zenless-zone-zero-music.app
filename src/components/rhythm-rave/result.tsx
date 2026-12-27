import React, { useEffect, useRef, useState } from "react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Song } from "@/lib/rhythm-rave/songs";
import { GameResult } from "@/lib/rhythm-rave/types";
import { SaveResultOutcome } from "@/redux/rhythm-rave/actions";
import { Leaderboard, LeaderboardProps } from "./leaderboard";

// A player may still be tapping Space when the game ends.
const RESTART_DELAY_MS = 1000;

const BestScore: React.FC<{ outcome: SaveResultOutcome }> = ({ outcome }) => {
  if (outcome.status === "signed_out") return null;
  if (outcome.status === "error") {
    return <FormattedMessage id="rhythm-rave/best-score-error" />;
  }
  if (outcome.is_new_best) {
    return <FormattedMessage id="rhythm-rave/new-best-score" />;
  }
  return (
    <FormattedMessage
      id="rhythm-rave/best-score"
      values={{ perfect: outcome.best.perfect, total: outcome.best.total }}
    />
  );
};

const button_class =
  "min-w-[9rem] rounded-full border-2 border-zinc-700 bg-zinc-950 px-6 py-2.5 text-center font-extrabold italic outline-none hover:bg-zinc-800 focus-visible:ring-4 focus-visible:ring-white disabled:opacity-50";

export const Result: React.FC<{
  result: GameResult;
  song: Song;
  leaderboard: LeaderboardProps;
  onSongs: () => void;
  onSave: (result: GameResult) => Promise<SaveResultOutcome>;
  onRestart: () => void;
}> = ({ result, song, leaderboard, onSongs, onSave, onRestart }) => {
  const restart_ref = useRef<HTMLButtonElement>(null);
  const [can_restart, setCanRestart] = useState(false);

  const [outcome, setOutcome] = useState<SaveResultOutcome | null>(null);

  // Once, when the game ends. The buttons do not wait for the answer.
  useEffect(() => {
    let is_mounted = true;
    onSave(result).then((next) => {
      if (is_mounted) setOutcome(next);
    });
    return () => {
      is_mounted = false;
    };
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setCanRestart(true), RESTART_DELAY_MS);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (can_restart) restart_ref.current?.focus();
  }, [can_restart]);

  return (
    <div className="absolute inset-0 z-20 flex overflow-y-auto bg-zinc-950/70">
      <div className="my-auto flex w-full flex-col items-center gap-3 border-y-4 border-zinc-950 bg-gradient-to-b from-amber-400 to-orange-600 px-6 py-4 md:gap-4 md:py-8">
        <div
          role="status"
          className="flex w-full flex-col items-center gap-3 md:gap-4"
        >
          <div className="flex flex-col items-center">
            <div className="text-6xl font-extrabold italic leading-none text-white [text-shadow:0_3px_0_#18181b] md:text-8xl">
              {result.rank ?? "–"}
            </div>
            <div className="mt-1 text-center text-xl font-extrabold uppercase italic text-zinc-950 md:text-2xl">
              <FormattedMessage
                id={result.rank ? "rhythm-rave/success" : "rhythm-rave/no-rank"}
              />
            </div>
          </div>

          <dl className="w-full max-w-sm space-y-2 font-extrabold italic">
            <div className="flex justify-between rounded-full bg-zinc-950/85 px-4 py-1">
              <dt className="text-amber-400">
                <FormattedMessage id="rhythm-rave/perfect" />
              </dt>
              <dd className="tabular-nums">{result.perfect}</dd>
            </div>
            <div className="flex justify-between rounded-full bg-zinc-950/85 px-4 py-1">
              <dt className="text-red-400">
                <FormattedMessage id="rhythm-rave/fail" />
              </dt>
              <dd className="tabular-nums">{result.fail}</dd>
            </div>
          </dl>
        </div>

        {/* Keeps its height, so that the buttons do not move. */}
        <div
          dir="auto"
          role="status"
          className="min-h-[1.25rem] text-center text-sm font-extrabold italic text-zinc-950"
        >
          {outcome && <BestScore outcome={outcome} />}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            ref={restart_ref}
            type="button"
            disabled={!can_restart}
            onClick={onRestart}
            className={button_class}
          >
            <FormattedMessage id="rhythm-rave/restart" />
          </button>
          <button type="button" onClick={onSongs} className={button_class}>
            <FormattedMessage id="rhythm-rave/songs" />
          </button>
          <Leaderboard song={song} {...leaderboard}>
            {/* Not before the score is saved: it would be missing. */}
            <button type="button" disabled={!outcome} className={button_class}>
              <FormattedMessage id="rhythm-rave/leaderboard/title" />
            </button>
          </Leaderboard>
        </div>
      </div>
    </div>
  );
};
