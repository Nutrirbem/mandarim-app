// Reads subtitles from .srt, .vtt, or text copied from YouTube's "Show transcript" panel.

export interface Cue {
  start: number; // seconds
  end: number; // seconds
  zh: string; // Chinese text
  en: string; // translation (lines without Chinese characters), may be empty
}

const HAN = /\p{Script=Han}/u;

export function hasChinese(text: string): boolean {
  return HAN.test(text);
}

/** "00:01:02,500", "01:02.5", "1:02" -> seconds */
export function parseTimestamp(raw: string): number {
  const parts = raw.trim().replace(",", ".").split(":");
  let seconds = 0;
  for (const p of parts) seconds = seconds * 60 + parseFloat(p);
  return seconds;
}

function splitText(lines: string[]): { zh: string; en: string } {
  const clean = lines
    .map((l) => l.replace(/<[^>]+>/g, "").replace(/\{\\[^}]*\}/g, "").trim())
    .filter((l) => l.length > 0);
  const zh = clean.filter(hasChinese).join(" ");
  const en = clean.filter((l) => !hasChinese(l)).join(" ");
  return { zh, en };
}

const ARROW_LINE = /^\s*((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)/;

/** SRT and WebVTT (both use "start --> end" lines). */
export function parseTimedBlocks(text: string): Cue[] {
  const lines = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const cues: Cue[] = [];
  let i = 0;
  while (i < lines.length) {
    const m = ARROW_LINE.exec(lines[i]);
    if (!m) {
      i++;
      continue;
    }
    const start = parseTimestamp(m[1]);
    const end = parseTimestamp(m[2]);
    i++;
    const body: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !ARROW_LINE.test(lines[i])) {
      body.push(lines[i]);
      i++;
    }
    // In SRT the next block starts with a number line; drop it if we swallowed it.
    if (body.length > 0 && ARROW_LINE.test(lines[i] ?? "") && /^\d+$/.test(body[body.length - 1].trim())) {
      body.pop();
    }
    const { zh, en } = splitText(body);
    if (zh || en) cues.push({ start, end, zh, en });
  }
  return cues;
}

// YouTube's transcript sometimes adds screen-reader text like "1 second" or "2 minutes, 5 seconds".
const UNIT = String.raw`(?:seconds?|minutes?|hours?|segundos?|minutos?|horas?|秒|分钟|小时)`;
const SPOKEN_TIME = new RegExp(String.raw`^\s*\d+\s*${UNIT}(?:\s*(?:,|and|e|y)?\s*\d+\s*${UNIT})*\s*$`, "i");

const TS_ONLY = /^\s*((?:\d+:)?\d{1,2}:\d{2})\s*$/;
const TS_PREFIX = /^\s*((?:\d+:)?\d{1,2}:\d{2})\s+(.+)$/;

/**
 * Text copied from YouTube's transcript panel, e.g.
 *   0:01
 *   我是学生
 *   0:04
 *   你呢？
 * or one line per cue: "0:01 我是学生".
 */
export function parseTranscript(text: string): Cue[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const raw: { start: number; lines: string[] }[] = [];
  for (const line of lines) {
    const only = TS_ONLY.exec(line);
    const prefix = TS_PREFIX.exec(line);
    if (only) raw.push({ start: parseTimestamp(only[1]), lines: [] });
    else if (prefix) raw.push({ start: parseTimestamp(prefix[1]), lines: [prefix[2]] });
    else if (raw.length > 0 && line.trim() && !SPOKEN_TIME.test(line)) raw[raw.length - 1].lines.push(line);
  }
  const cues: Cue[] = [];
  raw.forEach((r, idx) => {
    const next = raw[idx + 1];
    const end = next ? next.start : r.start + 5;
    const { zh, en } = splitText(r.lines);
    if (zh || en) cues.push({ start: r.start, end, zh, en });
  });
  return cues;
}

/** How many lines have Chinese text (0 means the user loaded e.g. English subtitles by mistake). */
export function countChinese(cues: Cue[]): number {
  return cues.filter((c) => c.zh.length > 0).length;
}

/** Detects the format and parses. Throws a friendly error code if nothing is found. */
export function parseSubtitles(text: string): Cue[] {
  const cues = text.includes("-->") ? parseTimedBlocks(text) : parseTranscript(text);
  if (cues.length === 0) throw new Error("NO_CUES");
  return cues.sort((a, b) => a.start - b.start);
}

/** Index of the cue being spoken at time t, or -1 (binary search: fast even for long videos). */
export function findCueIndex(cues: Cue[], t: number): number {
  let lo = 0;
  let hi = cues.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found >= 0 && t < cues[found].end) return found;
  return -1;
}
