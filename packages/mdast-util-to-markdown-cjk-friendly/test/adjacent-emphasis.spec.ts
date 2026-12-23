import type { Root } from "mdast";
import { toMarkdown } from "mdast-util-to-markdown";
import { cjkFriendlyToMarkdown } from "mdast-util-to-markdown-cjk-friendly";

it("keeps asterisks when nested and adjacent emphasis share a delimiter run", () => {
  const tree: Root = {
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [
          {
            type: "emphasis",
            children: [
              { type: "strong", children: [{ type: "text", value: "123" }] },
            ],
          },
          { type: "emphasis", children: [{ type: "text", value: "456" }] },
        ],
      },
    ],
  };

  expect(toMarkdown(tree, { extensions: [cjkFriendlyToMarkdown()] })).toBe(
    "***123****456*\n",
  );
});
