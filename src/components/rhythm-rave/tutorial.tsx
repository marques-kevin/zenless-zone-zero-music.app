import React from "react";
import clsx from "clsx";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { LESSONS, Tutorial, isDone } from "@/lib/rhythm-rave/tutorial";

const TEXT_SHADOW = "[text-shadow:0_0_5px_#000,0_0_3px_#000,0_3px_0_#000]";

/** Countdown to the hit, over the disc to hit. */
export const TutorialSignal: React.FC<{ count: number | null }> = ({
  count,
}) => {
  if (count === null) return null;

  return (
    <React.Fragment key={count}>
      {count === 0 && (
        <div className="absolute aspect-square w-full max-w-[128px] rounded-full bg-amber-200/60 shadow-[0_0_0_4px_#fff,0_0_22px_8px_#fff1b8]" />
      )}
      <div
        dir="auto"
        className={clsx(
          "absolute bottom-[calc(50%+2.25rem)] right-0 whitespace-nowrap text-2xl font-extrabold italic text-amber-300 duration-150 animate-in zoom-in-50 motion-reduce:animate-none md:bottom-[calc(50%+4.25rem)] md:text-5xl [@media(max-height:500px)]:bottom-[calc(50%+3.5rem)] [@media(max-height:500px)]:text-3xl",
          count > 0 && "left-0 text-center",
          TEXT_SHADOW,
        )}
      >
        {count > 0 ? (
          count
        ) : (
          <FormattedMessage id="rhythm-rave/tutorial/hit" />
        )}
      </div>
    </React.Fragment>
  );
};

/** What to do in the current lesson, and what went wrong in the last try. */
export const TutorialGuide: React.FC<{
  tutorial: Tutorial;
  onSkip: () => void;
}> = ({ tutorial, onSkip }) => {
  const { lesson, mistake } = tutorial;
  const text = isDone(tutorial) ? "done" : (mistake ?? LESSONS[lesson].id);

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-16 text-center md:px-40 md:pt-6 [@media(max-height:500px)]:px-24 [@media(max-height:500px)]:pt-3">
        <div className="text-xs font-bold text-zinc-300 md:text-sm">
          <FormattedMessage id="rhythm-rave/tutorial/title" />{" "}
          <bdi className="tabular-nums">
            {Math.min(lesson + 1, LESSONS.length)} / {LESSONS.length}
          </bdi>
        </div>
        <div role="status" className="max-w-2xl [text-wrap:balance]">
          <p
            dir="auto"
            className={clsx(
              "text-lg font-extrabold italic leading-tight min-[360px]:text-xl md:text-3xl [@media(max-height:500px)]:text-lg",
              mistake ? "text-amber-300" : "text-white",
              TEXT_SHADOW,
            )}
          >
            <FormattedMessage id={`rhythm-rave/tutorial/${text}`} />
          </p>
          {(text === "watch" || text === "missed") && (
            <p
              dir="auto"
              className="mt-1 text-xs font-semibold text-zinc-200 min-[360px]:text-sm md:text-base"
            >
              <FormattedMessage id="rhythm-rave/controls" />
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onSkip}
        className="absolute bottom-6 left-4 z-20 rounded-full border-2 border-zinc-600 bg-zinc-900 px-6 py-2 font-extrabold italic outline-none hover:bg-zinc-700 focus-visible:ring-4 focus-visible:ring-white md:bottom-8 md:left-10 [@media(max-height:500px)]:bottom-4 [@media(max-height:500px)]:left-6"
      >
        <FormattedMessage id="rhythm-rave/tutorial/skip" />
      </button>
    </>
  );
};
