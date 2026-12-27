import React, { useCallback, useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import clsx from "clsx";
import { PencilIcon, XIcon } from "lucide-react";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import {
  Leaderboard as LeaderboardData,
  LeaderboardPlayer,
} from "@/lib/rhythm-rave/leaderboard";
import {
  parsePlayerName,
  PLAYER_NAME_MAX_LENGTH,
} from "@/lib/rhythm-rave/player-name";
import { Song } from "@/lib/rhythm-rave/songs";
import { RankBadge } from "./rank-badge";

export type LeaderboardProps = {
  user_id: string | null;
  /** Returns null when the leaderboard can't be read. */
  onFetch: (title_id: string) => Promise<LeaderboardData | null>;
  /** Returns false when the name could not be saved. */
  onSetName: (name: string) => Promise<boolean>;
  onSignIn: () => void;
};

const button_class =
  "flex min-h-[2.75rem] shrink-0 items-center justify-center gap-2 rounded-full border-2 px-5 py-1.5 text-sm font-extrabold italic outline-none focus-visible:ring-4 focus-visible:ring-white disabled:opacity-60";
const main_button_class =
  "border-orange-300 bg-orange-500 text-zinc-950 hover:bg-orange-400";
const second_button_class = "border-zinc-600 bg-zinc-900 hover:bg-zinc-700";

const POSITION_COLORS: Record<number, string> = {
  1: "text-amber-300",
  2: "text-zinc-200",
  3: "text-orange-400",
};

const PlayerRow: React.FC<{ player: LeaderboardPlayer; is_me?: boolean }> = ({
  player,
  is_me,
}) => (
  <div
    className={clsx(
      "flex min-h-[3rem] items-center gap-3 rounded-sm bg-zinc-900 px-3 py-1 font-extrabold md:px-4",
      is_me && "ring-2 ring-lime-400",
    )}
  >
    <span
      className={clsx(
        "min-w-[2rem] shrink-0 text-center text-lg italic tabular-nums",
        POSITION_COLORS[player.position] ?? "text-zinc-400",
      )}
    >
      {player.position}
    </span>
    <span className="min-w-0 flex-1 break-words leading-tight">
      <bdi>{player.name}</bdi>
      {is_me && (
        <span className="ms-2 text-xs text-lime-400">
          <FormattedMessage id="rhythm-rave/leaderboard/you" />
        </span>
      )}
    </span>
    <span dir="ltr" className="shrink-0 text-sm tabular-nums text-zinc-300">
      {player.perfect} / {player.total}
    </span>
    <RankBadge score={player} />
  </div>
);

const NameForm: React.FC<{
  name: string;
  onSetName: (name: string) => Promise<boolean>;
  onSaved: () => void;
  onCancel: () => void;
}> = (props) => {
  const [text, setText] = useState(props.name);
  const [is_saving, setIsSaving] = useState(false);
  const [has_failed, setHasFailed] = useState(false);
  const name = parsePlayerName(text);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name || is_saving) return;

    setIsSaving(true);
    setHasFailed(false);
    if (await props.onSetName(name)) return props.onSaved();
    setIsSaving(false);
    setHasFailed(true);
  };

  return (
    <form onSubmit={save} className="space-y-2">
      <label
        dir="auto"
        htmlFor="rhythm-rave-player-name"
        className="block text-sm font-extrabold"
      >
        <FormattedMessage id="rhythm-rave/leaderboard/name" />
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="rhythm-rave-player-name"
          dir="auto"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby="rhythm-rave-player-name-help"
          aria-invalid={!name}
          // At least 16px, or iOS zooms in on the field.
          className="min-h-[2.75rem] min-w-[12rem] flex-1 select-text rounded-md border-2 border-zinc-600 bg-zinc-950 px-3 text-base font-semibold outline-none focus-visible:border-lime-400"
        />
        <button
          type="submit"
          disabled={!name || is_saving}
          className={clsx(button_class, main_button_class)}
        >
          <FormattedMessage id="rhythm-rave/leaderboard/name-save" />
        </button>
        <button
          type="button"
          onClick={props.onCancel}
          className={clsx(button_class, second_button_class)}
        >
          <FormattedMessage id="rhythm-rave/leaderboard/name-cancel" />
        </button>
      </div>
      <p
        id="rhythm-rave-player-name-help"
        dir="auto"
        role={has_failed ? "alert" : undefined}
        className={clsx(
          "text-xs font-semibold",
          has_failed || !name ? "text-red-400" : "text-zinc-400",
        )}
      >
        <FormattedMessage
          id={
            has_failed
              ? "rhythm-rave/leaderboard/name-error"
              : "rhythm-rave/leaderboard/name-help"
          }
        />
      </p>
    </form>
  );
};

/** Where the player stands, or how to get in. */
const Footer: React.FC<
  LeaderboardProps & { me: LeaderboardPlayer | null; onChanged: () => void }
> = (props) => {
  const [is_editing, setIsEditing] = useState(false);

  if (!props.user_id) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p dir="auto" className="min-w-[14rem] flex-1 text-sm text-zinc-300">
          <FormattedMessage id="rhythm-rave/leaderboard/sign-in" />
        </p>
        <button
          type="button"
          onClick={props.onSignIn}
          className={clsx(button_class, main_button_class)}
        >
          <FormattedMessage id="navbar/dropdown/login" />
        </button>
      </div>
    );
  }

  if (!props.me) {
    return (
      <p dir="auto" className="text-sm text-zinc-300">
        <FormattedMessage id="rhythm-rave/leaderboard/play" />
      </p>
    );
  }

  if (is_editing) {
    return (
      <NameForm
        name={props.me.name}
        onSetName={props.onSetName}
        onSaved={() => {
          setIsEditing(false);
          props.onChanged();
        }}
        onCancel={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <PlayerRow player={props.me} is_me />
      </div>
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className={clsx(button_class, second_button_class, "self-end sm:self-auto")}
      >
        <PencilIcon className="h-4 w-4 shrink-0" />
        <FormattedMessage id="rhythm-rave/leaderboard/change-name" />
      </button>
    </div>
  );
};

const LeaderboardContent: React.FC<LeaderboardProps & { song: Song }> = (
  props,
) => {
  const { song, user_id, onFetch } = props;
  const { title_id } = song.track;
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const request_ref = useRef(0);

  /** Keeps the current list on screen until the new one is there. */
  const load = useCallback(async () => {
    request_ref.current += 1;
    const request = request_ref.current;
    const next = await onFetch(title_id);
    if (request !== request_ref.current) return;

    setData(next);
    setStatus(next ? "ready" : "error");
  }, [onFetch, title_id]);

  // Again after a sign-in, which can happen from here.
  useEffect(() => {
    load();
    return () => {
      request_ref.current += 1;
    };
  }, [load, user_id]);

  return (
    <DialogPrimitive.Content
      aria-describedby={undefined}
      // The game behind also listens to Space.
      onKeyDown={(event) => event.stopPropagation()}
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-zinc-800 text-zinc-50 outline-none"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 bg-black px-3 py-2 md:px-6 md:py-3 [@media(max-height:500px)]:py-1">
        <div className="min-w-0">
          <DialogPrimitive.Title className="text-xl font-extrabold italic leading-tight md:text-2xl">
            <FormattedMessage id="rhythm-rave/leaderboard/title" />
          </DialogPrimitive.Title>
          <p className="text-sm font-bold text-zinc-400">{song.title}</p>
        </div>
        <DialogPrimitive.Close className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-950 outline-none hover:bg-zinc-800 focus-visible:ring-4 focus-visible:ring-white">
          <XIcon className="h-5 w-5" />
          <span className="sr-only">
            <FormattedMessage id="rhythm-rave/calibration/close" />
          </span>
        </DialogPrimitive.Close>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl p-3 md:p-6">
          {status === "loading" && (
            <p
              dir="auto"
              role="status"
              className="py-8 text-center text-zinc-300"
            >
              <FormattedMessage id="rhythm-rave/leaderboard/loading" />
            </p>
          )}
          {status === "error" && (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <p dir="auto" role="alert" className="font-semibold text-red-400">
                <FormattedMessage id="rhythm-rave/leaderboard/error" />
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatus("loading");
                  load();
                }}
                className={clsx(button_class, second_button_class)}
              >
                <FormattedMessage id="rhythm-rave/leaderboard/retry" />
              </button>
            </div>
          )}
          {data && data.players.length === 0 && (
            <p dir="auto" className="py-8 text-center text-zinc-300">
              <FormattedMessage id="rhythm-rave/leaderboard/empty" />
            </p>
          )}
          {data && (
            <ol className="space-y-2">
              {data.players.map((player) => (
                <li key={player.user_id}>
                  <PlayerRow
                    player={player}
                    is_me={player.user_id === user_id}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {data && (
        <div className="shrink-0 bg-black px-3 py-3 md:py-4 [@media(max-height:500px)]:py-2">
          <div className="mx-auto max-w-2xl md:px-6">
            <Footer {...props} me={data.me} onChanged={load} />
          </div>
        </div>
      )}
    </DialogPrimitive.Content>
  );
};

/** Button that opens the leaderboard of a song over the screen it is on. */
export const Leaderboard: React.FC<
  LeaderboardProps & {
    song: Song;
    /** The button. */
    children: React.ReactElement;
  }
> = ({ children, ...props }) => (
  <DialogPrimitive.Root>
    <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger>
    <DialogPrimitive.Portal>
      <LeaderboardContent {...props} />
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
