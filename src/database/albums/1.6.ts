import { Track } from "@/types/track.type";
import { SanbyTracks } from "./sanby";
import { TriggerTracks } from "./trigger";
import { Albums } from "../albums";
import { Artists } from "../artists";
import { HugoTracks } from "./hugo";

export const Album16Tracks: Track[] = [
  ...SanbyTracks,
  ...TriggerTracks,
  ...HugoTracks.filter((track) => track.artist_id === "1.6"),
  {
    title: "March On, Tiny Titan! Event Theme 1 - Order",
    title_id: "march-on-tiny-titan-event-theme-1-order",
    source: "/musics/1.6--march-on-tiny-titan-event-theme-1-order.mp3",
    duration: 226,
    created_at: new Date("2026-12-12"),
    ...Artists["1.6"],
  },
  {
    title: "March On, Tiny Titan! Event Theme 2 - New Order",
    title_id: "march-on-tiny-titan-event-theme-2-new-order",
    source: "/musics/1.6--march-on-tiny-titan-event-theme-2-new-order.mp3",
    duration: 365,
    created_at: new Date("2026-12-12"),
    ...Artists["1.6"],
  },
  {
    title: "Starlight Knight EP - Shining Promise in the Sky of Dawn",
    title_id: "starlight-knight-ep-shining-promise-in-the-sky-of-dawn",
    source: "/musics/1.6--starlight-knight-ep-shining-promise-in-the-sky-of-dawn.mp3",
    duration: 246,
    created_at: new Date("2026-12-12"),
    ...Artists["1.6"],
  },
].map((track) => ({
  ...track,
  ...Albums["1.6"],
}));
