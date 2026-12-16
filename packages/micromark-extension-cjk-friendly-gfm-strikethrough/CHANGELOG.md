# micromark-extension-cjk-friendly-gfm-strikethrough

## 2.0.2

### Patch Changes

- [#77](https://github.com/tats-u/markdown-cjk-friendly/pull/77) [`e9762c3`](https://github.com/tats-u/markdown-cjk-friendly/commit/e9762c379b36ce5ee0e9b185fae9a908244f598b) Thanks [@tats-u](https://github.com/tats-u)! - Raise the minimum get-east-asian-width version to 1.7.0 as part of the dependency audit update. As a result, the minimum Unicode version is raised to 18. (Kept this as a patch release, as I am confident that it is impossible to notice any difference in over 99.9% of existing documents)

- [#90](https://github.com/tats-u/markdown-cjk-friendly/pull/90) [`c30d66d`](https://github.com/tats-u/markdown-cjk-friendly/commit/c30d66dbc30897e1a3e0106e223e3bb038e665b0) Thanks [@tats-u](https://github.com/tats-u)! - Fix strikethrough closing after a non-CJK symbol with a text presentation selector, as in `~~♠︎~~漢`.

- Updated dependencies [[`e9762c3`](https://github.com/tats-u/markdown-cjk-friendly/commit/e9762c379b36ce5ee0e9b185fae9a908244f598b)]:
  - micromark-extension-cjk-friendly-util@3.0.2
