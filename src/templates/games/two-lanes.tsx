import * as React from "react";
import type { HeadFC } from "gatsby";
import { TwoLanes } from "@/components/two-lanes/two-lanes";
import { Seo } from "@/components/seo/seo";

type PageContext = {
  lang: string;
  messages: Record<string, string>;
  otherLangs: Array<{ lang: string; url: string; isDefault: boolean }>;
};

export default function TwoLanesTemplate() {
  return <TwoLanes />;
}

export const Head: HeadFC<null, PageContext> = ({ pageContext }) => (
  <Seo
    title={pageContext.messages["two-lanes/seo/title"]}
    description={pageContext.messages["two-lanes/seo/description"]}
    lang={pageContext.lang}
    langUrls={pageContext.otherLangs}
  />
);
