---
"micromark-extension-cjk-friendly": patch
---

Correct a few cases where micromark's handling of italics and bold did not follow CommonMark. For example, `***123****456*` now displays “123” in bold italics followed by “456” in italics, with no stray asterisks. In `3*4=*12**`, only “12” is italicized, and the first and last asterisks remain visible.

We normally leave bugs in how Markdown markers are paired to the upstream parser. This case is an exception because the CJK extension has used its own copy of micromark's emphasis resolver from the start. Even after [micromark PR #231](https://github.com/micromark/micromark/pull/231) lands, updating micromark alone won't change how this extension handles the example in [micromark #162](https://github.com/micromark/micromark/issues/162).

The CommonMark rule of three now uses the original length of each delimiter run, even after some markers have already been paired.
