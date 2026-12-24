import React from "react";
import { Link } from "@reach/router";
import { Disc3Icon } from "lucide-react";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";

export const RhythmRaveNavbarButton: React.FC = () => {
  const { locale } = useIntl();

  return (
    <Link
      to={
        locale === "en"
          ? "/games/rhythm-rave/"
          : `/${locale}/games/rhythm-rave/`
      }
      className="relative text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-1 min-[360px]:px-2 py-1.5 cursor-pointer outline-none"
    >
      <Disc3Icon className="w-5 h-5" />
      <span className="sr-only">
        <FormattedMessage id="navbar/rhythm-rave" />
      </span>
    </Link>
  );
};
