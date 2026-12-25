export const getPrivacyUrl = (lang: string) =>
  lang === "en" ? "/privacy/" : `/${lang}/privacy/`;
