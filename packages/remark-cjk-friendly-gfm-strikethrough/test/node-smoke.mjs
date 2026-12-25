import assert from "node:assert/strict";
import { test } from "node:test";
import { remark } from "remark";
import remarkCjkFriendlyGfmStrikethrough from "remark-cjk-friendly-gfm-strikethrough";
import remarkGfm from "remark-gfm";

test("remark parses and serializes CJK strikethrough", () => {
  const processor = remark()
    .use(remarkGfm)
    .use(remarkCjkFriendlyGfmStrikethrough);
  const markdown = "a~~a()~~あ\n";
  const tree = processor.parse(markdown);

  assert.equal(tree.children[0].children[1].type, "delete");
  assert.equal(processor.stringify(tree), markdown);
});
