import * as React from "react";
import type { HeadFC } from "gatsby";
import { RhythmRave } from "@/components/rhythm-rave/rhythm-rave";
import { Seo } from "@/components/seo/seo";

type PageContext = {
  lang: string;
  messages: Record<string, string>;
  otherLangs: Array<{ lang: string; url: string; isDefault: boolean }>;
};

export default function RhythmRaveTemplate() {
  return <RhythmRave />;
}

export const Head: HeadFC<null, PageContext> = ({ pageContext }) => (
  <>
    <Seo
      title={pageContext.messages["rhythm-rave/seo/title"]}
      description={pageContext.messages["rhythm-rave/seo/description"]}
      lang={pageContext.lang}
      langUrls={pageContext.otherLangs}
    />
    {/* Hidden until the game is complete: no link, no index, no sitemap. */}
    <meta name="robots" content="noindex" />
  </>
);
