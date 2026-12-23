# mdast-util-to-markdown-cjk-friendly

## 1.0.4

### Patch Changes

- [#100](https://github.com/tats-u/markdown-cjk-friendly/pull/100) [`c70bd4d`](https://github.com/tats-u/markdown-cjk-friendly/commit/c70bd4d2e092bc8a0a16475bd5863c1c9883c3e3) Thanks [@tats-u](https://github.com/tats-u)! - Keep asterisks when writing adjacent bold and italic text where CommonMark allows it. For example, “123” in bold italics followed by “456” in italics can now be written as `***123****456*` without switching to underscores for “456”.

  The serializer now uses the original delimiter run lengths for the CommonMark rule of three, matching the CJK-friendly parser.

## 1.0.3

### Patch Changes

- [#94](https://github.com/tats-u/markdown-cjk-friendly/pull/94) [`d794399`](https://github.com/tats-u/markdown-cjk-friendly/commit/d79439994e465ab32b8d476b02afd6f6501e4711) Thanks [@tats-u](https://github.com/tats-u)! - Declare `mdast-util-to-markdown` as a peer dependency so the serialization extensions share the consumer's Markdown serializer.

- Updated dependencies [[`e9762c3`](https://github.com/tats-u/markdown-cjk-friendly/commit/e9762c379b36ce5ee0e9b185fae9a908244f598b)]:
  - micromark-extension-cjk-friendly-util@3.0.2

## 1.0.2

### Patch Changes

- [#73](https://github.com/tats-u/markdown-cjk-friendly/pull/73) [`86709cb`](https://github.com/tats-u/markdown-cjk-friendly/commit/86709cbfd28d65c5d37fbe407ad74ad2e0698658) Thanks [@tats-u](https://github.com/tats-u)! - Preserve backslashes before character references at emphasis, strong, and strikethrough boundaries, including supplementary characters. Backport the fix first released in [mdast-util-to-markdown 2.2.1](https://github.com/syntax-tree/mdast-util-to-markdown/releases/tag/2.2.1) ([8304b43](https://github.com/syntax-tree/mdast-util-to-markdown/commit/8304b433b12a7d13082154d2df602b5509201098)).

## 1.0.1

### Patch Changes

- [`97ee233`](https://github.com/tats-u/markdown-cjk-friendly/commit/97ee2330b41153406d811a68c8d5915e625af783) Thanks [@tats-u](https://github.com/tats-u)! - fix(mdast-utils): support/bump mdast-util-to-markdown 2.1.3+ and mdast-util-gfm-strikethrough 2.0.1+ at 6c8b000aa48fe766fc0c43837c00749a2b74f9bc

## 1.0.0

### Major Changes

- [`f79f128`](https://github.com/tats-u/markdown-cjk-friendly/commit/f79f12843b70f2ef7b8d049c1350221061897e01) Thanks [@tats-u](https://github.com/tats-u)! - Initial release
