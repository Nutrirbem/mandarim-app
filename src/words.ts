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

/**
 * Cuts highlighted words out of glued tokens: 我想 -> 我 + 想, 那是 -> 那 + 是, 我爱你 -> 我 + 爱 + 你.
 * Tokens in rules/segmentation.json "keepTogether" (你好, 但是, 其他...) are left alone.
 */
export function refineToken(
  token: string,
  highlightWords: string[],
  rules: SegmentationRules = SEGMENTATION,
): string[] {
  if (highlightWords.includes(token) || rules.keepTogether.includes(token)) return [token];
  const words = [...highlightWords].sort((a, b) => b.length - a.length); // longest first: 我们 before 我
  const chars = Array.from(token);
  const out: string[] = [];
  let rest = "";
  for (let i = 0; i < chars.length; ) {
    const tail = chars.slice(i).join("");
    const hit = words.find((w) => tail.startsWith(w));
    if (hit) {
      if (rest) out.push(rest);
      rest = "";
      out.push(hit);
      i += Array.from(hit).length;
    } else {
      rest += chars[i];
      i++;
    }
  }
  if (rest) out.push(rest);
  return out;
}

/** Breaks a line into words (not single characters). Keeps punctuation and spaces as their own pieces. */
export function splitWords(
  line: string,
  categories: Category[] = activeCategories(),
  rules: SegmentationRules = SEGMENTATION,
): string[] {
  const highlightWords = categories.flatMap((c) => c.words.map((w) => w.word));
  const out: string[] = [];
  for (const s of segmenter.segment(line)) {
    if (s.isWordLike && hasChinese(s.segment)) out.push(...refineToken(s.segment, highlightWords, rules));
    else out.push(s.segment);
  }
  return out;
}

/** Turns a subtitle line into words with pinyin (tone marks) and highlight category. */
export function analyzeLine(line: string, categories: Category[] = activeCategories()): Word[] {
  const pieces = splitWords(line, categories);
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
