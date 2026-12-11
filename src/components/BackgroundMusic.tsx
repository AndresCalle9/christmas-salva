"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const SRC = "/audio/villancico-salva.opus";
const VOLUME = 0.35;
const EXCLUDED_PREFIXES = ["/control"];
// Only these events count as a user activation that lets audio start
// (touchstart and touch pointerdown do not, notably on phones).
const UNLOCK_EVENTS = ["click", "touchend", "pointerup", "keydown"] as const;

// Lives in the root layout, so it keeps playing across route changes.
// Browsers block audible autoplay until the visitor interacts with the page,
// and things like opening the camera can pause it; whenever it is not playing
// we retry on the next tap, click or key press.
export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pathname = usePathname();
  const enabled = !EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!enabled) {
      audio.pause();
      return;
    }
    audio.volume = VOLUME;

    const opts = { capture: true } as const;
    const arm = () => UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, tryPlay, opts));
    const disarm = () => UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, tryPlay, opts));

    function tryPlay() {
      if (!audio!.paused) return disarm();
      audio!.play().then(disarm).catch(arm);
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") tryPlay();
    };

    audio.addEventListener("pause", arm);
    document.addEventListener("visibilitychange", onVisible);
    tryPlay();

    return () => {
      disarm();
      audio.removeEventListener("pause", arm);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);

  return <audio ref={audioRef} src={SRC} loop preload="auto" hidden />;
}
