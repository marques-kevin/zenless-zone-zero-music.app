const env = process.env.NODE_ENV;

/** Where `yarn serve:phone` puts the musics: a secure page can't leave HTTPS. */
export const DEV_MUSICS_PATH = "/dev-musics";

export const getCdnUrl = (music_url: string) => {
  if (env !== "production") {
    if (
      typeof window !== "undefined" &&
      window.location.protocol === "https:"
    ) {
      return `${DEV_MUSICS_PATH}${music_url}`;
    }
    // The address of the page: a phone on the same network plays the musics too.
    const host =
      typeof window === "undefined" ? "localhost" : window.location.hostname;
    return `http://${host}:28474${music_url}`;
  }

  return `https://pub-c6d74e47e1734ec0af83f0e20518da2c.r2.dev${music_url}`;
};
