import assert from "node:assert/strict";
import { test } from "node:test";
import MarkdownIt from "markdown-it";
import markdownItCjkFriendly from "markdown-it-cjk-friendly";

test("markdown-it renders CJK emphasis", () => {
  const parser = new MarkdownIt().use(markdownItCjkFriendly);
  assert.equal(
    parser.render("これは**強調。**です。"),
    "<p>これは<strong>強調。</strong>です。</p>\n",
  );
});
