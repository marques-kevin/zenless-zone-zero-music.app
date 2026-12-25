import React from "react";
import clsx from "clsx";
import { XIcon } from "lucide-react";

const VINYL =
  "conic-gradient(from 20deg, transparent, #ffffff4d 7%, transparent 16% 50%, #ffffff33 57%, transparent 66%), repeating-radial-gradient(circle, #0c0c0f 0 2px, #26262c 2px 3px)";

// A light rim, then a dark halo: the disc stands out on any part of the scene.
const RIM = "0 0 0 2px #d4d4d8, 0 0 0 4px #09090b, 0 6px 14px 4px #00000099";

/** Smaller on phones, to leave some space between the discs. */
export const DISC_SIZE =
  "aspect-square w-[86%] max-w-[112px] md:w-[92%] [@media(max-height:500px)]:w-[84%]";

export const Disc: React.FC<{ is_open: boolean; color: string }> = (props) => (
  <div
    style={
      props.is_open ? { backgroundImage: VINYL, boxShadow: RIM } : undefined
    }
    className={clsx(
      DISC_SIZE,
      "relative flex items-center justify-center rounded-full bg-zinc-950 transition-transform duration-100 motion-reduce:transition-none",
      !props.is_open && "scale-[0.62] border-2 border-zinc-600",
    )}
  >
    {props.is_open ? (
      <div
        style={{
          backgroundColor: props.color,
          backgroundImage:
            "radial-gradient(circle, #09090b 7%, transparent 9%), radial-gradient(circle at 35% 28%, #ffffffb3, transparent 55%)",
          boxShadow: `0 0 0 2px #09090b, 0 0 12px 3px ${props.color}`,
        }}
        className="h-[42%] w-[42%] rounded-full"
      />
    ) : (
      <XIcon className="h-3/5 w-3/5 text-zinc-400" strokeWidth={2.5} />
    )}
  </div>
);

export const HitDisc: React.FC = () => (
  <div
    style={{
      backgroundImage: VINYL,
      boxShadow:
        "0 0 0 2px #09090b, 0 0 18px 5px #f43f5eb3, 0 6px 14px 6px #00000099",
    }}
    className="relative flex aspect-square w-full max-w-[128px] items-center justify-center rounded-full border-[3px] border-rose-400 md:border-[5px]"
  >
    <div className="flex h-[62%] w-[62%] items-center justify-center rounded-full bg-gradient-to-b from-rose-500 to-rose-700 text-[9px] font-extrabold italic text-white md:text-base">
      Rhythm
    </div>
  </div>
);
