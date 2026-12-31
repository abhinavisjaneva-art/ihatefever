import { assetUrl } from "@/lib/asset-url";

export type SfxName = "begin" | "page" | "hover" | "no" | "yes" | "mute";

const SFX: Record<SfxName, { src: string; volume: number }> = {
  begin: { src: "/sfx/begin.wav", volume: 0.18 },
  page: { src: "/sfx/page.wav", volume: 0.16 },
  hover: { src: "/sfx/hover.wav", volume: 0.08 },
  no: { src: "/sfx/no.wav", volume: 0.14 },
  yes: { src: "/sfx/yes.wav", volume: 0.2 },
  mute: { src: "/sfx/mute.wav", volume: 0.12 },
};

const MUTE_KEY = "exp_sfx_muted";

let unlocked = false;
let muted = false;
let reducedMotion = false;
const pool = new Map<SfxName, HTMLAudioElement>();

function readMuted() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(MUTE_KEY) === "1";
}

export function isSfxMuted() {
  return muted;
}

export function setSfxMuted(next: boolean) {
  muted = next;
  if (typeof window !== "undefined") localStorage.setItem(MUTE_KEY, next ? "1" : "0");
}

export function preloadSfx() {
  if (typeof window === "undefined") return;
  muted = readMuted();
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  (Object.keys(SFX) as SfxName[]).forEach((name) => {
    if (pool.has(name)) return;
    const audio = new Audio(assetUrl(SFX[name].src));
    audio.preload = "auto";
    audio.volume = SFX[name].volume;
    pool.set(name, audio);
    void audio.load();
  });
}

/** Call from the first real user gesture. Nothing plays before this. */
export function unlockSfx() {
  unlocked = true;
  preloadSfx();
}

export function playSfx(name: SfxName) {
  if (!unlocked || muted) return;
  if (name === "hover" && reducedMotion) return;
  const spec = SFX[name];
  const base = pool.get(name);
  const node = base ? (base.cloneNode(true) as HTMLAudioElement) : new Audio(assetUrl(spec.src));
  node.volume = spec.volume;
  void node.play().catch(() => undefined);
}
