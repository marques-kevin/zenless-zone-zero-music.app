import React from "react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { BestScore } from "@/lib/two-lanes/best-score";
import { getLastTime } from "@/lib/two-lanes/engine";
import { Level } from "@/lib/two-lanes/types";
import { formatTime } from "@/lib/utils";

/** Radio buttons: the arrows of the keyboard go from one song to the next. */
export const SongSelect: React.FC<{
  levels: Level[];
  selected_id: string;
  /** By level id. */
  bests: Record<string, BestScore | null>;
  is_disabled: boolean;
  onSelect: (id: string) => void;
}> = ({ levels, selected_id, bests, is_disabled, onSelect }) => (
  <fieldset disabled={is_disabled} className="w-full">
    <legend className="sr-only">
      <FormattedMessage id="rhythm-rave/songs" />
    </legend>
    <div className="grid max-h-[50vh] gap-1.5 overflow-y-auto p-1 [@media(max-height:500px)]:max-h-[45vh] [@media(max-height:500px)]:grid-cols-2">
      {levels.map((level) => {
        const { id, title } = level;
        const best = bests[id];
        return (
          <label
            key={id}
            className="flex min-h-[2.75rem] cursor-pointer flex-col justify-center rounded-lg border-2 border-zinc-700 bg-zinc-900 px-4 py-1 text-left leading-tight hover:bg-zinc-800 has-[:checked]:border-yellow-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-white"
          >
            <input
              type="radio"
              name="two-lanes-song"
              value={id}
              checked={id === selected_id}
              onChange={() => onSelect(id)}
              className="sr-only"
            />
            <span className="flex items-baseline justify-between gap-3 font-extrabold">
              <span>{title}</span>
              <span className="text-sm tabular-nums text-zinc-400">
                {formatTime(getLastTime(level))}
              </span>
            </span>
            {best && (
              <span dir="auto" className="text-xs tabular-nums text-zinc-300">
                <FormattedMessage
                  id="two-lanes/best-score"
                  values={{ score: best.score, rank: best.rank ?? "–" }}
                />
              </span>
            )}
          </label>
        );
      })}
    </div>
  </fieldset>
);
