import "dotenv/config";
import { GatsbyNode } from "gatsby";
import * as path from "path";
import * as fs from "fs";
import { languagesAvailable } from "./src/constants/langs";
import { getTwoLanesUrl } from "./src/lib/two-lanes/url";
import { getPrivacyUrl } from "./src/utils/get-privacy-url";
import characters from "./cms/ladders/characters.json";
import * as git from "git-rev-sync";

const HomeTemplate = path.resolve(`src/templates/home.tsx`);
const CharactersLadderTemplate = path.resolve(
  `src/templates/ladders/characters.tsx`
);

const RhythmRaveTemplate = path.resolve(`src/templates/games/rhythm-rave.tsx`);

const TwoLanesTemplate = path.resolve(`src/templates/games/two-lanes.tsx`);

const PrivacyTemplate = path.resolve(`src/templates/privacy.tsx`);

const getMessages = (lang: string): Record<string, string> => {
  const filePath = path.join(__dirname, `src/i18n/messages/${lang}.json`);
  const messages = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (lang === "en") return messages;

  // English fills in for the keys that are not translated yet.
  return { ...getMessages("en"), ...messages };
};

type NewsNode = {
  frontmatter: {
    published_at: string;
    title: string;
    description: string;
    language: string;
    commit_id?: string;
  };
  rawMarkdownBody: string;
};

export const createPages: GatsbyNode["createPages"] = async ({
  actions,
  graphql,
}) => {
  const { createPage } = actions;

  const newsResult = await graphql<{
    allMarkdownRemark: { nodes: NewsNode[] };
  }>(`
    query NewsPagesQuery {
      allMarkdownRemark(sort: { frontmatter: { published_at: DESC } }) {
        nodes {
          frontmatter {
            published_at
            title
            description
            language
            commit_id
          }
          rawMarkdownBody
        }
      }
    }
  `);

  if (newsResult.errors) {
    throw newsResult.errors[0];
  }

  const all_news = newsResult.data?.allMarkdownRemark.nodes ?? [];
  const en_news = all_news.filter((news) => news.frontmatter.language === "en");

  const build_time = new Date().toISOString();

  languagesAvailable.forEach((lang) => {
    const common_context = {
      lang: lang.id,
      messages: getMessages(lang.id),
      git_version: git.short(),
      build_time: build_time,
      news: en_news,
      otherLangs: languagesAvailable.map((lang) => ({
        lang: lang.id,
        url: lang.id === "en" ? "/" : `/${lang.id}/`,
        isDefault: lang.id === "en",
      })),
    };

    createPage({
      path: lang.id === "en" ? "/" : `/${lang.id}/`,
      component: HomeTemplate,
      context: {
        ...common_context,
      },
    });

    createPage({
      path:
        lang.id === "en"
          ? "/ladders/characters/"
          : `/${lang.id}/ladders/characters/`,
      component: CharactersLadderTemplate,
      context: {
        ladders: {
          characters: characters,
        },
        ...common_context,
      },
    });

    createPage({
      path: getPrivacyUrl(lang.id),
      component: PrivacyTemplate,
      context: {
        lang: lang.id,
        messages: common_context.messages,
        otherLangs: languagesAvailable.map((lang) => ({
          lang: lang.id,
          url: getPrivacyUrl(lang.id),
          isDefault: lang.id === "en",
        })),
      },
    });

    createPage({
      path: getTwoLanesUrl(lang.id),
      component: TwoLanesTemplate,
      context: {
        ...common_context,
        otherLangs: languagesAvailable.map((lang) => ({
          lang: lang.id,
          url: getTwoLanesUrl(lang.id),
          isDefault: lang.id === "en",
        })),
      },
    });

    createPage({
      path:
        lang.id === "en"
          ? "/games/rhythm-rave/"
          : `/${lang.id}/games/rhythm-rave/`,
      component: RhythmRaveTemplate,
      context: {
        ...common_context,
        otherLangs: languagesAvailable.map((lang) => ({
          lang: lang.id,
          url:
            lang.id === "en"
              ? "/games/rhythm-rave/"
              : `/${lang.id}/games/rhythm-rave/`,
          isDefault: lang.id === "en",
        })),
      },
    });
  });
};

export const onCreateWebpackConfig: GatsbyNode["onCreateWebpackConfig"] = ({
  actions,
}) => {
  actions.setWebpackConfig({
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  });
};

export const onPreBootstrap: GatsbyNode["onPreBootstrap"] = async () => {
  fs.writeFileSync(
    "./static/version.json",
    JSON.stringify(
      {
        version: git.short(),
        build_time: new Date().toISOString(),
      },
      null,
      2
    )
  );
};
