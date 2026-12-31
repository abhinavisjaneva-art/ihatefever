import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { assetUrl } from "@/lib/asset-url";
import { isSfxMuted, playSfx, setSfxMuted } from "@/lib/sfx";

type Props = {
  url: string;
  volume: number;
  loop: boolean;
  fadeInMs: number;
  playing: boolean;
  visible?: boolean;
  fadeOut?: boolean;
  fadeOutMs?: number;
};

const WAVE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="16" viewBox="0 0 80 16"><path d="M0 8 Q10 0 20 8 T40 8 T60 8 T80 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  );

/**
 * Mounted once for the whole experience. The audio element is never re-created,
 * so the soundtrack never restarts between scenes.
 */
export function Soundtrack({
  url,
  volume,
  loop,
  fadeInMs,
  playing,
  visible = true,
  fadeOut = false,
  fadeOutMs = 1200,
}: Props) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const started = useRef(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sfxMuted, setSfxMutedState] = useState(false);
  const [vol, setVol] = useState(volume);
  const [progress, setProgress] = useState(0);

  useEffect(() => setVol(volume), [volume]);
  useEffect(() => setSfxMutedState(isSfxMuted()), []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !url || !playing || started.current) return undefined;
    started.current = true;
    el.volume = 0;
    el.play().catch(() => undefined);
    const steps = 40;
    let i = 0;
    const id = setInterval(
      () => {
        i += 1;
        el.volume = Math.min(vol, (vol * i) / steps);
        if (i >= steps) clearInterval(id);
      },
      Math.max(20, fadeInMs / steps),
    );
    return () => clearInterval(id);
  }, [url, playing, vol, fadeInMs]);

  useEffect(() => {
    const el = ref.current;
    if (el && started.current) el.volume = vol;
  }, [vol]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.muted = muted;
  }, [muted]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !fadeOut) return undefined;
    const steps = 30;
    const from = el.volume;
    let i = 0;
    const id = setInterval(
      () => {
        i += 1;
        el.volume = Math.max(0, from * (1 - i / steps));
        if (i >= steps) {
          clearInterval(id);
          el.pause();
        }
      },
      Math.max(20, fadeOutMs / steps),
    );
    return () => clearInterval(id);
  }, [fadeOut, fadeOutMs]);

  if (!url) return null;

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => undefined);
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    el.currentTime = ((e.clientX - rect.left) / rect.width) * el.duration;
  };

  const showBar = playing && visible && !fadeOut;

  return (
    <>
      <audio
        ref={ref}
        src={assetUrl(url)}
        loop={loop}
        preload="auto"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setProgress((el.currentTime / el.duration) * 100);
        }}
      />
      <AnimatePresence>
        {showBar && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="scrap-player-dock"
          >
            <div className="scrap-player">
              <button
                onClick={toggle}
                aria-label={paused ? "Play music" : "Pause music"}
                className="text-[#2c2420]"
              >
                {paused ? (
                  <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor">
                    <path d="M2 1.5 12.5 8 2 14.5z" />
                  </svg>
                ) : (
                  <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor">
                    <rect x="2" y="1.5" width="3.5" height="13" rx="1" />
                    <rect x="8.5" y="1.5" width="3.5" height="13" rx="1" />
                  </svg>
                )}
              </button>

              <div
                onClick={seek}
                className="group relative h-4 flex-1 cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#2c2420]/20" />
                <div
                  className="absolute inset-y-0 left-0 overflow-hidden text-[#ff66c4]"
                  style={{ width: `${progress}%` }}
                >
                  <div
                    className={`h-full w-[200%] ${paused ? "" : "animate-[wave-slide_1.4s_linear_infinite]"}`}
                    style={{
                      backgroundImage: `url("${WAVE}")`,
                      backgroundRepeat: "repeat-x",
                      backgroundSize: "80px 16px",
                    }}
                  />
                </div>
              </div>

              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Unmute music" : "Mute music"}
                className="text-[#2c2420]"
              >
                {muted ? (
                  <svg width="18" height="16" viewBox="0 0 18 16" fill="currentColor">
                    <path d="M1 5.5h3L8 2v12L4 10.5H1z" />
                    <path
                      d="M11.5 6 16 10.5M16 6l-4.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg width="18" height="16" viewBox="0 0 18 16" fill="currentColor">
                    <path d="M1 5.5h3L8 2v12L4 10.5H1z" />
                    <path
                      d="M11 5.5a4 4 0 0 1 0 5M13.5 3.5a7 7 0 0 1 0 9"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : vol}
                onChange={(e) => {
                  setMuted(false);
                  setVol(Number(e.target.value));
                }}
                aria-label="Volume"
                className="hidden h-1 w-16 cursor-pointer appearance-none rounded-full bg-[#2c2420]/20 accent-[#ff66c4] sm:block"
              />

              <button
                onClick={() => {
                  const next = !sfxMuted;
                  if (next) {
                    playSfx("mute");
                    setSfxMuted(true);
                    setSfxMutedState(true);
                  } else {
                    setSfxMuted(false);
                    setSfxMutedState(false);
                    playSfx("mute");
                  }
                }}
                aria-label={sfxMuted ? "Unmute sound effects" : "Mute sound effects"}
                className="rounded-full border border-[#2c2420]/20 px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#2c2420]"
              >
                {sfxMuted ? "SFX off" : "SFX on"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
