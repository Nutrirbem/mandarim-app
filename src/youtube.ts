// YouTube's official IFrame Player API: https://developers.google.com/youtube/iframe_api_reference

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** Gets the 11-character video id from any common YouTube link (or the id itself). */
export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let url: URL;
  try {
    url = new URL(s.startsWith("http") ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    id = url.searchParams.get("v");
    if (!id) {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
      id = m ? m[1] : null;
    }
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

let apiPromise: Promise<any> | null = null;

function loadApi(): Promise<any> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => reject(new Error("YT_API_FAILED"));
    document.head.appendChild(tag);
  });
  return apiPromise;
}

export interface VideoPlayer {
  getTime(): number;
  destroy(): void;
}

export async function createPlayer(
  container: HTMLElement,
  videoId: string,
  onError: (code: number) => void,
): Promise<VideoPlayer> {
  const YT = await loadApi();
  container.innerHTML = "";
  const target = document.createElement("div");
  container.appendChild(target);
  const player = new YT.Player(target, {
    videoId,
    width: "100%",
    height: "100%",
    playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
    events: { onError: (e: { data: number }) => onError(e.data) },
  });
  return {
    getTime: () => (typeof player.getCurrentTime === "function" ? player.getCurrentTime() || 0 : 0),
    destroy: () => player.destroy?.(),
  };
}
