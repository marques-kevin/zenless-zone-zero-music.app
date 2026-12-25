import * as React from "react";
import { Link, type HeadFC } from "gatsby";
import { useIntl } from "react-intl";
import { FormattedMessage } from "@/components/formatted-message/formatted-message";
import { Seo } from "@/components/seo/seo";
import { DISCORD_URL } from "@/constants/discord-url";

type PageContext = {
  lang: string;
  messages: Record<string, string>;
  otherLangs: Array<{ lang: string; url: string; isDefault: boolean }>;
};

const SECTIONS = [
  "statistics",
  "account",
  "device",
  "services",
  "contact",
] as const;

export default function PrivacyTemplate() {
  const { locale } = useIntl();

  return (
    <main
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="mx-auto min-h-[100dvh] max-w-2xl space-y-6 px-4 py-6 text-zinc-50 md:py-10"
    >
      <Link to={locale === "en" ? "/" : `/${locale}/`} className="inline-block">
        <img src="/logo/logo.svg" alt="ZZZ Music" className="h-10 w-10" />
      </Link>
      <h1 className="break-words text-2xl font-semibold md:text-3xl">
        <FormattedMessage id="privacy/title" />
      </h1>
      {SECTIONS.map((section) => (
        <section key={section} className="space-y-2">
          <h2 className="text-lg font-semibold">
            <FormattedMessage id={`privacy/${section}/title`} />
          </h2>
          <p className="leading-relaxed text-zinc-300">
            <FormattedMessage id={`privacy/${section}/text`} />
          </p>
        </section>
      ))}
      <a
        href={DISCORD_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-block rounded-full bg-zinc-800 px-5 py-2 font-semibold hover:bg-zinc-700"
      >
        Discord
      </a>
    </main>
  );
}

export const Head: HeadFC<null, PageContext> = ({ pageContext }) => (
  <Seo
    title={`${pageContext.messages["privacy/title"]} – ZZZ Music`}
    description={pageContext.messages["privacy/seo/description"]}
    lang={pageContext.lang}
    langUrls={pageContext.otherLangs}
  />
);
