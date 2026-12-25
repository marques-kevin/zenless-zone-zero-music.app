import React, { useEffect, useRef, useState } from "react";
import { Link } from "gatsby";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Vinyl } from "@/components/rhythm-rave/vinyl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { SONGS } from "@/lib/rhythm-rave/songs";
import { getRhythmRaveUrl } from "@/lib/rhythm-rave/url";
import {
  connector,
  ContainerProps,
} from "./container/rhythm-rave-announcement.container";

const button_class =
  "rounded-full px-6 py-3 text-center font-extrabold italic outline-none focus-visible:ring-4";

/**
 * Tells visitors about the game, once. Its state is not in the URL, unlike the
 * other modals: going back or reloading must not open it again.
 */
export const Wrapper: React.FC<ContainerProps> = (props) => {
  const { locale } = useIntl();
  const [is_open, setIsOpen] = useState(false);
  const play_ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // The link leads to something else, such as a shared track: next time.
    if (window.location.hash.length > 1) return;

    let is_mounted = true;
    props.onFetchIfSeen().then((is_seen) => {
      if (is_seen || !is_mounted) return;
      setIsOpen(true);
      props.onSeen();
    });
    return () => {
      is_mounted = false;
    };
  }, []);

  return (
    <Dialog open={is_open} onOpenChange={setIsOpen}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          // By default, the focus skips the links and goes to "Later".
          event.preventDefault();
          play_ref.current?.focus();
        }}
        onKeyDown={(event) => {
          // Keeps Space for the buttons: on the page, it plays the music.
          if (event.key === " ") event.stopPropagation();
        }}
        className="block max-h-[calc(100dvh-1rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border-2 border-zinc-950 bg-zinc-900 p-0 text-zinc-50"
      >
        <div className="flex justify-center overflow-hidden bg-gradient-to-br from-red-500 to-red-700 p-5 [@media(max-height:700px)]:p-3 [@media(max-height:500px)]:hidden">
          <Vinyl cover={SONGS[0].track.playlist_cover} className="w-44 [@media(max-height:700px)]:w-24" />
        </div>
        <div className="p-6">
          <DialogTitle
            dir="auto"
            className="pr-4 text-2xl font-extrabold italic leading-tight [text-wrap:balance]"
          >
            <FormattedMessage id="rhythm-rave/announcement/title" />
          </DialogTitle>
          <DialogDescription
            dir="auto"
            className="mt-3 text-base text-zinc-300 [&:lang(ko)]:break-keep"
          >
            <FormattedMessage id="rhythm-rave/announcement/description" />
          </DialogDescription>
          <div className="mt-6 flex flex-col gap-3 min-[480px]:flex-row">
            <Link
              innerRef={play_ref}
              to={getRhythmRaveUrl(locale)}
              className={`${button_class} flex-1 bg-orange-500 text-zinc-950 hover:bg-orange-400 focus-visible:ring-orange-300`}
            >
              <FormattedMessage id="rhythm-rave/announcement/play" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={`${button_class} bg-zinc-800 text-zinc-200 hover:bg-zinc-700 focus-visible:ring-white`}
            >
              <FormattedMessage id="rhythm-rave/announcement/later" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const RhythmRaveAnnouncement = connector(Wrapper);
