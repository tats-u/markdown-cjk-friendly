import type { MarkedExtension, Tokens } from "marked";

// CJK character ranges (Unicode 18, from ranges.md)
// Matches CJK characters by East Asian Width (Wide, Fullwidth, Halfwidth)
// plus Hangul script characters with Neutral width.
// Emoji_Presentation characters overlapping with CJK Wide are excluded.
const CJK =
  "\\u1100-\\u11ff\\u20a9\\u2329-\\u232a\\u2630-\\u2637\\u268a-\\u268f" +
  "\\u2e80-\\u2e99\\u2e9b-\\u2ef3\\u2f00-\\u2fd5\\u2ff0-\\u303e" +
  "\\u3041-\\u3096\\u3099-\\u30ff\\u3105-\\u312f\\u3131-\\u318e" +
  "\\u3190-\\u31e5\\u31ef-\\u321e\\u3220-\\u3247\\u3250-\\ua48c" +
  "\\ua490-\\ua4c6\\ua960-\\ua97c\\uac00-\\ud7a3\\ud7b0-\\ud7c6" +
  "\\ud7cb-\\ud7fb\\uf900-\\ufaff\\ufe10-\\ufe19\\ufe30-\\ufe52" +
  "\\ufe54-\\ufe66\\ufe68-\\ufe6b\\uff01-\\uffbe\\uffc2-\\uffc7" +
  "\\uffca-\\uffcf\\uffd2-\\uffd7\\uffda-\\uffdc\\uffe0-\\uffe6" +
  "\\uffe8-\\uffee" +
  "\\u{16fe0}-\\u{16fe4}\\u{16ff0}-\\u{16ff6}" +
  "\\u{17000}-\\u{18cda}\\u{18cff}-\\u{18d20}\\u{18d80}-\\u{18df2}" +
  "\\u{18e00}-\\u{19191}\\u{191a0}-\\u{191d2}" +
  "\\u{1aff0}-\\u{1aff3}\\u{1aff5}-\\u{1affb}\\u{1affd}-\\u{1affe}" +
  "\\u{1b000}-\\u{1b128}\\u{1b132}\\u{1b150}-\\u{1b152}\\u{1b155}" +
  "\\u{1b164}-\\u{1b168}\\u{1b170}-\\u{1b2fb}" +
  "\\u{1d300}-\\u{1d356}\\u{1d360}-\\u{1d376}" +
  "\\u{1f1ae}\\u{1f200}\\u{1f202}\\u{1f210}-\\u{1f219}\\u{1f21b}-\\u{1f22e}" +
  "\\u{1f230}-\\u{1f231}\\u{1f237}\\u{1f23b}\\u{1f240}-\\u{1f248}" +
  "\\u{1f260}-\\u{1f265}\\u{1f7da}" +
  "\\u{20000}-\\u{3fffd}";

// CJK test for single character (used for prevChar check)
const cjkTest = new RegExp(`[${CJK}]`, "u");

// CJK-extended punctuation test for prevChar gate check
// Matches: (not * or _) AND (whitespace or punct/symbol or CJK)
const punctuationCjk = new RegExp(`^((?![*_])[\\s\\p{P}\\p{S}${CJK}])`, "u");

// Build CJK-modified right delimiter regexes
// These treat CJK characters as punctuation-like for flanking detection
function buildRDelimAst(
  punct: string,
  punctSpace: string,
  notPunctSpace: string,
): RegExp {
  return new RegExp(
    "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)" +
      "|[^*]+(?=[^*])" +
      `|(?!\\*)${punct}(\\*+)(?=[\\s]|$)` +
      `|${notPunctSpace}(\\*+)(?!\\*)(?=${punctSpace}|$)` +
      `|(?!\\*)${punctSpace}(\\*+)(?=${notPunctSpace})` +
      `|[\\s](\\*+)(?!\\*)(?=${punct})` +
      `|(?!\\*)${punct}(\\*+)(?!\\*)(?=${punct})` +
      `|${notPunctSpace}(\\*+)(?=${notPunctSpace})`,
    "gu",
  );
}

function cannotCloseAfterVariationSelector(
  source: string,
  start: number,
  end: number,
): boolean {
  const selector = source.charCodeAt(start - 1);
  if (!(selector >= 0xfe00 && selector <= 0xfe0e)) return false;

  const before =
    source.slice(Math.max(0, start - 3), start - 1).match(/.$/su)?.[0] ?? "";
  if (
    !/[\p{P}\p{S}]/u.test(before) ||
    cjkTest.test(before) ||
    // U+FE01 selects the fullwidth form of these ambiguous quotation marks.
    (selector === 0xfe01 && /[‘’“”]/u.test(before))
  ) {
    return false;
  }

  const afterCode = source.codePointAt(end);
  if (afterCode === undefined) return false;
  const after = String.fromCodePoint(afterCode);
  return !/[\s\p{P}\p{S}]/u.test(after) && !cjkTest.test(after);
}

interface AsteriskOpener {
  length: number;
  remaining: number;
  canClose: boolean;
  position: number;
}

function initialAsteriskOpener(
  length: number,
  maskedSrc: string,
  offset: number,
  prevChar: string,
  nextPunctuation: string,
  touchesCjk: boolean,
  isGfm: boolean | undefined,
): { opener: AsteriskOpener; adjustsClosingFlank: boolean } {
  // Marked retries a partially unmatched run after emitting a literal
  // marker. Rule 9 still uses the length and flank of the original run.
  let runStart = offset;
  if (prevChar === "*") {
    while (runStart > 0 && maskedSrc[runStart - 1] === "*") runStart--;
  }
  let before = prevChar;
  if (runStart < offset || /[\uDC00-\uDFFF]/u.test(prevChar)) {
    before =
      maskedSrc.slice(Math.max(0, runStart - 2), runStart).match(/.$/su)?.[0] ||
      "";
  }
  const beforeIsPunctuation = /[\p{P}\p{S}]/u.test(before);
  const adjustsClosingFlank = cannotCloseAfterVariationSelector(
    maskedSrc,
    runStart,
    offset + length,
  );
  const canClose = Boolean(
    !adjustsClosingFlank &&
      before &&
      !/\s/u.test(before) &&
      (!beforeIsPunctuation ||
        touchesCjk ||
        cjkTest.test(before) ||
        nextPunctuation ||
        (isGfm && before === "~")),
  );
  return {
    opener: {
      length: length + offset - runStart,
      remaining: length,
      canClose,
      position: 0,
    },
    adjustsClosingFlank,
  };
}

// CommonMark rules 9–10 compare the original lengths of the two runs being
// paired, even after some of their markers have been consumed.
function matchAsteriskCloser(
  openers: AsteriskOpener[],
  lowerBounds: number[],
  position: number,
  length: number,
  canOpen: boolean,
): { end: number; width: number } | undefined {
  let remaining = length;
  const bucket = (length % 3) + (canOpen ? 3 : 0);
  for (let i = openers.length - 1; i >= 0 && remaining; i--) {
    const opener = openers[i];
    if (opener.position <= lowerBounds[bucket]) break;
    if (
      (canOpen || opener.canClose) &&
      length % 3 !== 0 &&
      (length + opener.length) % 3 === 0
    )
      continue;

    const used = Math.min(remaining, opener.remaining);
    remaining -= used;
    opener.remaining -= used;
    // Unmatched openers inside the new span cannot pair outside it.
    openers.length = opener.remaining ? i + 1 : i;
    if (i === 0 && !opener.remaining) {
      return { end: position + length - remaining, width: used % 2 || 2 };
    }
  }
  if (remaining) {
    // Earlier openers were exhausted or incompatible with this closer class.
    lowerBounds[bucket] = position - 1;
    if (canOpen) openers.push({ length, remaining, canClose: true, position });
  }
}

function buildRDelimUnd(
  punct: string,
  punctSpace: string,
  notPunctSpace: string,
): RegExp {
  return new RegExp(
    "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)" +
      "|[^_]+(?=[^_])" +
      `|(?!_)${punct}(_+)(?=[\\s]|$)` +
      `|${notPunctSpace}(_+)(?!_)(?=${punctSpace}|$)` +
      `|(?!_)${punctSpace}(_+)(?=${notPunctSpace})` +
      `|[\\s](_+)(?!_)(?=${punct})` +
      `|(?!_)${punct}(_+)(?!_)(?=${punct})`,
    "gu",
  );
}

// Builds the CJK-aware right-delimiter matcher for Marked's GFM strikethrough
// tokenizer, analogous to the emphasis delimiter builders above.
function buildRDelimDel(
  punct: string,
  punctSpace: string,
  notPunctSpace: string,
): RegExp {
  return new RegExp(
    "^[^~]+(?=[^~])" +
      `|(?!~)${punct}(~~?)(?=[\\s]|$)` +
      `|${notPunctSpace}(~~?)(?!~)(?=${punctSpace}|$)` +
      `|(?!~)${punctSpace}(~~?)(?=${notPunctSpace})` +
      `|[\\s](~~?)(?!~)(?=${punct})` +
      `|(?!~)${punct}(~~?)(?!~)(?=${punct})` +
      `|${notPunctSpace}(~~?)(?=${notPunctSpace})`,
    "gu",
  );
}

// Non-GFM CJK-modified patterns (no ~ exception)
const cjkPunct = `[\\p{P}\\p{S}${CJK}]`;
const cjkPunctSpace = `[\\s\\p{P}\\p{S}${CJK}]`;
const cjkNotPunctSpace = `[^\\s\\p{P}\\p{S}${CJK}]`;
// Keep `*` and `_` out of the punctuation-like classes for strikethrough so
// `~~` flanking checks do not interfere with Marked's emphasis delimiters.
// These variants mirror Marked's `punct`, `punctSpace`, and `notPunctSpace`
// buckets for the GFM strikethrough right-delimiter matcher.
const cjkDelPunct = `(?![*_])[\\p{P}\\p{S}${CJK}]`;
const cjkDelPunctSpace = `(?![*_])[\\s\\p{P}\\p{S}${CJK}]`;
const cjkDelNotPunctSpace = `(?:[^\\s\\p{P}\\p{S}${CJK}]|[*_])`;

// GFM CJK-modified patterns (~ excluded from punct for em/strong)
const cjkPunctGfm = `(?!~)[\\p{P}\\p{S}${CJK}]`;
const cjkPunctSpaceGfm = `(?!~)[\\s\\p{P}\\p{S}${CJK}]`;
const cjkNotPunctSpaceGfm = `(?:[^\\s\\p{P}\\p{S}${CJK}]|~)`;

// Pre-built CJK-modified right delimiter regexes
const emStrongRDelimAstCjk = buildRDelimAst(
  cjkPunct,
  cjkPunctSpace,
  cjkNotPunctSpace,
);
const emStrongRDelimAstCjkGfm = buildRDelimAst(
  cjkPunctGfm,
  cjkPunctSpaceGfm,
  cjkNotPunctSpaceGfm,
);
// Intraword underscores require actual punctuation to open or close.
const emStrongRDelimUnd = buildRDelimUnd(
  "[\\p{P}\\p{S}]",
  "[\\s\\p{P}\\p{S}]",
  "[^\\s\\p{P}\\p{S}]",
);
const delRDelimCjk = buildRDelimDel(
  cjkDelPunct,
  cjkDelPunctSpace,
  cjkDelNotPunctSpace,
);

interface InlineRules {
  delLDelim?: RegExp;
  emStrongLDelim: RegExp;
  punctuation: RegExp;
}

interface TokenizerRules {
  inline: InlineRules;
  other: {
    unicodeAlphaNumeric: RegExp;
  };
}

/**
 * Checks whether the character immediately before `src` should be treated as CJK.
 *
 * Marked passes `prevChar` as a single UTF-16 code unit, so supplementary-plane
 * characters may arrive as a lone surrogate and variation sequences may point at
 * the variation selector instead of the base character. Recover from `maskedSrc`
 * when needed so CJK-aware flanking checks see the actual preceding code point.
 */
function isPrevCharCjk(
  prevChar: string,
  maskedSrc: string,
  src: string,
): boolean {
  let prevIsCjk = cjkTest.test(prevChar);
  if (!prevIsCjk && prevChar) {
    const prevIdx = maskedSrc.length - src.length;
    if (prevIdx >= 1) {
      let idx = prevIdx - 1;
      let code = maskedSrc.charCodeAt(idx);

      if (code >= 0xfe00 && code <= 0xfe0e && idx >= 1) {
        idx--;
        code = maskedSrc.charCodeAt(idx);
      }

      if ((code & 0xfc00) === 0xdc00 && idx >= 1) {
        const cp = maskedSrc.codePointAt(idx - 1);
        if (cp !== undefined && cp > 0xffff) {
          if (cp >= 0xe0100 && cp <= 0xe01ef) {
            prevIsCjk = true;
          } else {
            prevIsCjk = cjkTest.test(String.fromCodePoint(cp));
          }
        }
      } else {
        prevIsCjk = cjkTest.test(String.fromCharCode(code));
      }
    }
  }
  return prevIsCjk;
}

/**
 * Checks whether a matched right delimiter is immediately adjacent to CJK text.
 */
function isCjkAdjacentToDelimiter(
  rightMatch: RegExpExecArray,
  clippedMaskedSrc: string,
): boolean {
  const charBefore = String.fromCodePoint(
    // biome-ignore lint/style/noNonNullAssertion: rightMatch[0] is always non-empty
    rightMatch[0].codePointAt(0)!,
  );
  const afterPos = rightMatch.index + rightMatch[0].length;
  const charAfter =
    afterPos < clippedMaskedSrc.length
      ? String.fromCodePoint(
          // biome-ignore lint/style/noNonNullAssertion: always in range
          clippedMaskedSrc.codePointAt(afterPos)!,
        )
      : "";

  return cjkTest.test(charBefore) || cjkTest.test(charAfter);
}

// Marked 17.0.5+ split the opening-delimiter captures into four groups and can
// return a bare delimiter match with no following content. We detect that layout
// so the CJK override can keep following Marked's native branching on 17.0.4 and
// on newer releases such as 18.
function usesModernEmStrongLayout(match: RegExpExecArray): boolean {
  return match.length >= 5;
}

function hasEmStrongLeadContent(match: RegExpExecArray): boolean {
  return Boolean(match[1] || match[2] || match[3] || match[4]);
}

function isEmStrongUnderscoreWordChar(match: RegExpExecArray): boolean {
  return usesModernEmStrongLayout(match)
    ? Boolean(match[4])
    : Boolean(match[3]);
}

function getEmStrongOpeningPunctuation(match: RegExpExecArray): string {
  if (usesModernEmStrongLayout(match)) {
    return match[1] || match[3] || "";
  }

  return match[1] || match[2] || "";
}

function codePointCount(str: string): number {
  let result = str.length;
  const end = result - 1;
  for (let i = 0; i < end; ) {
    const bmpOrHigh = str.charCodeAt(i++);
    if (bmpOrHigh < 0xd800 || 0xdc00 <= bmpOrHigh) continue;
    const low = str.charCodeAt(i);
    if (low < 0xdc00 || 0xe000 <= low) continue;
    i++;
    result--;
  }
  return result;
}

/**
 * Creates a marked extension that makes emphasis markers CJK-friendly.
 *
 * This extension modifies how `*` and `_` emphasis delimiters are detected
 * so that they work correctly adjacent to CJK (Chinese, Japanese, Korean) characters.
 *
 * In standard CommonMark, emphasis delimiters like `**` may not be recognized
 * when adjacent to CJK punctuation, because CJK characters are not classified
 * as Unicode punctuation or whitespace. This extension treats CJK characters
 * as equivalent to punctuation for flanking delimiter detection.
 */
export default function markedCjkFriendly(): MarkedExtension {
  return {
    tokenizer: {
      emStrong(
        this: {
          options: { gfm?: boolean; pedantic?: boolean };
          rules: TokenizerRules;
          lexer: { inlineTokens: (text: string) => Tokens.Generic[] };
        },
        src: string,
        maskedSrc: string,
        prevChar = "",
      ): Tokens.Em | Tokens.Strong | false | undefined {
        const { rules } = this;

        if (src[0] !== "*" && src[0] !== "_") return false;
        const match = rules.inline.emStrongLDelim.exec(src);
        if (!match) return false;

        const modernEmStrongLayout = usesModernEmStrongLayout(match);
        if (modernEmStrongLayout && !hasEmStrongLeadContent(match)) {
          return false;
        }

        // _ can't be between two alphanumerics
        if (
          isEmStrongUnderscoreWordChar(match) &&
          prevChar.match(rules.other.unicodeAlphaNumeric)
        )
          return false;

        const nextChar = getEmStrongOpeningPunctuation(match);

        // Keep native emphasis unless CJK or a variation sequence changes
        // how an adjacent delimiter can open or close.
        let touchesCjk =
          isPrevCharCjk(prevChar, maskedSrc, src) || cjkTest.test(match[0]);
        let adjustsClosingFlank = false;

        // Original: !nextChar || !prevChar || punctuation.exec(prevChar)
        // CJK extension: also allow when prevChar or nextChar is CJK
        if (
          !nextChar ||
          !prevChar ||
          rules.inline.punctuation.exec(prevChar) ||
          punctuationCjk.test(prevChar) ||
          touchesCjk
        ) {
          const lLength = codePointCount(match[0]) - 1;
          let rDelim: string | undefined;
          let rLength: number;
          let delimTotal = lLength;
          let midDelimTotal = 0;
          // Preserve Marked's guard for retried underscore runs.
          const prevCharIsSameDelimiter =
            modernEmStrongLayout && prevChar === match[0][0];

          // Select the CJK-modified right delimiter regex
          const isGfm = this.options.gfm && !this.options.pedantic;
          let endReg: RegExp;
          const isAsterisk = match[0][0] === "*";
          if (isAsterisk) {
            endReg = isGfm ? emStrongRDelimAstCjkGfm : emStrongRDelimAstCjk;
          } else {
            endReg = emStrongRDelimUnd;
          }
          endReg.lastIndex = 0;

          // Clip maskedSrc to same section of string as src
          const clippedMaskedSrc = maskedSrc.slice(-1 * src.length + lLength);

          const openers: AsteriskOpener[] = [];
          const lowerBounds = Array<number>(6).fill(-1);
          if (isAsterisk) {
            const initial = initialAsteriskOpener(
              lLength,
              maskedSrc,
              maskedSrc.length - src.length,
              prevChar,
              nextChar,
              touchesCjk,
              isGfm,
            );
            openers.push(initial.opener);
            adjustsClosingFlank = initial.adjustsClosingFlank;
          }

          let rMatch: RegExpExecArray | null;
          // biome-ignore lint/suspicious/noAssignInExpressions: following marked's pattern
          while ((rMatch = endReg.exec(clippedMaskedSrc)) != null) {
            rDelim =
              rMatch[1] ||
              rMatch[2] ||
              rMatch[3] ||
              rMatch[4] ||
              rMatch[5] ||
              rMatch[6];

            if (!rDelim) continue;

            rLength = codePointCount(rDelim);

            const isCjkAdjacent = isCjkAdjacentToDelimiter(
              rMatch,
              clippedMaskedSrc,
            );
            touchesCjk ||= isCjkAdjacent;
            // Groups 1 and 4 border whitespace or end of input and stay one-sided.
            const isCjkBoth =
              isAsterisk && isCjkAdjacent && Boolean(rMatch[2] || rMatch[3]);
            const isLeftOnly = Boolean(rMatch[3] || rMatch[4]);
            const isBoth = Boolean(rMatch[5] || rMatch[6]);

            const delimiterStart =
              lLength + rMatch.index + rMatch[0].length - rDelim.length;
            let width: number;
            let end: number;
            if (isAsterisk) {
              const afterVariationSelector =
                Boolean(rMatch[6]) &&
                cannotCloseAfterVariationSelector(
                  clippedMaskedSrc,
                  delimiterStart - lLength,
                  rMatch.index + rMatch[0].length,
                );
              adjustsClosingFlank ||= afterVariationSelector;
              if ((isLeftOnly && !isCjkBoth) || afterVariationSelector) {
                openers.push({
                  length: rLength,
                  remaining: rLength,
                  canClose: false,
                  position: delimiterStart,
                });
                continue;
              }
              const pair = matchAsteriskCloser(
                openers,
                lowerBounds,
                delimiterStart,
                rLength,
                isBoth || isCjkBoth,
              );
              if (!pair) continue;
              ({ width, end } = pair);
            } else {
              if (isLeftOnly) {
                delimTotal += rLength;
                continue;
              }
              if (isBoth) {
                if (lLength % 3 && !((lLength + rLength) % 3)) {
                  midDelimTotal += rLength;
                  continue;
                }
                if (prevCharIsSameDelimiter) break;
              }
              delimTotal -= rLength;
              if (delimTotal > 0) continue;
              rLength = Math.min(rLength, rLength + delimTotal + midDelimTotal);
              width = Math.min(lLength, rLength) % 2 || 2;
              end = delimiterStart + rLength;
            }
            if (!touchesCjk && !adjustsClosingFlank) return false;
            const raw = src.slice(0, end);
            const text = raw.slice(width, -width);
            return {
              type: width === 1 ? "em" : "strong",
              raw,
              text,
              tokens: this.lexer.inlineTokens(text),
            };
          }
        }
        return touchesCjk || adjustsClosingFlank ? undefined : false;
      },
      del(
        this: {
          rules: TokenizerRules;
          lexer: { inlineTokens: (text: string) => Tokens.Generic[] };
        },
        src: string,
        maskedSrc: string,
        prevChar = "",
      ): Tokens.Del | false | undefined {
        const { rules } = this;

        if (src[0] !== "~") return false;
        // Before 17.0.2, native strikethrough already accepts CJK boundaries.
        const match = rules.inline.delLDelim?.exec(src);
        if (!match) return false;

        const nextChar = match[1] || "";
        // Only override Marked when a delimiter touches CJK. Its native
        // tokenizer owns the CommonMark rules for all other runs.
        let touchesCjk =
          isPrevCharCjk(prevChar, maskedSrc, src) || cjkTest.test(match[0]);

        if (
          !nextChar ||
          !prevChar ||
          rules.inline.punctuation.exec(prevChar) ||
          punctuationCjk.test(prevChar) ||
          touchesCjk
        ) {
          const lLength = codePointCount(match[0]) - 1;
          let rDelim: string | undefined;
          let rLength: number;
          let delimTotal = lLength;

          delRDelimCjk.lastIndex = 0;

          const clippedMaskedSrc = maskedSrc.slice(-1 * src.length + lLength);

          let rMatch: RegExpExecArray | null;
          // biome-ignore lint/suspicious/noAssignInExpressions: following marked's pattern
          while ((rMatch = delRDelimCjk.exec(clippedMaskedSrc)) != null) {
            rDelim =
              rMatch[1] ||
              rMatch[2] ||
              rMatch[3] ||
              rMatch[4] ||
              rMatch[5] ||
              rMatch[6];

            if (!rDelim) continue;

            rLength = codePointCount(rDelim);
            if (rLength !== lLength) continue;

            const isCjkAdjacent = isCjkAdjacentToDelimiter(
              rMatch,
              clippedMaskedSrc,
            );

            touchesCjk ||= isCjkAdjacent;
            if (rMatch[4] || (rMatch[3] && !isCjkAdjacent)) {
              delimTotal += rLength;
              continue;
            }

            delimTotal -= rLength;
            if (delimTotal > 0) continue;

            if (!touchesCjk) return false;
            rLength = Math.min(rLength, rLength + delimTotal);
            // biome-ignore lint/style/noNonNullAssertion: rMatch[0] is always non-empty
            const firstCp = rMatch[0].codePointAt(0)!;
            const lastCharLength = firstCp > 0xffff ? 2 : 1;
            const raw = src.slice(
              0,
              lLength + rMatch.index + lastCharLength + rLength,
            );
            const text = raw.slice(lLength, -lLength);
            return {
              type: "del",
              raw,
              text,
              tokens: this.lexer.inlineTokens(text),
            };
          }
        }

        return touchesCjk ? undefined : false;
      },
    },
  };
}
