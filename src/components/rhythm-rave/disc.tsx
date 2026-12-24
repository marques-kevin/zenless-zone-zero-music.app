import React from "react";
import clsx from "clsx";
import { XIcon } from "lucide-react";

const VINYL =
  "conic-gradient(from 20deg, transparent, #ffffff2e 8%, transparent 17% 50%, #ffffff2e 58%, transparent 67%), repeating-radial-gradient(circle, #18181b 0 2px, #2e2e33 2px 3px)";

export const Disc: React.FC<{ is_open: boolean; color: string }> = (props) => (
  <div
    style={props.is_open ? { backgroundImage: VINYL } : undefined}
    className={clsx(
      "relative flex aspect-square w-full max-w-[112px] items-center justify-center rounded-full border-2 border-black bg-zinc-950 shadow-lg transition-transform duration-100 motion-reduce:transition-none",
      !props.is_open && "scale-[0.68]",
    )}
  >
    {props.is_open ? (
      <div
        style={{
          backgroundColor: props.color,
          backgroundImage:
            "radial-gradient(circle, #18181b 6%, transparent 8%), radial-gradient(circle at 35% 30%, #ffffff99, transparent 60%)",
          boxShadow: `0 0 10px ${props.color}`,
        }}
        className="h-1/3 w-1/3 rounded-full"
      />
    ) : (
      <XIcon className="h-3/5 w-3/5 text-zinc-500" />
    )}
  </div>
);

export const HitDisc: React.FC = () => (
  <div
    style={{ backgroundImage: VINYL }}
    className="relative flex aspect-square w-full max-w-[128px] items-center justify-center rounded-full border-4 border-rose-500 shadow-lg"
  >
    <div className="flex h-1/2 w-1/2 items-center justify-center rounded-full bg-rose-500 text-[7px] font-extrabold italic md:text-xs">
      Rhythm
    </div>
  </div>
);
