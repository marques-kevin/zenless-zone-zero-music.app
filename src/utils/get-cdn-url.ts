const env = process.env.NODE_ENV;

export const getCdnUrl = (music_url: string) => {
  if (env !== "production") {
    // The address of the page: a phone on the same network plays the musics too.
    const host =
      typeof window === "undefined" ? "localhost" : window.location.hostname;
    return `http://${host}:28474${music_url}`;
  }

  return `https://pub-c6d74e47e1734ec0af83f0e20518da2c.r2.dev${music_url}`;
};
