import React from "react";
import { connector, ContainerProps } from "./container/navbar.container";
import { NavbarSearchInput } from "../navbar-search-input/navbar-search-input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuTrigger,
} from "@radix-ui/react-dropdown-menu";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { useLocation } from "@reach/router";
import { characters } from "@/database/characters";
import { RefreshCcwIcon } from "lucide-react";
import { NewsButton } from "../news-button/news-button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DownloadAppButton } from "../download-app-button/download-app-button";
import { NavbarOtherTools } from "../navbar-other-tools/navbar-other-tools";
import { BuyMeCoffeeButton } from "../buy-me-coffee-button/buy-me-coffee-button";
import { LadderNavbarButton } from "../ladder-navbar-button/ladder-navbar-button";
import { RhythmRaveNavbarButton } from "../rhythm-rave-navbar-button/rhythm-rave-navbar-button";
import { RadioButton } from "../radio-button/radio-button";
import { Link } from "@reach/router";
import { useIntl } from "react-intl";
import { MobileMenu } from "../mobile-menu/mobile-menu";
import { SocialLinks } from "../social-links/social-links";
import { getPrivacyUrl } from "@/utils/get-privacy-url";
import { OnlineVisitors } from "../online-visitors/online-visitors";
import { ModalNews } from "../modal-news/modal-news";
import { AskMusicNavbarButton } from "../ask-music-navbar-button/ask-music-navbar-button";

export const Wrapper: React.FC<ContainerProps> = (props) => {
  const location = useLocation();
  const { locale } = useIntl();

  const profile_picture = characters.find(
    (character) => character.name === props.profile_picture,
  )?.image;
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

      <div className="flex items-center min-[360px]:gap-1 md:gap-2">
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

        {/* On phones, all of these are in the menu. */}
        <div className="hidden items-center gap-2 md:flex">
          <DownloadAppButton />

          <LadderNavbarButton />

          <RhythmRaveNavbarButton />

          <RadioButton />

          <AskMusicNavbarButton />

          <BuyMeCoffeeButton />

          <NavbarOtherTools />
        </div>

        <NewsButton />

        <ModalNews news={props.news} />

        <div className="hidden md:flex">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <div className="flex ml-1 items-center gap-4 outline-none">
                <img
                  className="h-8 w-8 shrink-0 rounded-full bg-zinc-700 object-cover"
                  src={
                    profile_picture ? profile_picture : "/other/placeholder.png"
                  }
                />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent className="min-w-[200px] mt-1 bg-zinc-800 rounded p-2">
                {!props.is_authenticated && (
                  <DropdownMenuItem
                    onClick={() => {
                      props.onLogin();
                    }}
                    className="text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
                  >
                    <FormattedMessage id="navbar/dropdown/login" />
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  onClick={() => props.onChangeProfilePicture()}
                  className="text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
                >
                  <FormattedMessage id="navbar/dropdown/change-profile-picture" />
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => props.onOpenChangeLanguage()}
                  className="text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
                >
                  <FormattedMessage id="navbar/dropdown-menu/change-language" />
                </DropdownMenuItem>

                <DropdownMenuItem
                  asChild
                  className="text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
                >
                  <Link to={getPrivacyUrl(locale)}>
                    <FormattedMessage id="privacy/title" />
                  </Link>
                </DropdownMenuItem>

                {props.is_authenticated && (
                  <DropdownMenuItem
                    onClick={() => {
                      props.onLogout();
                    }}
                    className="text-sm text-zinc-200 hover:text-zinc-50 hover:bg-zinc-700 rounded px-2 py-1.5 cursor-pointer outline-none"
                  >
                    <FormattedMessage id="navbar/dropdown/logout" />
                  </DropdownMenuItem>
                )}

                <SocialLinks />

                <div className="text-xs mt-4 text-center text-zinc-400">
                  Version: {props.git_version}
                </div>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenu>
        </div>

        <MobileMenu git_version={props.git_version} />
      </div>
    </div>
  );
};

export const Navbar = connector(Wrapper);
