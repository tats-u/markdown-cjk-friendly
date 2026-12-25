import assert from "node:assert/strict";
import { test } from "node:test";
import markedCjkFriendly from "marked-cjk-friendly";
import { Marked } from "marked15";

test("Marked 15 renders CJK emphasis", () => {
  const parser = new Marked(markedCjkFriendly());
  assert.equal(
    parser.parse("これは**強調。**です。"),
    "<p>これは<strong>強調。</strong>です。</p>\n",
  );
});
