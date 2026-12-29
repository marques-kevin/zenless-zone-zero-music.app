import { Level } from "../types";
import { apt_level } from "./apt";
import { burning_desires_level } from "./burning-desires";
import { i_ask_level } from "./i-ask";
import { no_batidao_level } from "./no-batidao";
import { pinking_level } from "./pinking";
import { yidhari_level } from "./yidhari";

/** Playable online: their music is on the CDN of the site. To add one, write
 * its level in this folder and list it here. */
const PUBLIC_LEVELS: Level[] = [
  burning_desires_level,
  yidhari_level,
  i_ask_level,
  pinking_level,
];

/**
 * Only with `yarn start`: the rights to publish these musics are not confirmed.
 * Their MP3 go in `local-musics/`, which is neither in git nor on the CDN.
 */
const LOCAL_LEVELS: Level[] =
  process.env.NODE_ENV === "production" ? [] : [no_batidao_level, apt_level];

export const levels: Level[] = [...PUBLIC_LEVELS, ...LOCAL_LEVELS];

export const getLevel = (id: string | null) =>
  levels.find((level) => level.id === id) ?? levels[0];
