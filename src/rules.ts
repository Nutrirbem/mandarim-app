import pronouns from "../rules/pronouns.json";
import toBe from "../rules/to-be.json";
import timeMarkers from "../rules/time-markers.json";
import negations from "../rules/negations.json";
import segmentation from "../rules/segmentation.json";

export interface RuleWord {
  word: string;
  en: string;
  tense?: string;
}

export interface Category {
  id: string;
  enabled: boolean;
  color: string;
  colorDark: string;
  label: { en: string; zh: string; pinyin: string };
  words: RuleWord[];
}

export interface SegmentationRules {
  splitWords: Record<string, string[]>;
  splitPrefixes: string[];
  splitRemainders: string[];
  keepTogether: string[];
}

export const ALL_CATEGORIES: Category[] = [pronouns, toBe, timeMarkers, negations] as Category[];
export const SEGMENTATION: SegmentationRules = segmentation;

/** Only the categories switched on ("enabled": true) in the JSON files. */
export function activeCategories(all: Category[] = ALL_CATEGORIES): Category[] {
  return all.filter((c) => c.enabled);
}
