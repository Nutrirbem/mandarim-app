// The "favorites button" (bookmarklet). The user clicks it on a YouTube video page after turning on
// the Chinese subtitles (CC). It runs in the user's own browser, reads the Chinese subtitle file the
// YouTube player already downloaded, and sends it to this app in a new tab.

export interface Json3 {
  events?: { tStartMs?: number; dDurationMs?: number; segs?: { utf8?: string }[] }[];
}

/** YouTube's subtitle format (json3) -> SRT text. Must stay self-contained: it is copied into the bookmarklet. */
export function json3ToSrt(data: Json3): string {
  const pad = (n: number, w: number) => String(Math.floor(n)).padStart(w, "0");
  const ts = (ms: number) =>
    `${pad(ms / 3600000, 2)}:${pad((ms / 60000) % 60, 2)}:${pad((ms / 1000) % 60, 2)},${pad(ms % 1000, 3)}`;
  const blocks: string[] = [];
  for (const ev of data.events || []) {
    if (!ev.segs) continue;
    const text = ev.segs
      .map((s) => s.utf8 || "")
      .join("")
      .replace(/\n+/g, " ")
      .trim();
    if (!text) continue;
    const start = ev.tStartMs || 0;
    const end = start + (ev.dDurationMs || 2000);
    blocks.push(`${blocks.length + 1}\n${ts(start)} --> ${ts(end)}\n${text}\n`);
  }
  return blocks.join("\n");
}

/** Builds the bookmarklet code ("javascript:..." link) that sends subtitles to the app at appUrl. */
export function buildBookmarklet(appUrl: string): string {
  const code = `(async()=>{
const toSrt=${json3ToSrt.toString()};
if(!/youtube\\.com$/.test(location.hostname)){alert("Open a YouTube video first. / Abra um vídeo do YouTube primeiro.");return;}
const vid=new URLSearchParams(location.search).get("v");
const urls=performance.getEntriesByType("resource").map(e=>e.name).filter(n=>n.includes("/api/timedtext")&&/[?&]lang=zh/.test(n)&&!/[?&]tlang=/.test(n));
if(!vid||!urls.length){alert("Turn on the Chinese subtitles (CC) in the player, wait 2 seconds, then click again.\\n\\nLigue a legenda em chinês (CC) no player, espere 2 segundos e clique de novo.");return;}
const win=window.open(${JSON.stringify(appUrl)}+"?v="+vid+"#import","_blank");
const u=new URL(urls[urls.length-1]);u.searchParams.set("fmt","json3");
let srt="";try{const r=await fetch(u.toString(),{credentials:"include"});srt=toSrt(await r.json());}catch(e){}
if(!srt){alert("Could not read the subtitles. Reload the page, turn on Chinese CC and try again.\\n\\nNão consegui ler a legenda. Recarregue a página, ligue a legenda em chinês e tente de novo.");return;}
let tries=0;const t=setInterval(()=>{tries++;try{win&&win.postMessage({type:"mandarim-subs",videoId:vid,text:srt},${JSON.stringify(new URL(appUrl).origin)});}catch(e){}if(tries>40)clearInterval(t);},500);
window.addEventListener("message",e=>{if(e.data==="mandarim-ok")clearInterval(t);});
})()`;
  return "javascript:" + encodeURIComponent(code.replace(/\n/g, ""));
}
