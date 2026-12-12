import { Track } from "@/types/track.type";
import { Albums } from "../albums";
import { Artists } from "../artists";

export const KafkaTracks: Track[] = [
  {
    title: "Kafka Boss Theme - A Dramatic Irony",
    title_id: "kafka-boss-theme-a-dramatic-irony",
    source: "/musics/3.4--kafka-boss-theme-a-dramatic-irony.mp3",
    duration: 203,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Lost in a Theatrical Dream Event - Kafka VS Pyrois Cutscene Theme",
    title_id: "lost-in-a-theatrical-dream-event-kafka-vs-pyrois-cutscene-theme",
    source: "/musics/3.4--lost-in-a-theatrical-dream-event-kafka-vs-pyrois-cutscene-theme.mp3",
    duration: 41,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
  {
    title: "Lost in a Theatrical Dream Event - Kafka Filming Theme",
    title_id: "lost-in-a-theatrical-dream-event-kafka-filming-theme",
    source: "/musics/3.4--lost-in-a-theatrical-dream-event-kafka-filming-theme.mp3",
    duration: 198,
    created_at: new Date("2026-12-02"),
    ...Artists["3.4"],
  },
].map((track) => ({
  ...track,
  ...Albums["kafka"],
}));
