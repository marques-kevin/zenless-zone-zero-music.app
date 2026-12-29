import React, { useRef, useState } from "react";
import { Link } from "@reach/router";
import {
  ChevronDownIcon,
  CoffeeIcon,
  Disc3Icon,
  DownloadIcon,
  Gamepad2Icon,
  LanguagesIcon,
  LayoutGridIcon,
  ListMusicIcon,
  LogOutIcon,
  MenuIcon,
  RadioIcon,
  ShieldIcon,
  TrophyIcon,
} from "lucide-react";
import { useIntl } from "react-intl";
import { Drawer } from "vaul";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { characters } from "@/database/characters";
import { getRhythmRaveUrl } from "@/lib/rhythm-rave/url";
import { getTwoLanesUrl } from "@/lib/two-lanes/url";
import { getPrivacyUrl } from "@/utils/get-privacy-url";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { useInstallApp } from "./use-install-app";
import { FormattedMessage } from "../formatted-message/formatted-message";
import { OtherToolsLinks } from "./other-tools-links";
import { SocialLinks } from "../social-links/social-links";
import { connector, ContainerProps } from "./container/navbar-menu.container";

type MessageId = React.ComponentProps<typeof FormattedMessage>["id"];

const row_class =
  "flex min-h-[3rem] w-full items-center gap-4 rounded px-3 text-start outline-none hover:bg-zinc-800 focus-visible:bg-zinc-800 active:bg-zinc-800";

const RedDot: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`h-2 w-2 shrink-0 rounded-full bg-red-500 ${className}`} />
);

const Label: React.FC<{ icon: React.ReactNode; id: MessageId }> = (props) => (
  <>
    <span className="flex w-6 shrink-0 justify-center">{props.icon}</span>
    <span className="flex-1">
      <FormattedMessage id={props.id} />
    </span>
  </>
);

const icon_class = "h-5 w-5";

// Space on the page plays the music.
const keepSpace = (event: React.KeyboardEvent) => {
  if (event.key === " ") event.stopPropagation();
};

/** The menu of the header: a drawer on phones, under its button elsewhere. */
export const Wrapper: React.FC<ContainerProps> = (props) => {
  const { locale } = useIntl();
  const button_ref = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState<"drawer" | "popover" | null>(null);
  const [are_tools_open, setAreToolsOpen] = useState(false);
  // Here rather than in the menu: the browser offers the installation once.
  const { can_install, install } = useInstallApp(props);

  const has_no_top_5 =
    !props.is_authenticated || props.ladder_selection.length === 0;
  const picture =
    characters.find(({ name }) => name === props.profile_picture)?.image ??
    "/other/placeholder.png";

  const dir = locale === "ar" ? "rtl" : "ltr";

  const open = () => {
    const is_phone = window.matchMedia("(max-width: 767px)").matches;
    setOpened(is_phone ? "drawer" : "popover");
  };
  const close = () => setOpened(null);
  const closeThen = (action: () => void) => () => {
    close();
    action();
  };

  const content = (
    <>
      <Link
        to={getRhythmRaveUrl(locale)}
        onClick={close}
        className={row_class}
      >
        <Label
          icon={<Disc3Icon className={icon_class} />}
          id="navbar/rhythm-rave"
        />
      </Link>
      <Link to={getTwoLanesUrl(locale)} onClick={close} className={row_class}>
        <Label
          icon={<Gamepad2Icon className={icon_class} />}
          id="navbar/two-lanes"
        />
      </Link>
      <Link
        to={
          locale === "en"
            ? "/ladders/characters/"
            : `/${locale}/ladders/characters/`
        }
        onClick={close}
        className={row_class}
      >
        <Label
          icon={<TrophyIcon className={icon_class} />}
          id="navbar/ranking"
        />
        {has_no_top_5 && <RedDot />}
      </Link>
      <button
        type="button"
        onClick={closeThen(props.onPlayRadio)}
        className={row_class}
      >
        <Label
          icon={<RadioIcon className={icon_class} />}
          id="navbar/radio"
        />
      </button>
      <button
        type="button"
        onClick={closeThen(props.onAskMusic)}
        className={row_class}
      >
        <Label
          icon={<ListMusicIcon className={icon_class} />}
          id="navbar/ask-music/tooltip"
        />
      </button>

      <hr className="mx-3 my-2 border-zinc-700" />

      {can_install && (
        <button
          type="button"
          onClick={closeThen(install)}
          className={row_class}
        >
          <Label
            icon={<DownloadIcon className={icon_class} />}
            id="navbar/install"
          />
        </button>
      )}
      <button
        type="button"
        aria-expanded={are_tools_open}
        onClick={() => setAreToolsOpen(!are_tools_open)}
        className={row_class}
      >
        <Label
          icon={<LayoutGridIcon className={icon_class} />}
          id="navbar/other-tools"
        />
        <ChevronDownIcon
          className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${are_tools_open ? "rotate-180" : ""}`}
        />
      </button>
      {are_tools_open && (
        <div className="grid ps-9">
          <OtherToolsLinks />
        </div>
      )}
      <button
        type="button"
        onClick={closeThen(props.onSupport)}
        className={row_class}
      >
        <Label
          icon={<CoffeeIcon className={icon_class} />}
          id="navbar/support"
        />
      </button>

      <hr className="mx-3 my-2 border-zinc-700" />

      {!props.is_authenticated && (
        <button
          type="button"
          onClick={closeThen(props.onLogin)}
          className={row_class}
        >
          <Label
            icon={
              <img
                src="/other/placeholder.png"
                alt=""
                className="h-6 w-6 rounded-full bg-zinc-700 object-cover"
              />
            }
            id="navbar/dropdown/login"
          />
        </button>
      )}
      {props.is_authenticated && (
        <button
          type="button"
          onClick={closeThen(props.onChangeProfilePicture)}
          className={row_class}
        >
          <Label
            icon={
              <img
                src={picture}
                alt=""
                className="h-6 w-6 rounded-full bg-zinc-700 object-cover"
              />
            }
            id="navbar/dropdown/change-profile-picture"
          />
        </button>
      )}
      <button
        type="button"
        onClick={closeThen(props.onChangeLanguage)}
        className={row_class}
      >
        <Label
          icon={<LanguagesIcon className={icon_class} />}
          id="navbar/dropdown-menu/change-language"
        />
      </button>
      <Link
        to={getPrivacyUrl(locale)}
        onClick={close}
        className={row_class}
      >
        <Label
          icon={<ShieldIcon className={icon_class} />}
          id="privacy/title"
        />
      </Link>
      {props.is_authenticated && (
        <button
          type="button"
          onClick={closeThen(props.onLogout)}
          className={row_class}
        >
          <Label
            icon={<LogOutIcon className={icon_class} />}
            id="navbar/dropdown/logout"
          />
        </button>
      )}

      <SocialLinks />
      <div className="mt-3 text-center text-xs text-zinc-400">
        Version: {props.git_version}
      </div>
    </>
  );

  return (
    <>
      <Popover
        open={opened === "popover"}
        onOpenChange={(is_open) => (is_open ? open() : close())}
      >
        <PopoverTrigger
          ref={button_ref}
          className="relative flex h-11 w-11 items-center justify-center rounded outline-none hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-white"
        >
          <MenuIcon className="h-6 w-6" />
          {has_no_top_5 && <RedDot className="absolute right-1.5 top-1.5" />}
          <span className="sr-only">
            <FormattedMessage id="navbar/menu" />
          </span>
        </PopoverTrigger>
        <PopoverContent
          dir={dir}
          align="end"
          collisionPadding={8}
          onKeyDown={keepSpace}
          className="max-h-[var(--radix-popover-content-available-height)] w-80 overflow-y-auto border-zinc-700 bg-zinc-900 p-2 text-zinc-50"
        >
          {content}
        </PopoverContent>
      </Popover>

      <Drawer.Root
        open={opened === "drawer"}
        onOpenChange={(is_open) => !is_open && close()}
      >
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-zinc-950/70" />
          <Drawer.Content
            dir={dir}
            onKeyDown={keepSpace}
            onCloseAutoFocus={() => button_ref.current?.focus()}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col rounded-t-xl bg-zinc-900 text-zinc-50 outline-none"
          >
            <VisuallyHidden>
              <Drawer.Title>
                <FormattedMessage id="navbar/menu" />
              </Drawer.Title>
              <Drawer.Description>
                <FormattedMessage id="navbar/menu" />
              </Drawer.Description>
            </VisuallyHidden>
            <div className="mx-auto my-3 h-1.5 w-12 shrink-0 rounded-full bg-zinc-700" />
            <div className="overflow-y-auto px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {content}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
};

export const NavbarMenu = connector(Wrapper);
