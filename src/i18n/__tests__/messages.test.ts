import { readFileSync } from "fs";
import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";
import { languagesAvailable } from "../../constants/langs";

const load = (lang: string): Record<string, string> =>
  JSON.parse(readFileSync(`src/i18n/messages/${lang}.json`, "utf-8"));

const en = load("en");

const getArguments = (message: string) => {
  const names = [...message.matchAll(/[{<](\w+)[,}>]/g)].map(
    ([, name]) => name,
  );
  return [...new Set(names)].sort();
};

describe.each(languagesAvailable.filter(({ id }) => id !== "en"))(
  "messages in $label",
  ({ id: lang }) => {
    const messages = load(lang);

    it("translate every English text", () => {
      const missing = Object.keys(en).filter((key) => !messages[key]);
      expect(missing).toEqual([]);
    });

    it("keep the arguments of the English texts", () => {
      Object.keys(en).forEach((key) => {
        expect([key, getArguments(messages[key])]).toEqual([
          key,
          getArguments(en[key]),
        ]);
      });
    });

    it("can be displayed with any count", () => {
      const intl = createIntl({
        locale: lang,
        messages,
        onError: (error) => {
          throw error;
        },
      });
      Object.keys(messages).forEach((id) => {
        const names = getArguments(messages[id]);
        const values = Object.fromEntries(names.map((name) => [name, "value"]));
        const b = (chunks: string[]) => chunks.join("");

        [1, 2, 3, 5, 11, 21, 100].forEach((count) => {
          const text = intl.formatMessage({ id }, { ...values, b, count });
          expect([id, text]).toEqual([id, expect.not.stringMatching(/[{}<>]/)]);
        });
      });
    });
  },
);
