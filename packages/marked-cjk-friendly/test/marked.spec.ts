import { readFile } from "node:fs/promises";
import { Marked } from "marked";
import markedCjkFriendly from "marked-cjk-friendly";
import { Marked as Marked15 } from "marked15";
import { Marked as Marked16 } from "marked16";
import { Marked as Marked17 } from "marked17";
import { Marked as Marked17_0_1 } from "marked17-0-1";
import { Marked as Marked17_0_2 } from "marked17-0-2";
import { Marked as Marked17_0_4 } from "marked17-0-4";
import { Marked as Marked18_1 } from "marked18-1";
import { Marked as Marked18_1_1 } from "marked18-1-1";
import { Marked as Marked18_1_2 } from "marked18-1-2";
import { Marked as Marked18_2_0 } from "marked18-2-0";
import type { ExpectStatic } from "vitest";
import commonMarkTestCases from "../../../testcases/commonmark.json" with {
  type: "json",
};
import {
  classifyCharacter,
  classifyPrecedingCharacter,
  isCjk,
  isSpaceOrPunctuation,
  isUnicodeWhitespace,
} from "../../micromark-extension-cjk-friendly-util/src/index.js";

const variationSelector = /[\uFE00-\uFE0E]/u;
// The private-use prefix distinguishes these markers from literal U+F8FF or
// U+FFFD. Marked treats U+F8FF as non-punctuation and U+FFFD as a symbol.
const delimiterMarkers = {
  nonPunctuation: "\uE000\uF8FF",
  punctuation: "\uE000\uFFFD",
};

function isPunctuation(category: ReturnType<typeof classifyCharacter>) {
  return isSpaceOrPunctuation(category) && !isUnicodeWhitespace(category);
}

function adjustDelimiterFlanks(markdown: string, gfm: boolean): string {
  const delimiterRuns = gfm ? /\*+|_+|~+/g : /\*+|_+/g;
  return markdown.replace(delimiterRuns, (run, offset: number) => {
    const hasSelector = variationSelector.test(markdown[offset - 1] ?? "");
    const beforeEnd = hasSelector ? offset - 1 : offset;
    // Read at most two UTF-16 code units to cover supplementary characters.
    const before = markdown
      .slice(Math.max(0, beforeEnd - 2), beforeEnd)
      .match(/.$/su)?.[0];
    const beforeCode = before?.codePointAt(0) ?? null;
    const selectorCode = markdown.charCodeAt(offset - 1);
    const beforeCategory = hasSelector
      ? classifyPrecedingCharacter(
          classifyCharacter(selectorCode),
          () => beforeCode,
          selectorCode,
        )
      : classifyCharacter(beforeCode);
    const beforeIsPunctuation = isPunctuation(beforeCategory);

    if (run[0] === "_") {
      return hasSelector && beforeIsPunctuation
        ? delimiterMarkers.punctuation + run
        : run;
    }

    const after = markdown.codePointAt(offset + run.length);
    const afterCategory = classifyCharacter(after ?? null);
    const afterIsPunctuation = isPunctuation(afterCategory);
    if (isCjk(beforeCategory) || isCjk(afterCategory)) {
      return (
        (beforeIsPunctuation ? delimiterMarkers.nonPunctuation : "") +
        run +
        (afterIsPunctuation ? delimiterMarkers.nonPunctuation : "")
      );
    }
    return run[0] === "*" &&
      hasSelector &&
      beforeIsPunctuation &&
      after !== undefined &&
      !afterIsPunctuation
      ? delimiterMarkers.punctuation + run
      : run;
  });
}

function removeDelimiterMarkers(html: string): string {
  return Object.values(delimiterMarkers).reduce(
    (output, marker) => output.replaceAll(marker, ""),
    html,
  );
}

const { nonPunctuation, punctuation } = delimiterMarkers;
const delimiterFlankingCases: {
  markdown: string;
  referenceMarkdown: string;
  gfm?: true;
}[] = [
  {
    markdown: "𠮷**(字)**",
    referenceMarkdown: `𠮷**${nonPunctuation}(字)**`,
  },
  {
    markdown: "**注意:**内容",
    referenceMarkdown: `**注意:${nonPunctuation}**内容`,
  },
  {
    markdown: "「**(a�\uF8FF)**」",
    referenceMarkdown: `「${nonPunctuation}**${nonPunctuation}(a�\uF8FF)${nonPunctuation}**${nonPunctuation}」`,
  },
  {
    markdown: "漢***「字」***漢",
    referenceMarkdown: `漢***${nonPunctuation}「字」${nonPunctuation}***漢`,
  },
  {
    markdown: "漢*𐬻字*",
    referenceMarkdown: `漢*${nonPunctuation}𐬻字*`,
  },
  {
    markdown: "「\uFE00**(字)**",
    referenceMarkdown: `「\uFE00${nonPunctuation}**${nonPunctuation}(字)**`,
  },
  {
    markdown: "漢**(",
    referenceMarkdown: `漢**${nonPunctuation}(`,
  },
  {
    markdown: "“\uFE01Git”\uFE01__Hub__",
    referenceMarkdown: `“\uFE01Git”\uFE01${punctuation}__Hub__`,
  },
  {
    markdown: "漢。\uFE0E_(注記)_",
    referenceMarkdown: `漢。\uFE0E${punctuation}_(注記)_`,
  },
  {
    markdown: "漢。\uFE0F_注記_",
    referenceMarkdown: "漢。\uFE0F_注記_",
  },
  {
    markdown: "**“\uFE01Git”\uFE01**Hub",
    referenceMarkdown: `**“\uFE01Git”\uFE01${nonPunctuation}**Hub`,
  },
  {
    markdown: "a!\uFE00*(x)*",
    referenceMarkdown: "a!\uFE00*(x)*",
  },
  {
    markdown: "a**(a)**a",
    referenceMarkdown: "a**(a)**a",
  },
  {
    markdown: "漢~(削除)~字",
    referenceMarkdown: "漢~(削除)~字",
  },
  {
    markdown: "漢~(削除)~字",
    referenceMarkdown: `漢~${nonPunctuation}(削除)${nonPunctuation}~字`,
    gfm: true,
  },
  {
    markdown: "「~~(a)~~」",
    referenceMarkdown: `「${nonPunctuation}~~${nonPunctuation}(a)${nonPunctuation}~~${nonPunctuation}」`,
    gfm: true,
  },
  {
    markdown: "漢~~「**強調**」~~字",
    referenceMarkdown: `漢~~${nonPunctuation}「${nonPunctuation}**強調**${nonPunctuation}」${nonPunctuation}~~字`,
    gfm: true,
  },
  {
    markdown: "漢~~~(削除)~~~字",
    referenceMarkdown: `漢~~~${nonPunctuation}(削除)${nonPunctuation}~~~字`,
    gfm: true,
  },
];

// The extension pairs nested runs with the nearest compatible opener.
// Marked's native delimiter counting can pair them differently.
const nestedPairingDifferences = [
  '*"가 **나**"*',
  "*(가 **나**)*",
  "*「가 **나**」*",
  '**"가 *나*"**',
  '*"**나** 다"*',
  '*"注意 **重要**"*',
  "*참고 (**주의:** 내용*",
  "*참고 「**주의:** 내용*",
];

const versionsWithIntrawordPairingDifference = new Set([
  "17",
  "17.0.4",
  "17.0.2",
  "17.0.1",
  "16",
  "15.0.0",
]);

// https://github.com/tats-u/markdown-cjk-friendly/pull/87#issuecomment-7196173174
// Comrak and pulldown-cmark agree on the adjusted inputs. The extension
// differs on the U+3000 case, while older native Marked versions differ on
// the other two.
const reportedDelimiterCases = [
  { markdown: "**a*\u3000", matchingVersions: [] },
  {
    markdown: "한*.*b**",
    matchingVersions: ["18", "18.2.0", "18.1", "18.1.2"],
  },
  { markdown: "***를*b*a", matchingVersions: ["18"] },
];

const markedVersions = [
  { version: "18", Marked },
  { version: "18.2.0", Marked: Marked18_2_0 },
  { version: "18.1", Marked: Marked18_1 },
  { version: "18.1.2", Marked: Marked18_1_2 },
  { version: "18.1.1", Marked: Marked18_1_1 },
  { version: "17", Marked: Marked17 },
  { version: "17.0.4", Marked: Marked17_0_4 },
  { version: "17.0.2", Marked: Marked17_0_2 },
  { version: "17.0.1", Marked: Marked17_0_1 },
  { version: "16", Marked: Marked16 },
  { version: "15.0.0", Marked: Marked15 },
].map(({ version, Marked: MarkedVersion }) => {
  // Each version accepts the tokenizer overrides and synchronous parse options
  // used here despite differences in its type declarations.
  const Parser = MarkedVersion as typeof Marked;
  const marked = new Parser(markedCjkFriendly());
  const originalMarked = new Parser();
  return {
    version,
    md2Html: (input: string, options?: { gfm?: boolean }) =>
      marked.parse(input, { ...options, async: false }),
    md2HtmlOriginal: (input: string, options?: { gfm?: boolean }) =>
      originalMarked.parse(input, { ...options, async: false }),
  };
});

describe.each(markedVersions)("marked-cjk-friendly (marked $version)", ({
  version,
  md2Html,
  md2HtmlOriginal,
}) => {
  function expectMatchesPlainMarked(markdown: string, gfm: boolean) {
    const options = { gfm };
    const adjustedMarkdown = adjustDelimiterFlanks(markdown, gfm);
    const actual = removeDelimiterMarkers(md2Html(markdown, options));
    const expected = removeDelimiterMarkers(
      md2HtmlOriginal(adjustedMarkdown, options),
    );
    expect(actual).toBe(expected);
  }

  it.each(
    delimiterFlankingCases.map((testCase) => ({ gfm: false, ...testCase })),
  )("matches plain Marked with adjusted delimiter flanks for $markdown (gfm: $gfm)", ({
    markdown,
    referenceMarkdown,
    gfm,
  }) => {
    expect(adjustDelimiterFlanks(markdown, gfm)).toBe(referenceMarkdown);
    expectMatchesPlainMarked(markdown, gfm);
  });

  it.each([
    "**나 *나**",
    "**강조 **는",
    "***코드 ***를",
    "*참고 **주의:** 내용*",
    "*注意 **重要:** 内容*",
    "***API* *설정* 값**",
    "월 __회 × __분",
    "a/_원문/x 와 b/_원문/y",
    "**코드(code)**를",
    "*強調　*𠮷",
    "*a日**",
    "~~강조 ~~는",
  ])("resolves CJK-adjacent delimiters in %s", (markdown) => {
    expectMatchesPlainMarked(markdown, true);
  });

  it.fails.each(
    nestedPairingDifferences,
  )("resolves CJK-adjacent delimiters in %s (known pairing difference)", (markdown) => {
    expectMatchesPlainMarked(markdown, true);
  });

  const intrawordPairingTest = versionsWithIntrawordPairingDifference.has(
    version,
  )
    ? it.fails
    : it;
  intrawordPairingTest("resolves CJK-adjacent delimiters in **나*나*", () => {
    expectMatchesPlainMarked("**나*나*", true);
  });

  it("adds a punctuation marker before an asterisk after non-CJK punctuation and a variation selector", () => {
    expect(adjustDelimiterFlanks("*a!\uFE00*b", false)).toBe(
      `*a!\uFE00${punctuation}*b`,
    );
  });

  it.fails.each([
    "*a!\uFE00*b",
    "*a!\uFE00*b*",
  ])("accounts for a variation selector after non-CJK punctuation in %s", (markdown) => {
    expectMatchesPlainMarked(markdown, false);
  });

  for (const { markdown, matchingVersions } of reportedDelimiterCases) {
    const testCase = matchingVersions.includes(version) ? it : it.fails;
    testCase(
      `compares the delimiter case ${JSON.stringify(markdown)} from PR #87`,
      () => {
        expectMatchesPlainMarked(markdown, true);
      },
    );
  }

  it("parses CJK strikethrough", () => {
    expect(md2Html("漢~~「字」~~漢")).toBe("<p>漢<del>「字」</del>漢</p>\n");
  });

  it.each([
    "a*b**",
    "*_#_",
    "前文 a*b** 後文",
    "前文 *_#_ 後文",
  ])("preserves native emphasis for non-CJK delimiter runs in %s", (source) => {
    expect(md2Html(source)).toBe(md2HtmlOriginal(source));
  });

  it.concurrent("Output for non-CJK GFM strikethrough is the same as without this plugin", async ({
    expect,
  }) => {
    const source = await readFile(
      new URL("../../../testcases/gfm-non-cjk.md", import.meta.url),
      "utf-8",
    );
    const result = md2Html(source);
    expect(result).toContain("<del>");
    expect(result).toEqual(md2HtmlOriginal(source));
  });

  it.concurrent.for(
    commonMarkTestCases,
  )("Output for CommonMark test case (example $example in section $section) is the same as those without this plugin", async (testCase, {
    expect,
  }) => {
    expect(
      md2Html(testCase.markdown),
      `Different result. Markdown: ${testCase.markdown}`,
    ).toBe(md2HtmlOriginal(testCase.markdown));
  });
});

const [currentMarked, ...olderMarkedVersions] = markedVersions;

function fixtureHtml(markdown: string, expect: ExpectStatic): string {
  // All versions must match the same HTML snapshot.
  const html = currentMarked.md2Html(markdown);
  for (const { version, md2Html } of olderMarkedVersions) {
    expect.soft(md2Html(markdown), `Marked ${version}`).toBe(html);
  }
  return html;
}

describe("marked-cjk-friendly fixtures", () => {
  it.concurrent("** around Kana/Han is converted to <strong>", async ({
    expect,
  }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/strong.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it.concurrent("** around Korean is converted to <strong>", async ({
    expect,
  }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/korean.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it.concurrent("** around pseudo-emoji (CJK symbols that are also unqualified-emoji) is converted to <strong>", async ({
    expect,
  }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/pseudo-emoji.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it.concurrent("recognizes non-BMP punctuation and symbols", async ({
    expect,
  }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/non-bmp.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toContain("<strong>");
    }
    expect(result).toMatchSnapshot();
  });

  it.concurrent("process underscores around CJK punctuation", async ({
    expect,
  }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/underscore-cjk-punct.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toContain("_");
    }
    expect(result).toMatchSnapshot();
  });

  it.concurrent("~~ around CJK is converted to <del>", async ({ expect }) => {
    const result = fixtureHtml(
      await readFile(
        new URL("../../../testcases/gfm-strikethrough.md", import.meta.url),
        "utf-8",
      ),
      expect,
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/~~[^\n]+~~/);
    }
    expect(result).toContain("<del>");
    expect(result).toMatchSnapshot();
  });

  it.concurrent("Example Markdown in README", async ({ expect }) => {
    const readme = await readFile(
      new URL("../README.md", import.meta.url),
      "utf-8",
    );
    const markdownRegexResult = /```md((?:.(?!```))+)/s.exec(readme);
    if (!markdownRegexResult) {
      throw new Error("Failed to find example Markdown in README");
    }
    const result = fixtureHtml(markdownRegexResult[1], expect);
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });
});
