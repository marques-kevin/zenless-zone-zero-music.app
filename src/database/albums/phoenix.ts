import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const PhoenixTracks: Track[] = [
  {
    title: "Phoenix Intro Theme (Unexpected Visitor)",
    title_id: "phoenix-intro-theme-unexpected-visitor",
    source: "/musics/3.2--phoenix-intro-theme-unexpected-visitor.mp3",
    duration: 58,
    created_at: new Date("2026-09-09"),
    ...Artists["3.2"],
  },
  {
    title: "1% Battery Girl - Phoenix EP | English Lyrics",
    title_id: "1-battery-girl-phoenix-ep-english-lyrics",
    source: "/musics/3.3--1-battery-girl-phoenix-ep-english-lyrics.mp3",
    duration: 210,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
  {
    title: "1% Battery Girl - Phoenix EP (Instrumental Ver.) | English Lyrics",
    title_id: "1-battery-girl-phoenix-ep-instrumental-ver-english-lyrics",
    source: "/musics/3.3--1-battery-girl-phoenix-ep-instrumental-ver-english-lyrics.mp3",
    duration: 210,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
  {
    title: "Phoenix - Grim Reaper Born of Hellfire Theme",
    title_id: "phoenix-grim-reaper-born-of-hellfire-theme",
    source: "/musics/3.3--phoenix-grim-reaper-born-of-hellfire-theme.mp3",
    duration: 41,
    created_at: new Date("2026-10-21"),
    ...Artists["3.3"],
  },
].map((track) => ({
  ...track,
  ...Albums["phoenix"],
}));
