import React from "react";
import clsx from "clsx";

/** A record with a cover printed on it. */
export const Vinyl: React.FC<{ cover: string; className?: string }> = (
  props,
) => (
  <div
    className={clsx(
      "relative aspect-square rounded-full border-4 border-zinc-950 shadow-xl",
      props.className,
    )}
  >
    <img
      src={props.cover}
      alt=""
      className="h-full w-full rounded-full object-cover"
    />
    <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_20deg,transparent,#ffffff40_8%,transparent_17%_50%,#ffffff40_58%,transparent_67%)]" />
    <div className="absolute inset-[36%] rounded-full border-4 border-zinc-950 bg-red-600 shadow-[inset_0_0_0_3px_#fca5a5]">
      <div className="absolute inset-[30%] rounded-full border border-red-300 bg-red-700" />
    </div>
  </div>
);
