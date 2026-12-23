---
"mdast-util-to-markdown-cjk-friendly": patch
---

Keep asterisks when writing adjacent bold and italic text where CommonMark allows it. For example, “123” in bold italics followed by “456” in italics can now be written as `***123****456*` without switching to underscores for “456”.

The serializer now uses the original delimiter run lengths for the CommonMark rule of three, matching the CJK-friendly parser.
