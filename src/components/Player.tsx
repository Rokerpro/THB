"use client";

import { type RefObject, useEffect, useEffectEvent, useRef } from "react";

export type YouTubePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  destroy(): void;
};

type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, number>;
      events: { onReady(event: { target: YouTubePlayer }): void; onError(): void };
    },
  ) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const ENDED = 0;

let api: Promise<YouTubeApi> | undefined;

function loadApi() {
  return (api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = undefined;
      script.remove();
      reject(new Error("The YouTube player did not load"));
    };
    document.head.append(script);
  }));
}

export default function Player({
  youtubeId,
  start,
  playerRef,
  onTick,
  onError,
}: {
  youtubeId: string;
  start: number;
  playerRef: RefObject<YouTubePlayer | null>; // Null until the player is ready.
  onTick: (from: number, to: number, ended: boolean) => void;
  onError: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(start);
  const tick = useEffectEvent(onTick);
  const fail = useEffectEvent(onError);

  // Next.js runs the cleanup when the user leaves the page and this again when they come back.
  useEffect(() => {
    let player: YouTubePlayer | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let gone = false;
    const target = document.createElement("div"); // The API replaces this element with its iframe.
    box.current!.append(target);

    loadApi().then(
      (YT) => {
        if (gone) return;
        player = new YT.Player(target, {
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: { start: Math.floor(last.current), rel: 0, playsinline: 1 },
          events: {
            onReady({ target: ready }) {
              if (gone) return;
              playerRef.current = ready;
              timer = setInterval(() => {
                // 0 until the video first plays, even if it will start later.
                const now = ready.getCurrentTime() || last.current;
                const from = last.current;
                last.current = now;
                tick(from, now, ready.getPlayerState() === ENDED);
              }, 250);
            },
            onError: () => fail(),
          },
        });
      },
      () => gone || fail(),
    );

    const container = box.current!;
    return () => {
      gone = true;
      clearInterval(timer);
      playerRef.current = null;
      player?.destroy();
      container.replaceChildren();
    };
  }, [youtubeId, playerRef]);

  return <div ref={box} className="aspect-video w-full border border-line bg-well" />;
}
