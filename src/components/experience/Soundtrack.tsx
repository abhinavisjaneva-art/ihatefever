import { useEffect, useRef } from "react";

type Props = { url: string; volume: number; loop: boolean; fadeInMs: number; playing: boolean };

/**
 * Mounted once for the whole experience. The audio element is never re-created,
 * so the soundtrack never restarts between scenes.
 */
export function Soundtrack({ url, volume, loop, fadeInMs, playing }: Props) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !url || !playing || started.current) return;
    started.current = true;
    el.volume = 0;
    el.play().catch(() => undefined);
    const steps = 40;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      el.volume = Math.min(volume, (volume * i) / steps);
      if (i >= steps) clearInterval(id);
    }, Math.max(20, fadeInMs / steps));
    return () => clearInterval(id);
  }, [url, playing, volume, fadeInMs]);

  useEffect(() => {
    const el = ref.current;
    if (el && started.current) el.volume = volume;
  }, [volume]);

  if (!url) return null;
  return <audio ref={ref} src={url} loop={loop} preload="auto" />;
}
