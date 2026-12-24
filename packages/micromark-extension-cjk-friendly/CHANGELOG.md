# micromark-extension-cjk-friendly

## 2.0.4

### Patch Changes

- [#100](https://github.com/tats-u/markdown-cjk-friendly/pull/100) [`c70bd4d`](https://github.com/tats-u/markdown-cjk-friendly/commit/c70bd4d2e092bc8a0a16475bd5863c1c9883c3e3) Thanks [@tats-u](https://github.com/tats-u)! - Correct a few cases where micromark's handling of italics and bold did not follow CommonMark. For example, `***123****456*` now displays “123” in bold italics followed by “456” in italics, with no stray asterisks. In `3*4=*12**`, only “12” is italicized, and the first and last asterisks remain visible.

  We normally leave bugs in how Markdown markers are paired to the upstream parser. This case is an exception because the CJK extension has used its own copy of micromark's emphasis resolver from the start. Even after [micromark PR #231](https://github.com/micromark/micromark/pull/231) lands, updating micromark alone won't change how this extension handles the example in [micromark #162](https://github.com/micromark/micromark/issues/162).

  The CommonMark rule of three now uses the original length of each delimiter run, even after some markers have already been paired.

## 2.0.3

### Patch Changes

- Updated dependencies [[`e9762c3`](https://github.com/tats-u/markdown-cjk-friendly/commit/e9762c379b36ce5ee0e9b185fae9a908244f598b)]:
  - micromark-extension-cjk-friendly-util@3.0.2

## 2.0.2

### Patch Changes

- [`2bb9fed`](https://github.com/tats-u/markdown-cjk-friendly/commit/2bb9fed47b80f573cd48e7164f0b5e99d82b5c29) Thanks [@tats-u](https://github.com/tats-u)! - backport: micromark-core-commonmark: fix attention flanking next to others

  See https://github.com/micromark/micromark/commit/3f0d48402ef430b45ce675e8b86c3320fb5ff0d8 for details.
