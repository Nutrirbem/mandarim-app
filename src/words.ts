import { pinyin } from "pinyin-pro";
import { activeCategories, SEGMENTATION, type Category, type SegmentationRules } from "./rules";
import { hasChinese } from "./subtitles";

export interface Word {
  text: string; // characters, e.g. "我们"
  pinyin: string; // with tone marks, e.g. "wǒmen" ("" for punctuation / latin)
  isChinese: boolean;
  category: string | null; // e.g. "pronoun", "toBe"
  meaning: string | null; // English meaning when the word is in a rule list
}

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

/** Splits glued tokens like 你是 -> 你 + 是, following rules/segmentation.json. */
export function refineToken(token: string, rules: SegmentationRules = SEGMENTATION): string[] {
  if (rules.keepTogether.includes(token)) return [token];
  const fixed = rules.splitWords[token];
  if (fixed) return fixed;
  // Longest prefix first, so 我们是 -> 我们 + 是 (not 我 + 们是).
  const prefixes = [...rules.splitPrefixes].sort((a, b) => b.length - a.length);
  for (const p of prefixes) {
    if (token.length > p.length && token.startsWith(p)) {
      const rest = token.slice(p.length);
      if (rules.splitRemainders.includes(rest)) return [p, rest];
      if (rules.splitWords[rest]) return [p, ...rules.splitWords[rest]];
    }
  }
  return [token];
}

/** Breaks a line into words (not single characters). Keeps punctuation and spaces as their own pieces. */
export function splitWords(line: string, rules: SegmentationRules = SEGMENTATION): string[] {
  const out: string[] = [];
  for (const s of segmenter.segment(line)) {
    if (s.isWordLike && hasChinese(s.segment)) out.push(...refineToken(s.segment, rules));
    else out.push(s.segment);
  }
  return out;
}

/** Turns a subtitle line into words with pinyin (tone marks) and highlight category. */
export function analyzeLine(line: string, categories: Category[] = activeCategories()): Word[] {
  const pieces = splitWords(line);
  // Pinyin for the whole line at once, so polyphonic characters (了, 着, 还...) use context.
  const chars = Array.from(line);
  const py = pinyin(line, { type: "array", toneType: "symbol" });
  const usePerChar = py.length === chars.length;

  const lookup = new Map<string, { id: string; en: string }>();
  for (const c of categories) for (const w of c.words) lookup.set(w.word, { id: c.id, en: w.en });

  const words: Word[] = [];
  let pos = 0;
  for (const text of pieces) {
    const len = Array.from(text).length;
    const isChinese = hasChinese(text);
    let wordPinyin = "";
    if (isChinese) {
      wordPinyin = usePerChar
        ? py.slice(pos, pos + len).join("")
        : pinyin(text, { toneType: "symbol" }).replace(/\s+/g, "");
    }
    pos += len;
    if (!text.trim()) continue; // skip spaces
    const hit = lookup.get(text);
    words.push({
      text,
      pinyin: wordPinyin,
      isChinese,
      category: hit?.id ?? null,
      meaning: hit?.en ?? null,
    });
  }
  return words;
}
