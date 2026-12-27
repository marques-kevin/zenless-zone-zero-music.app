import React from "react";
import clsx from "clsx";
import { getRank } from "@/lib/rhythm-rave/engine";

/** Rank of a score. Computed, as older scores were saved before the S+. */
export const RankBadge: React.FC<{
  score: { perfect: number; total: number } | undefined;
}> = ({ score }) => {
  const rank = score ? getRank(score.perfect, score.total) : null;

  return (
    <span className="flex h-9 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 text-xl font-extrabold italic md:h-11 md:w-11 md:text-2xl">
      {rank ? (
        <span
          dir="ltr"
          className={clsx(
            "bg-gradient-to-br bg-clip-text pr-0.5 text-transparent",
            rank === "S+"
              ? "from-white via-amber-300 to-orange-500 tracking-tighter"
              : "from-white via-sky-200 to-blue-500",
          )}
        >
          {rank}
        </span>
      ) : (
        <span className="text-zinc-600">–</span>
      )}
    </span>
  );
};
