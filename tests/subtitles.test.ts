import { describe, expect, it } from "vitest";
import { countChinese, findCueIndex, parseSubtitles, parseTimestamp } from "../src/subtitles";

describe("timestamps", () => {
  it("reads SRT, VTT and transcript formats", () => {
    expect(parseTimestamp("00:01:02,500")).toBeCloseTo(62.5);
    expect(parseTimestamp("01:02.250")).toBeCloseTo(62.25);
    expect(parseTimestamp("1:02")).toBe(62);
    expect(parseTimestamp("1:00:00")).toBe(3600);
  });
});

describe("parseSubtitles", () => {
  it("reads an SRT file with Chinese and English lines", () => {
    const srt = `1
00:00:01,000 --> 00:00:03,500
我是学生。
I am a student.

2
00:00:04,000 --> 00:00:06,000
你呢？
`;
    const cues = parseSubtitles(srt);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toEqual({ start: 1, end: 3.5, zh: "我是学生。", en: "I am a student." });
    expect(cues[1].zh).toBe("你呢？");
    expect(cues[1].en).toBe("");
  });

  it("reads a WebVTT file and removes formatting tags", () => {
    const vtt = `WEBVTT

00:01.000 --> 00:02.000 align:start
<c>他是老师</c>

00:02.500 --> 00:04.000
她不是医生
`;
    const cues = parseSubtitles(vtt);
    expect(cues.map((c) => c.zh)).toEqual(["他是老师", "她不是医生"]);
    expect(cues[0].start).toBe(1);
  });

  it("reads text copied from YouTube's transcript panel", () => {
    const text = `0:01
我们是朋友
0:04
你好吗？
1:10 我很好`;
    const cues = parseSubtitles(text);
    expect(cues.map((c) => [c.start, c.end, c.zh])).toEqual([
      [1, 4, "我们是朋友"],
      [4, 70, "你好吗？"],
      [70, 75, "我很好"],
    ]);
  });

  it("ignores screen-reader time text from the transcript panel", () => {
    const cues = parseSubtitles("0:01\n1 second\n我是学生\n0:05\n5 seconds\n你呢");
    expect(cues.map((c) => c.zh)).toEqual(["我是学生", "你呢"]);
  });

  it("ignores Portuguese screen-reader text like '1 minuto e 21 segundos'", () => {
    const cues = parseSubtitles("1:21\n1 minuto e 21 segundos\n我是学生\n7:00\n7 minutos\n你呢");
    expect(cues.map((c) => [c.zh, c.en])).toEqual([["我是学生", ""], ["你呢", ""]]);
  });

  it("complains when there is nothing with times", () => {
    expect(() => parseSubtitles("我是学生")).toThrow("NO_CUES");
  });
});

describe("countChinese", () => {
  it("tells English-only subtitles apart", () => {
    expect(countChinese(parseSubtitles("0:01\nHello\n0:03\nBye"))).toBe(0);
    expect(countChinese(parseSubtitles("0:01\n你好\n0:03\nBye"))).toBe(1);
  });
});

describe("findCueIndex", () => {
  const cues = parseSubtitles("0:01\n一\n0:03\n二\n0:10\n三");
  it("finds the line being spoken", () => {
    expect(findCueIndex(cues, 0.5)).toBe(-1);
    expect(findCueIndex(cues, 1)).toBe(0);
    expect(findCueIndex(cues, 2.99)).toBe(0);
    expect(findCueIndex(cues, 3)).toBe(1);
    expect(findCueIndex(cues, 12)).toBe(2);
    expect(findCueIndex(cues, 16)).toBe(-1);
  });
});
