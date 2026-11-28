// Interface text in English and Mandarin (characters + pinyin).

export type UiLang = "en" | "zh";

interface Text {
  en: string;
  zh: string;
  py: string;
}

export const T = {
  appTitle: { en: "Watch & Learn Mandarin", zh: "看视频学中文", py: "kàn shìpín xué zhōngwén" },
  switchLang: { en: "中文", zh: "English", py: "" },
  videoLink: { en: "YouTube link", zh: "视频链接", py: "shìpín liànjiē" },
  loadVideo: { en: "Load video", zh: "打开视频", py: "dǎkāi shìpín" },
  subtitles: { en: "Subtitles", zh: "字幕", py: "zìmù" },
  openFile: { en: "Open .srt / .vtt file", zh: "打开字幕文件", py: "dǎkāi zìmù wénjiàn" },
  pasteHere: {
    en: "…or paste subtitles here (SRT, VTT, or text copied from YouTube's “Show transcript”)",
    zh: "……或者把字幕粘贴在这里",
    py: "…huòzhě bǎ zìmù zhāntiē zài zhèlǐ",
  },
  useText: { en: "Use this text", zh: "使用这段文字", py: "shǐyòng zhè duàn wénzì" },
  tryDemo: { en: "Try the demo", zh: "试一试", py: "shì yí shì" },
  setup: { en: "Video and subtitles", zh: "视频和字幕", py: "shìpín hé zìmù" },
  showPinyin: { en: "Pinyin", zh: "拼音", py: "pīnyīn" },
  showEnglish: { en: "English", zh: "英文", py: "yīngwén" },
  colors: { en: "Colors", zh: "颜色", py: "yánsè" },
  waiting: { en: "Press play — subtitles appear here.", zh: "请播放视频，字幕会在这里出现。", py: "qǐng bōfàng shìpín" },
  noSubs: { en: "No subtitles loaded yet.", zh: "还没有字幕。", py: "hái méiyǒu zìmù" },
  loaded: { en: "subtitle lines loaded", zh: "行字幕已加载", py: "háng zìmù yǐ jiāzài" },
  badLink: { en: "That doesn't look like a YouTube link.", zh: "这不是 YouTube 链接。", py: "zhè bú shì YouTube liànjiē" },
  noCues: {
    en: "No lines with times were found. Use an .srt/.vtt file or text with times (0:01, 0:04…).",
    zh: "没有找到带时间的字幕。",
    py: "méiyǒu zhǎodào dài shíjiān de zìmù",
  },
  noChinese: {
    en: "These subtitles have no Chinese text (they look English). Colors and pinyin need Chinese subtitles.",
    zh: "这些字幕里没有中文。",
    py: "zhèxiē zìmù lǐ méiyǒu zhōngwén",
  },
  helperIntro: {
    en: "Easiest way to get Chinese subtitles: drag this button to your bookmarks bar (once).",
    zh: "把这个按钮拖到书签栏（只需一次）。",
    py: "bǎ zhège ànniǔ tuō dào shūqiānlán (zhǐ xū yí cì)",
  },
  helperButton: { en: "字 Send to Mandarin app", zh: "字 发送到应用", py: "fāsòng dào yìngyòng" },
  helperStep1: {
    en: "On YouTube, open the video and turn on the Chinese subtitles (CC button, choose Chinese).",
    zh: "在 YouTube 打开视频，打开中文字幕。",
    py: "zài YouTube dǎkāi shìpín, dǎkāi zhōngwén zìmù",
  },
  helperStep2: {
    en: "Click the “字 Send to Mandarin app” bookmark.",
    zh: "点击书签“字 发送到应用”。",
    py: "diǎnjī shūqiān",
  },
  helperStep3: {
    en: "The app opens in a new tab with the video and subtitles ready. Press play.",
    zh: "应用会打开，视频和字幕都准备好了。",
    py: "yìngyòng huì dǎkāi, shìpín hé zìmù dōu zhǔnbèi hǎo le",
  },
  received: { en: "Chinese subtitles received from YouTube:", zh: "已收到中文字幕：", py: "yǐ shōudào zhōngwén zìmù" },
  embedBlocked: {
    en: "This video can't be played outside YouTube. Please try another video.",
    zh: "这个视频不能在这里播放，请换一个。",
    py: "zhège shìpín bù néng zài zhèlǐ bōfàng",
  },
  demoVideo: { en: "Demo — no video, just a clock", zh: "演示（没有视频）", py: "yǎnshì (méiyǒu shìpín)" },
  play: { en: "Play", zh: "播放", py: "bōfàng" },
  pause: { en: "Pause", zh: "暂停", py: "zàntíng" },
} satisfies Record<string, Text>;

export type TextKey = keyof typeof T;

/** Returns HTML for a label: plain English, or characters with pinyin underneath. */
export function label(key: TextKey, lang: UiLang): string {
  const t: Text = T[key];
  if (lang === "en" || !t.py) return escapeHtml(lang === "en" ? t.en : t.zh);
  return `<span class="zh-label">${escapeHtml(t.zh)}<small>${escapeHtml(t.py)}</small></span>`;
}

export function plain(key: TextKey, lang: UiLang): string {
  return lang === "en" ? T[key].en : T[key].zh;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
