import assert from "node:assert/strict";
import { test } from "node:test";
import { remark } from "remark";
import remarkCjkFriendly from "remark-cjk-friendly";

test("remark parses and serializes CJK emphasis", () => {
  const processor = remark().use(remarkCjkFriendly);
  const markdown = "これは**強調。**です。\n";
  const tree = processor.parse(markdown);

  assert.equal(tree.children[0].children[1].type, "strong");
  assert.equal(processor.stringify(tree), markdown);
});
