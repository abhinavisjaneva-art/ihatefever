import { useEffect, useRef, useState } from "react";

const fmt = (s: number) => {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
};

/**
 * Simple (non-wavy) player for the closing message video.
 * Framed in the deck's own palette; supports a rotation for phone-shot clips.
 */
export function VideoPlayer({
  url,
  rotate = 0,
  onEnded,
}: {
  url: string;
  rotate?: number;
  onEnded: () => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [vol, setVol] = useState(1);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (el) el.volume = muted ? 0 : vol;
  }, [vol, muted]);

  const quarter = ((rotate % 360) + 360) % 360;
  const swapped = quarter === 90 || quarter === 270;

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

  const progress = dur ? (time / dur) * 100 : 0;

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="relative overflow-hidden rounded-[28px] border-[6px] border-[#FF66C4] bg-black shadow-[0_30px_90px_-30px_rgba(0,0,0,0.55)]">
        <div
          className="relative flex items-center justify-center overflow-hidden bg-black"
          style={{ width: swapped ? "44vh" : "78vh", height: "58vh" }}
        >
          <video
            ref={ref}
            src={url}
            autoPlay
            playsInline
            onEnded={onEnded}
            onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            style={{
              transform: `rotate(${quarter}deg)`,
              width: swapped ? "58vh" : "100%",
              height: swapped ? "44vh" : "100%",
              objectFit: "cover",
            }}
          />
        </div>
      </div>

      <div className="flex w-[min(560px,70vw)] items-center gap-4 rounded-full border border-[#FF66C4]/40 bg-white/70 px-5 py-2.5 backdrop-blur-md">
        <button onClick={toggle} aria-label={paused ? "Play" : "Pause"} className="text-[#FF66C4]">
          {paused ? (
            <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path d="M2 1.5 12.5 8 2 14.5z" /></svg>
          ) : (
            <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><rect x="2" y="1.5" width="3.5" height="13" rx="1" /><rect x="8.5" y="1.5" width="3.5" height="13" rx="1" /></svg>
          )}
        </button>

        <span className="w-10 text-right text-[0.7rem] tabular-nums text-black/50">{fmt(time)}</span>

        <div onClick={seek} className="relative h-4 flex-1 cursor-pointer">
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-black/15" />
          <div
            className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-[#FF66C4]"
            style={{ width: `${progress}%` }}
          />
        </div>

        <span className="w-10 text-[0.7rem] tabular-nums text-black/50">{fmt(dur)}</span>

        <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="text-[#FF66C4]">
          {muted ? (
            <svg width="18" height="16" viewBox="0 0 18 16" fill="currentColor"><path d="M1 5.5h3L8 2v12L4 10.5H1z" /><path d="M11.5 6 16 10.5M16 6l-4.5 4.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
          ) : (
            <svg width="18" height="16" viewBox="0 0 18 16" fill="currentColor"><path d="M1 5.5h3L8 2v12L4 10.5H1z" /><path d="M11 5.5a4 4 0 0 1 0 5M13.5 3.5a7 7 0 0 1 0 9" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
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
          className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-black/15 accent-[#FF66C4]"
        />
      </div>
    </div>
  );
}
