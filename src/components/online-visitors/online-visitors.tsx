import React, { useEffect } from "react";
import { FormattedNumber, useIntl } from "react-intl";
import { connector, ContainerProps } from "./container/online-visitors.container";

const REFRESH_MS = 60 * 1000;

export const OnlineDot: React.FC = () => (
  <span className="relative flex h-2 w-2 shrink-0">
    <span className="absolute h-full w-full animate-ping rounded-full bg-green-400 opacity-75 motion-reduce:animate-none" />
    <span className="h-2 w-2 rounded-full bg-green-500" />
  </span>
);

/**
 * Keeps the number of people online up to date, and shows it on large screens.
 * Render it once per page: the other places read the number from the store.
 */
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
      className="hidden items-center gap-2 rounded-full bg-zinc-800 px-3 py-1.5 text-sm tabular-nums text-zinc-200 md:flex"
    >
      <OnlineDot />
      <span aria-hidden>
        <FormattedNumber value={props.online_visitors} />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
};

export const OnlineVisitors = connector(Wrapper);
