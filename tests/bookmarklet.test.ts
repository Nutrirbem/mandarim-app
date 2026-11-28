import { describe, expect, it } from "vitest";
import { buildBookmarklet, json3ToSrt } from "../src/bookmarklet";
import { parseSubtitles } from "../src/subtitles";

const sample = {
  events: [
    { tStartMs: 0, dDurationMs: 81000 }, // window event without text
    { tStartMs: 81240, dDurationMs: 2100, segs: [{ utf8: "你怎么在这儿睡觉" }] },
    { tStartMs: 83400, dDurationMs: 1500, segs: [{ utf8: "\n" }] },
    { tStartMs: 3723500, dDurationMs: 1000, segs: [{ utf8: "我们" }, { utf8: "是朋友" }] },
  ],
};

describe("json3ToSrt", () => {
  it("turns YouTube's subtitle data into SRT the app can read", () => {
    const srt = json3ToSrt(sample);
    expect(srt).toContain("00:01:21,240 --> 00:01:23,340");
    expect(srt).toContain("01:02:03,500 --> 01:02:04,500");
    const cues = parseSubtitles(srt);
    expect(cues.map((c) => c.zh)).toEqual(["你怎么在这儿睡觉", "我们是朋友"]);
    expect(cues[0].start).toBeCloseTo(81.24);
  });
});

describe("buildBookmarklet", () => {
  it("produces valid JavaScript", () => {
    const href = buildBookmarklet("https://nutrirbem.github.io/mandarim-app/");
    expect(href.startsWith("javascript:")).toBe(true);
    const code = decodeURIComponent(href.slice("javascript:".length));
    expect(() => new Function(code)).not.toThrow();
    expect(code).toContain("https://nutrirbem.github.io");
  });
});
