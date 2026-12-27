import React from "react";
import clsx from "clsx";
import { RANK_THRESHOLDS } from "@/lib/rhythm-rave/engine";
import { GameResult, Rank } from "@/lib/rhythm-rave/types";

const RANK_COLORS: Record<Rank, string> = {
  B: "text-sky-400",
  A: "text-fuchsia-400",
  S: "text-orange-400",
  "S+": "text-amber-300",
};

// The gauge is full at the best rank.
const BEST_RATIO = RANK_THRESHOLDS[0].ratio;

export const Gauge: React.FC<{ result: GameResult }> = ({ result }) => {
  const ratio = result.total === 0 ? 0 : result.perfect / result.total;

  return (
    <div className="relative h-7 w-full max-w-md rounded-full border-2 border-zinc-700 bg-zinc-950 px-4">
      <div className="relative h-full">
        <div className="absolute inset-y-2 w-full overflow-hidden rounded-full bg-zinc-700">
          <div
            style={{ transform: `scaleX(${Math.min(1, ratio / BEST_RATIO)})` }}
            className="h-full w-full origin-left bg-lime-400 transition-transform duration-200 motion-reduce:transition-none"
          />
        </div>
        {RANK_THRESHOLDS.map(({ rank, ratio: threshold }) => (
          <span
            key={rank}
            style={{ left: `${(threshold / BEST_RATIO) * 100}%` }}
            className={clsx(
              "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-lg font-extrabold italic leading-none [text-shadow:0_0_3px_#000,0_0_3px_#000]",
              ratio >= threshold ? RANK_COLORS[rank] : "text-zinc-300"
            )}
          >
            {rank}
          </span>
        ))}
      </div>
    </div>
  );
};
