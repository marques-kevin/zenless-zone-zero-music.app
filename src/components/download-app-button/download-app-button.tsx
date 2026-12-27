import React from "react";
import {
  connector,
  ContainerProps,
} from "./container/download-app-button.container";
import { useInstallApp } from "./use-install-app";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";

const Wrapper: React.FC<ContainerProps> = (props) => {
  const { can_install, install } = useInstallApp(props);

  if (!can_install) return null;

  return (
    <button
      onClick={install}
      className="relative text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
    >
      <FormattedMessage id="download-app-ios-button/title" />
    </button>
  );
};

export const DownloadAppButton = connector(Wrapper);
