import { writeFile } from "fs/promises";
import { fetchUmami, getUmamiToken } from "./lib/umami";

const OUTPUT_PATH = "src/database/site_stats.json";
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

type Metric = { x: string; y: number };
type EventValue = { value: string; total: number };

async function main() {
  const token = await getUmamiToken();
  const endAt = Date.now();
  const month = { startAt: endAt - MONTH_MS, endAt };

  const [stats, events, games] = await Promise.all([
    fetchUmami<{ visitors: number }>(token, "stats", month),
    fetchUmami<Metric[]>(token, "metrics", {
      ...month,
      type: "event",
      limit: 100,
    }),
    fetchUmami<EventValue[]>(token, "event-data/values", {
      startAt: 0,
      endAt,
      event: "rhythm-rave/start",
      propertyName: "track_id",
    }),
  ]);

  const plays_month = events.find(({ x }) => x === "tracks/playing")?.y;
  if (!plays_month) throw new Error("Umami has no songs played");

  const site_stats = {
    visitors_month: stats.visitors,
    plays_month,
    /** Games started, by title_id. */
    rhythm_rave_games: Object.fromEntries(
      games.map(({ value, total }) => [value, total])
    ),
  };

  await writeFile(OUTPUT_PATH, JSON.stringify(site_stats, null, 2) + "\n");
  console.log(`Site stats written to ${OUTPUT_PATH}`, site_stats);
}

main().catch((error) => {
  console.error("Error generating site stats:", error);
  process.exit(1);
});
