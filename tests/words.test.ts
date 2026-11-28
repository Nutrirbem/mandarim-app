import { describe, expect, it } from "vitest";
import { analyzeLine, splitWords } from "../src/words";
import { ALL_CATEGORIES } from "../src/rules";

const chineseWords = (line: string) => splitWords(line).filter((w) => /\p{Script=Han}/u.test(w));

describe("segmentation (words, not single characters)", () => {
  it("keeps multi-character words together", () => {
    expect(chineseWords("我们是学生。")).toEqual(["我们", "是", "学生"]);
    expect(chineseWords("我喜欢学习汉语")).toEqual(["我", "喜欢", "学习", "汉语"]);
  });

  it("splits a pronoun glued to the next word", () => {
    expect(chineseWords("你是吗")).toContain("你");
    expect(chineseWords("它是我的猫")).toEqual(["它", "是", "我", "的", "猫"]);
    expect(chineseWords("我不是中国人")).toEqual(["我", "不是", "中国人"]);
  });

  it("splits 是 off words like 都是 and 也是", () => {
    expect(chineseWords("她们都是医生")).toEqual(["她们", "都", "是", "医生"]);
    expect(chineseWords("我也是")).toEqual(["我", "也", "是"]);
  });

  it("does not break real words like 你好", () => {
    expect(chineseWords("你好")).toEqual(["你好"]);
  });
});

describe("pinyin", () => {
  it("uses tone marks, never numbers", () => {
    const words = analyzeLine("我们是学生");
    expect(words.map((w) => w.pinyin)).toEqual(["wǒmen", "shì", "xuéshēng"]);
    for (const w of words) expect(w.pinyin).not.toMatch(/\d/);
  });

  it("uses context for characters with two readings", () => {
    expect(analyzeLine("他睡着了").map((w) => w.pinyin).join(" ")).toContain("zháo");
  });

  it("leaves punctuation and latin text without pinyin", () => {
    const words = analyzeLine("你好！OK");
    expect(words.map((w) => [w.text, w.pinyin])).toEqual([
      ["你好", "nǐhǎo"],
      ["！", ""],
      ["OK", ""],
    ]);
  });
});

describe("highlighting", () => {
  it("marks pronouns and 是 / 不是", () => {
    const words = analyzeLine("他们不是老师，我是。");
    const marked = words.filter((w) => w.category).map((w) => [w.text, w.category]);
    expect(marked).toEqual([
      ["他们", "pronoun"],
      ["不是", "toBe"],
      ["我", "pronoun"],
      ["是", "toBe"],
    ]);
  });

  it("does not mark words that only contain a pronoun", () => {
    const words = analyzeLine("你好");
    expect(words[0].category).toBeNull();
  });

  it("follows the JSON categories passed in", () => {
    const time = ALL_CATEGORIES.find((c) => c.id === "time")!;
    const words = analyzeLine("她们在吃饭了", [{ ...time, enabled: true }]);
    expect(words.find((w) => w.text === "了")?.category).toBe("time");
  });
});
