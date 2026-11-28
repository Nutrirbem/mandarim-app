import "./style.css";
import { activeCategories } from "./rules";
import { countChinese, findCueIndex, parseSubtitles, type Cue } from "./subtitles";
import { analyzeLine, type Word } from "./words";
import { escapeHtml, label, plain, type TextKey, type UiLang } from "./i18n";
import { createPlayer, extractVideoId, type VideoPlayer } from "./youtube";
import { DEMO_LENGTH, DEMO_SUBTITLES } from "./demo";
import { buildBookmarklet } from "./bookmarklet";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// ---------- small helpers for saving settings in the browser ----------
const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(`mandarim:${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(`mandarim:${key}`, value);
    } catch {
      /* private mode: ignore */
    }
  },
};

// ---------- state ----------
let lang: UiLang = store.get("lang") === "zh" ? "zh" : "en";
let cues: Cue[] = [];
let analyzed = new Map<number, Word[]>();
let currentIndex = -2;
let clock: { getTime(): number } | null = null;
let player: VideoPlayer | null = null;
let lastStatus: { key: TextKey; extra?: string } | null = null;

// Demo clock (no video).
let demo = { running: false, startedAt: 0, offset: 0 };
const demoTime = () =>
  demo.running ? demo.offset + (performance.now() - demo.startedAt) / 1000 : demo.offset;

const categoryColors = new Map(activeCategories().map((c) => [c.id, c]));

// ---------- interface language ----------
function applyLang() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((el) => {
    el.innerHTML = label(el.dataset.t as TextKey, lang);
  });
  $("langBtn").textContent = plain("switchLang", lang);
  ($("pasteBox") as HTMLTextAreaElement).placeholder = plain("pasteHere", lang);
  renderLegend();
  renderDemoButton();
  if (lastStatus) setStatus(lastStatus.key, lastStatus.extra);
  if (cues.length === 0) showMessage("noSubs");
  else if (countChinese(cues) === 0) showMessage("noChinese");
}

function setStatus(key: TextKey, extra = "") {
  lastStatus = { key, extra };
  $("status").innerHTML = (extra ? escapeHtml(extra) + " " : "") + label(key, lang);
}

// ---------- legend ----------
function renderLegend() {
  $("legend").innerHTML =
    `<span class="legend-title">${label("colors", lang)}</span>` +
    activeCategories()
      .map((c) => {
        const name =
          lang === "en"
            ? escapeHtml(c.label.en)
            : `<span class="zh-label">${escapeHtml(c.label.zh)}<small>${escapeHtml(c.label.pinyin)}</small></span>`;
        const sample = c.words.slice(0, 3).map((w) => w.word).join(" ");
        return `<span class="chip" style="--c:${c.color};--cd:${c.colorDark}"><b>${escapeHtml(sample)}</b>${name}</span>`;
      })
      .join("");
}

// ---------- subtitle line ----------
function showMessage(key: TextKey) {
  $("line").innerHTML = `<span class="hint">${label(key, lang)}</span>`;
  $("english").textContent = "";
}

function wordsFor(index: number): Word[] {
  let w = analyzed.get(index);
  if (!w) {
    w = analyzeLine(cues[index].zh);
    analyzed.set(index, w);
  }
  return w;
}

function renderLine(index: number) {
  if (index < 0) {
    $("line").innerHTML = "";
    $("english").textContent = "";
    return;
  }
  const html = wordsFor(index)
    .map((w) => {
      if (!w.isChinese) return `<span class="punct">${escapeHtml(w.text)}</span>`;
      const cat = w.category ? categoryColors.get(w.category) : undefined;
      const style = cat ? ` style="--c:${cat.color};--cd:${cat.colorDark}"` : "";
      const cls = cat ? `word hl hl-${cat.id}` : "word";
      const title = w.meaning ? ` title="${escapeHtml(w.meaning)}"` : "";
      return `<span class="${cls}"${style}${title}><span class="py">${escapeHtml(w.pinyin)}</span><span class="hz">${escapeHtml(w.text)}</span></span>`;
    })
    .join("");
  $("line").innerHTML = html;
  $("english").textContent = cues[index].en;
}

// The heartbeat: 10 times per second, ask the player for the time and show the matching line.
function tick() {
  if (!clock || cues.length === 0 || countChinese(cues) === 0) return;
  const t = clock.getTime();
  const idx = findCueIndex(cues, t);
  if (idx !== currentIndex) {
    currentIndex = idx;
    renderLine(idx);
  }
  if (clock === demoClock) {
    $("demoTime").textContent = `${t.toFixed(1)} s`;
    if (t > DEMO_LENGTH) stopDemo(true);
  }
}
setInterval(tick, 100);

// ---------- loading subtitles ----------
function useSubtitles(text: string, save = true): boolean {
  try {
    cues = parseSubtitles(text);
  } catch {
    setStatus("noCues");
    return false;
  }
  analyzed = new Map();
  currentIndex = -2;
  if (save) store.set("subs", text);
  if (countChinese(cues) === 0) {
    setStatus("noChinese");
    showMessage("noChinese");
  } else {
    setStatus("loaded", String(cues.length));
    showMessage("waiting");
  }
  return true;
}

$("fileInput").addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) useSubtitles(await file.text());
});

$("pasteBtn").addEventListener("click", () => {
  useSubtitles(($("pasteBox") as HTMLTextAreaElement).value);
});

// ---------- video ----------
async function loadVideo(id: string) {
  stopDemo(false);
  $("demoBar").hidden = true;
  store.set("video", id);
  player?.destroy();
  try {
    player = await createPlayer($("video"), id, (code) => {
      if (code === 101 || code === 150 || code === 152 || code === 153) setStatus("embedBlocked");
    });
    clock = player;
    currentIndex = -2;
  } catch {
    setStatus("embedBlocked");
  }
}

$("loadBtn").addEventListener("click", () => {
  const id = extractVideoId(($("urlInput") as HTMLInputElement).value);
  if (!id) return setStatus("badLink");
  loadVideo(id);
});

// ---------- demo (no video) ----------
const demoClock = { getTime: demoTime };

function renderDemoButton() {
  $("demoPlay").innerHTML = label(demo.running ? "pause" : "play", lang);
}

function stopDemo(reset: boolean) {
  demo = { running: false, startedAt: 0, offset: reset ? 0 : demoTime() };
  renderDemoButton();
}

$("demoBtn").addEventListener("click", () => {
  player?.destroy();
  player = null;
  $("video").innerHTML = `<div class="video-empty">${label("demoVideo", lang)}</div>`;
  $("demoBar").hidden = false;
  useSubtitles(DEMO_SUBTITLES, false);
  clock = demoClock;
  demo = { running: true, startedAt: performance.now(), offset: 0 };
  renderDemoButton();
  ($("setup") as HTMLDetailsElement).open = false;
});

$("demoPlay").addEventListener("click", () => {
  if (demo.running) stopDemo(false);
  else {
    demo = { running: true, startedAt: performance.now(), offset: demo.offset };
    renderDemoButton();
  }
});

// ---------- toggles ----------
function bindToggle(id: string, cls: string) {
  const box = $(id) as HTMLInputElement;
  box.checked = store.get(id) !== "off";
  const apply = () => {
    document.body.classList.toggle(cls, !box.checked);
    store.set(id, box.checked ? "on" : "off");
  };
  box.addEventListener("change", apply);
  apply();
}
bindToggle("pinyinToggle", "hide-pinyin");
bindToggle("englishToggle", "hide-english");

$("langBtn").addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  store.set("lang", lang);
  applyLang();
});

// ---------- favorites button (bookmarklet) ----------
const appUrl = window.location.origin + window.location.pathname;
($("bookmarklet") as HTMLAnchorElement).href = buildBookmarklet(appUrl);
$("bookmarklet").addEventListener("click", (e) => e.preventDefault()); // it only works from the bookmarks bar

// Subtitles sent by the bookmarklet from a YouTube tab.
window.addEventListener("message", (e: MessageEvent) => {
  if (!/^https:\/\/(www\.|m\.)?youtube\.com$/.test(e.origin)) return;
  const d = e.data as { type?: string; videoId?: string; text?: string };
  if (d?.type !== "mandarim-subs" || typeof d.text !== "string" || typeof d.videoId !== "string") return;
  (e.source as Window | null)?.postMessage("mandarim-ok", e.origin);
  const id = extractVideoId(d.videoId);
  if (!id || !useSubtitles(d.text)) return;
  if (cues.length && countChinese(cues) > 0) setStatus("received", String(cues.length));
  ($("urlInput") as HTMLInputElement).value = `https://www.youtube.com/watch?v=${id}`;
  if (store.get("video") !== id || !player) loadVideo(id);
  ($("setup") as HTMLDetailsElement).open = false;
});

// ---------- start ----------
applyLang();
const savedSubs = store.get("subs");
if (savedSubs) useSubtitles(savedSubs, false);
const linkVideo = extractVideoId(new URLSearchParams(window.location.search).get("v") ?? "");
const savedVideo = linkVideo ?? store.get("video");
if (savedVideo) {
  ($("urlInput") as HTMLInputElement).value = `https://www.youtube.com/watch?v=${savedVideo}`;
  loadVideo(savedVideo);
}
