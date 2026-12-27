import React from "react";
import { connector, ContainerProps } from "./container/navbar.container";
import { NavbarSearchInput } from "../navbar-search-input/navbar-search-input";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { useLocation } from "@reach/router";
import { RefreshCcwIcon } from "lucide-react";
import { NewsButton } from "../news-button/news-button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link } from "@reach/router";
import { NavbarMenu } from "../navbar-menu/navbar-menu";
import { ModalBuyMeCoffee } from "../modal-buy-me-coffee/modal-buy-me-coffee";
import { OnlineVisitors } from "../online-visitors/online-visitors";
import { ModalNews } from "../modal-news/modal-news";

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const location = useLocation();
  return (
    <div className="flex items-center justify-between px-2 md:px-6 py-4 md:py-2">
      <Link to="/" className="flex shrink-0 items-center">
        <img
          src="/logo/logo.svg"
          alt="Home"
          className="h-8 w-8 min-[360px]:h-10 min-[360px]:w-10"
        />
      </Link>

      <div className="flex flex-1 items-center gap-2 max-w-xl mx-2 md:mx-4">
        {!location.pathname.includes("/ladders/characters") && (
          <div className="hidden flex-1 md:block">
            <NavbarSearchInput />
          </div>
        )}
        <OnlineVisitors />
      </div>

      <div className="flex items-center min-[360px]:gap-1">
        {props.deployed_git_version &&
          props.current_git_version &&
          props.deployed_git_version !== props.current_git_version && (
            <TooltipProvider>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <button
                    className="relative outline-none text-green-500 w-8 h-8 flex items-center justify-center rounded-full hover:bg-zinc-700"
                    onClick={() => props.onReload()}
                  >
                    <RefreshCcwIcon className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="bg-zinc-800 border-none mt-2 px-4 py-2 rounded">
                  <FormattedMessage id="navbar/update-available" />
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

        <NewsButton />

        <ModalNews news={props.news} />

        <ModalBuyMeCoffee />

        <NavbarMenu git_version={props.git_version} />
      </div>
    </div>
  );
};

export const Navbar = connector(Wrapper);
