import { readFile } from "node:fs/promises";
import { micromark } from "micromark";
import { cjkFriendlyExtension } from "micromark-extension-cjk-friendly";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { describe, expect, it } from "vitest";
import commonMarkTestCases from "../../../testcases/commonmark.json" with {
  type: "json",
};

const extensions = [cjkFriendlyExtension()];
const gfmExtension = gfm();
const withGfm = [gfmExtension, ...extensions];
const withGfm2 = [...extensions, gfmExtension];
const withGfmHtml = [gfmHtml()];

function md2Html(md: string): string {
  return micromark(md, { extensions });
}

function gfm2Html(md: string): string {
  return micromark(md, { extensions: withGfm, htmlExtensions: withGfmHtml });
}

function gfm2Html2(md: string): string {
  return micromark(md, { extensions: withGfm2, htmlExtensions: withGfmHtml });
}

function md2HtmlOriginal(md: string): string {
  return micromark(md);
}

describe("micromark-extensions-cjk-friendly", () => {
  it("** around Kana/Han is converted to <strong>", async () => {
    const result = md2Html(
      await readFile(
        new URL("../../../testcases/strong.md", import.meta.url),
        "utf-8",
      ),
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it("** around Korean is converted to <strong>", async () => {
    const result = md2Html(
      await readFile(
        new URL("../../../testcases/korean.md", import.meta.url),
        "utf-8",
      ),
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it("** around pseudo-emoji (CJK symbols that are also unqualified-emoji) is converted to <strong>", async () => {
    const result = md2Html(
      await readFile(
        new URL("../../../testcases/pseudo-emoji.md", import.meta.url),
        "utf-8",
      ),
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it("recognizes non-BMP punctuation and symbols", async () => {
    const result = md2Html(
      await readFile(
        new URL("../../../testcases/non-bmp.md", import.meta.url),
        "utf-8",
      ),
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toContain("<strong>");
    }
    expect(result).toMatchSnapshot();
  });

  it("process underscores around CJK punctuation", async () => {
    const result = md2Html(
      await readFile(
        new URL("../../../testcases/underscore-cjk-punct.md", import.meta.url),
        "utf-8",
      ),
    );
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toContain("_");
    }
    expect(result).toMatchSnapshot();
  });

  it.each([
    ["3*4=*12**", "<p>3*4=<em>12</em>*</p>"],
    ["***123****456*", "<p><em><strong>123</strong></em><em>456</em></p>"],
    ["*猫***犬*", "<p><em>猫</em>*<em>犬</em></p>"],
  ])("uses original delimiter run lengths for the rule of three in %s", (md, html) => {
    expect(md2Html(md)).toBe(html);
  });

  it("does not loosen flanking around core attention markers", () => {
    expect(md2Html("a*_*")).toBe("<p>a*_*</p>");
    expect(md2Html("*x_*a")).toBe("<p>*x_*a</p>");
    expect(md2Html("a**_**")).toBe("<p>a**_**</p>");
    expect(md2Html("**x_**a")).toBe("<p>**x_**a</p>");
  });

  it("still loosens flanking for GFM strikethrough markers", () => {
    expect(gfm2Html("a*~~b~~*c")).toBe("<p>a<em><del>b</del></em>c</p>");
    expect(gfm2Html("a**~~b~~**c")).toBe(
      "<p>a<strong><del>b</del></strong>c</p>",
    );
  });

  it("Example Markdown in README", async () => {
    const readme = await readFile(
      new URL("../README.md", import.meta.url),
      "utf-8",
    );
    const markdownRegexResult = /```md((?:.(?!```))+)/s.exec(readme);
    if (!markdownRegexResult) {
      throw new Error("Failed to find example Markdown in README");
    }
    const result = md2Html(markdownRegexResult[1]);
    for (const line of result.split(/\r?\n/)) {
      expect(line).not.toMatch(/\*\*[^\n]+\*\*/);
    }
    expect(result).toMatchSnapshot();
  });

  it("Output for CommonMark test cases are the same as those without this plugin", async () => {
    for (const testCase of commonMarkTestCases) {
      expect(md2Html(testCase.markdown)).toBe(
        md2HtmlOriginal(testCase.markdown),
      );
    }
  });

  it("Compatible with GFM extension (1)", async () => {
    // Note: GFM strikethrough is not fixed by this extension
    const result = gfm2Html("あ**()**あ[^1]\n\n[^1]: ~~あ~~");
    expect(result).not.toMatch(/\*\*[^\n]+\*\*/);
    expect(result).not.toContain("~~");
    expect(result).toMatchSnapshot();
  });

  it("Compatible with GFM extension (2)", async () => {
    // Note: GFM strikethrough is not fixed by this extension
    const result = gfm2Html2("あ**()**あ[^1]\n\n[^1]: ~~あ~~");
    expect(result).not.toMatch(/\*\*[^\n]+\*\*/);
    expect(result).not.toContain("~~");
    expect(result).toMatchSnapshot();
  });
});
