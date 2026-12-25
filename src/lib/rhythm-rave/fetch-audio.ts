/**
 * Downloads a track. The browser may hold a copy saved by the <audio> element
 * of the site before the CDN allowed other uses (CORS). It refuses that copy
 * here, and only a new download replaces it.
 */
export const fetchAudio = async (url: string): Promise<ArrayBuffer> => {
  const response = await fetch(url).catch(() =>
    fetch(url, { cache: "reload" }),
  );
  if (!response.ok) throw new Error(`${response.status} on ${url}`);
  return response.arrayBuffer();
};
