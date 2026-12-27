import React from "react";
import { Link } from "gatsby";
import { FormattedNumber, useIntl } from "react-intl";
import { getRhythmRaveUrl } from "@/lib/rhythm-rave/url";
import { SITE_STATS } from "@/lib/site-stats";
import { FormattedMessage } from "../formatted-message/formatted-message";
import { OnlineDot } from "../online-visitors/online-visitors";
import { connector, ContainerProps } from "./container/site-stats.container";

type LabelId = React.ComponentProps<typeof FormattedMessage>["id"];

const tile_class = "flex flex-1 basis-[calc(50%-0.25rem)] flex-col rounded bg-zinc-800/60 px-3 py-2 xl:basis-0";

const Content: React.FC<{
  label: LabelId;
  value: number | undefined;
  is_live?: boolean;
}> = ({ label, value, is_live }) => (
  <>
    <span className="flex items-center gap-2 text-xl font-semibold tabular-nums">
      {is_live && <OnlineDot />}
      {value === undefined ? "–" : <FormattedNumber value={value} />}
    </span>
    <span dir="auto" className="text-left text-xs text-zinc-400">
      <FormattedMessage id={label} />
    </span>
  </>
);

/** The numbers of the site, at the top of the home page. */
export const Wrapper: React.FC<ContainerProps> = ({ online_visitors }) => {
  const { locale } = useIntl();

  return (
    <div className="flex flex-wrap gap-2">
      {online_visitors !== null && (
        <div className={tile_class}>
          <Content label="stats/online" value={online_visitors} is_live />
        </div>
      )}
      <div className={tile_class}>
        <Content label="stats/visitors-month" value={SITE_STATS.visitors_month} />
      </div>
      <div className={tile_class}>
        <Content label="stats/plays-month" value={SITE_STATS.plays_month} />
      </div>
      <Link
        to={getRhythmRaveUrl(locale)}
        className={`${tile_class} outline-none hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-white`}
      >
        <Content
          label="stats/rhythm-rave-games"
          value={SITE_STATS.rhythm_rave_games}
        />
      </Link>
    </div>
  );
};

export const SiteStats = connector(Wrapper);
