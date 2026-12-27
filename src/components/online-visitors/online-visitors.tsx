import React, { useEffect } from "react";
import { FormattedNumber, useIntl } from "react-intl";
import { connector, ContainerProps } from "./container/online-visitors.container";

const REFRESH_MS = 60 * 1000;

const OnlineDot: React.FC = () => (
  <span className="relative flex h-2 w-2 shrink-0">
    <span className="absolute h-full w-full animate-ping rounded-full bg-green-400 opacity-75 motion-reduce:animate-none" />
    <span className="h-2 w-2 rounded-full bg-green-500" />
  </span>
);

/** Shows how many people are on the site, and keeps it up to date. */
export const Wrapper: React.FC<ContainerProps> = (props) => {
  const intl = useIntl();

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) props.onFetch();
    };
    refresh();

    const interval = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  if (typeof props.online_visitors !== "number") return null;

  const label = intl.formatMessage(
    { id: "stats/online-count" },
    { count: props.online_visitors }
  );

  return (
    <div
      title={label}
      className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-zinc-800 px-3 py-1.5 text-sm tabular-nums text-zinc-200"
    >
      <OnlineDot />
      {/* The search bar leaves little room on medium screens. */}
      <span aria-hidden className="hidden md:inline xl:hidden">
        <FormattedNumber value={props.online_visitors} />
      </span>
      <span dir="auto" className="md:sr-only xl:not-sr-only">
        {label}
      </span>
    </div>
  );
};

export const OnlineVisitors = connector(Wrapper);
