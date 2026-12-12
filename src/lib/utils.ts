import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatTime = (time: number) => {
  if (!time) return "00:00";

  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

const getHashFragmentKey = (fragment: string) =>
  (fragment.startsWith("#") ? fragment.slice(1) : fragment).split("=")[0];

/**
 * Checks whether a hash contains a fragment with exactly this key
 * (`#search` or `#search=...`), without matching values like `#player=research`
 * @example
 * hasHashKey({ hash: "#player=research", key: "search" }) // false
 */
export const hasHashKey = (params: { hash?: string; key: string }) => {
  const { hash, key } = params;
  if (!hash) return false;

  return hash
    .replace(/^#/, "")
    .split("&")
    .some((fragment) => getHashFragmentKey(fragment) === key);
};

/**
 * Returns the value of a hash fragment by its exact key
 * @example
 * getHashValue({ hash: "#one&player=abc", key: "player" }) // "abc"
 */
export const getHashValue = (params: { hash?: string; key: string }) => {
  const { hash, key } = params;
  if (!hash) return null;

  const fragment = hash
    .replace(/^#/, "")
    .split("&")
    .find((fragment) => getHashFragmentKey(fragment) === key);

  return fragment?.split("=")[1] || null;
};

/**
 * Adds a hash fragment to the current URL hash, preserving any existing hash fragments
 * @example
 * // if window.location.hash = "#hi"
 * addHash("hello") // "#hi&hello"
 * @param params.path The hash fragment to add
 * @param params.existingHash The existing hash to append to
 * @returns The combined hash string
 */
export const addHash = (params: {
  path: string;
  currentHash?: string;
  value?: any;
}) => {
  const { path, currentHash, value } = params;
  const newPath = path.startsWith("#")
    ? path.slice(1)
    : path + (value ? `=${value}` : "");

  if (!currentHash) {
    return path.startsWith("#")
      ? path
      : `#${newPath}`;
  }

  const fragments = currentHash.slice(1).split("&").filter(Boolean);

  if (fragments.includes(newPath)) {
    return currentHash;
  }

  const current_hash = removeHash({ path: path, currentHash });

  if (!current_hash) {
    return `#${newPath}`;
  }

  return `${current_hash}&${newPath}`;
};

/**
 * Removes a hash fragment from the current URL hash
 * @example
 * // if window.location.hash = "#hi&hello"
 * removeHash("hi") // "#hello"
 * @param path The hash fragment to remove
 * @returns The remaining hash string
 */
export const removeHash = (params: { path: string; currentHash?: string }) => {
  const { path, currentHash } = params;

  if (!currentHash) return "";

  const fragments = currentHash.slice(1).split("&");
  const keyToRemove = getHashFragmentKey(path);
  const remainingFragments = fragments.filter(
    (f) => getHashFragmentKey(f) !== keyToRemove
  );

  if (remainingFragments.length === 0) return "#";

  return "#" + remainingFragments.join("&");
};

/**
 * Formats a date as a relative time string (e.g., "5 minutes ago", "2 hours ago", "3 days ago")
 * Falls back to absolute date if the date is more than 7 days ago
 */
export const formatRelativeTime = (date: Date | null, locale: string = "en"): string => {
  if (!date) return "";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  // Use Intl.RelativeTimeFormat if available
  if (typeof Intl !== "undefined" && Intl.RelativeTimeFormat) {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

    if (diffDays > 7) {
      // For dates older than 7 days, show absolute date
      return new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(date);
    } else if (diffDays > 0) {
      return rtf.format(-diffDays, "day");
    } else if (diffHours > 0) {
      return rtf.format(-diffHours, "hour");
    } else if (diffMinutes > 0) {
      return rtf.format(-diffMinutes, "minute");
    } else {
      return rtf.format(-diffSeconds, "second");
    }
  }

  // Fallback for browsers without Intl.RelativeTimeFormat
  if (diffDays > 7) {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } else if (diffDays > 0) {
    return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  } else if (diffHours > 0) {
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  } else if (diffMinutes > 0) {
    return `${diffMinutes} ${diffMinutes === 1 ? "minute" : "minutes"} ago`;
  } else {
    return "just now";
  }
};
