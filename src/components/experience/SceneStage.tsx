import { useEffect, useState } from "react";
import type { SceneElement } from "@/data/experience";
import { assetUrl } from "@/lib/asset-url";

/** Slide canvas in PowerPoint coordinates (16:9 at 1600x900). */
export const STAGE_W = 1600;
export const STAGE_H = 900;

/** Points -> stage pixels (deck is 20in / 1440pt wide, mapped onto 1600px). */
const PT = STAGE_W / 1440;

function stageInsets() {
  const mobile = window.innerWidth < 720;
  return mobile
    ? { top: 18, right: 12, bottom: 148, left: 12 }
    : { top: 20, right: 92, bottom: 168, left: 92 };
}

function useStageScale() {
  const [scale, setScale] = useState(0.2);
  useEffect(() => {
    const fit = () => {
      const inset = stageInsets();
      const w = Math.max(160, window.innerWidth - inset.left - inset.right);
      const h = Math.max(120, window.innerHeight - inset.top - inset.bottom);
      setScale(Math.min(w / STAGE_W, h / STAGE_H));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
}

const INK = "#2c2420";
const READABLE_PINK = "#c2185b";

function channel(value: number) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return null;
  const r = channel(parseInt(raw.slice(0, 2), 16));
  const g = channel(parseInt(raw.slice(2, 4), 16));
  const b = channel(parseInt(raw.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string) {
  const left = luminance(a);
  const right = luminance(b);
  if (left == null || right == null) return 21;
  const lighter = Math.max(left, right);
  const darker = Math.min(left, right);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Photo and clip captions keep their authored colors. Other text must stay readable on the slide. */
function captionOnMedia(el: SceneElement, media: SceneElement[]) {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  return media.some((item) => {
    const photo = item.kind === "video" || /\.jpe?g(\?|$)/i.test(item.url ?? "");
    return photo && cx >= item.x && cx <= item.x + item.w && cy >= item.y && cy <= item.y + item.h;
  });
}

function readableColor(color: string, bg: string) {
  if (!color.startsWith("#") || contrastRatio(color, bg) >= 4.5) return color;
  const pink = color.toLowerCase() === "#ff66c4";
  const candidate = pink ? READABLE_PINK : (luminance(bg) ?? 1) > 0.45 ? INK : "#fff8ee";
  return contrastRatio(candidate, bg) >= 4.5
    ? candidate
    : (luminance(bg) ?? 1) > 0.45
      ? INK
      : "#fff8ee";
}

/** Outline keeps authored caption colors readable on photos and clips without touching the media. */
function captionShadow(color: string) {
  const light = (luminance(color.startsWith("#") ? color : "#000000") ?? 0) > 0.25;
  return light
    ? "0 0 1px #2c2420, 0 1px 2px rgba(44,36,32,0.95), 1px 1px 0 rgba(44,36,32,0.85), -1px -1px 0 rgba(44,36,32,0.85), 1px -1px 0 rgba(44,36,32,0.85), -1px 1px 0 rgba(44,36,32,0.85)"
    : "0 0 2px rgba(255,248,238,0.95), 0 1px 2px rgba(255,248,238,0.9)";
}

/** Foreground art that only just leaves the slide stays fully visible. Wide paper bleeds stay cropped to the slide. */
function foregroundBottomSpill(elements: SceneElement[]) {
  let extra = 0;
  for (const el of elements) {
    if (el.kind !== "image" && el.kind !== "video") continue;
    const overflow = el.y + el.h - STAGE_H;
    if (overflow > 0 && overflow < 80 && el.y >= 0 && el.x >= 0) extra = Math.max(extra, overflow);
  }
  return extra > 0 ? Math.ceil(extra) + 1 : 0;
}

function Media({ el, replayKey }: { el: SceneElement; replayKey: string }) {
  const [l = 0, t = 0, r = 0, b = 0] = el.crop ?? [];
  const inner = {
    position: "absolute" as const,
    left: `${l}%`,
    top: `${t}%`,
    width: `${100 - l - r}%`,
    height: `${100 - t - b}%`,
    objectFit: "fill" as const,
  };
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {el.kind === "video" ? (
        <video key={replayKey} src={assetUrl(el.url)} autoPlay muted loop playsInline style={inner} />
      ) : (
        <img key={replayKey} src={assetUrl(el.url)} alt="" draggable={false} style={inner} />
      )}
    </div>
  );
}

function ElementView({
  el,
  replayKey,
  bg,
  media,
}: {
  el: SceneElement;
  replayKey: string;
  bg: string;
  media: SceneElement[];
}) {
  const box: React.CSSProperties = {
    position: "absolute",
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    transform: el.rot ? `rotate(${el.rot}deg)` : undefined,
  };

  if (el.kind === "image" || el.kind === "video") {
    return (
      <div style={box}>
        <Media el={el} replayKey={replayKey} />
      </div>
    );
  }

  if (el.kind === "shape") {
    return <div style={{ ...box, background: el.fill }} />;
  }

  const justify = el.anchor === "ctr" ? "center" : el.anchor === "b" ? "flex-end" : "flex-start";
  return (
    <div style={{ ...box, display: "flex", flexDirection: "column", justifyContent: justify }}>
      {(el.paragraphs ?? []).map((p, pi) => (
        <p
          key={pi}
          style={{
            margin: 0,
            textAlign: p.align === "ctr" ? "center" : p.align === "r" ? "right" : "left",
            lineHeight: p.lineHeightPt ? `${p.lineHeightPt * PT}px` : 1.15,
          }}
        >
          {p.runs.map((run, ri) => (
            <span
              key={ri}
              style={{
                fontFamily: '"Caveat", "Segoe Script", cursive',
                fontSize: run.sz * PT,
                fontWeight: run.bold ? 700 : 500,
                color: captionOnMedia(el, media) ? run.color : readableColor(run.color, bg),
                textShadow: captionOnMedia(el, media) ? captionShadow(run.color) : undefined,
                whiteSpace: "pre-wrap",
              }}
            >
              {run.text}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

/** Pixel-faithful recreation of one deck slide, scaled to the viewport. Assets stay unaltered. */
export function SceneStage({
  elements,
  bg,
  sceneId,
}: {
  elements: SceneElement[];
  bg: string;
  sceneId: string;
}) {
  const scale = useStageScale();
  const bottomSpill = foregroundBottomSpill(elements);
  return (
    <div className="scrap-stage-shell scrap-desk">
      <div
        className="scrap-slide-frame"
        style={{ width: STAGE_W * scale, height: STAGE_H * scale }}
      >
        <div
          style={{
            width: STAGE_W,
            height: STAGE_H,
            position: "relative",
            background: bg,
            overflow: bottomSpill ? "visible" : "hidden",
            clipPath: bottomSpill ? `inset(0px 0px ${-bottomSpill}px 0px)` : undefined,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {elements.map((el, i) => (
            <ElementView
              key={`${sceneId}-${i}`}
              el={el}
              replayKey={`${sceneId}-${i}`}
              bg={bg}
              media={elements.filter((item) => item.kind === "image" || item.kind === "video")}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
