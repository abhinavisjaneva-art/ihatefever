import { useEffect, useState } from "react";
import type { SceneElement } from "@/data/experience";

/** Slide canvas in PowerPoint coordinates (16:9 at 1600x900). */
export const STAGE_W = 1600;
export const STAGE_H = 900;

/** Points -> stage pixels (deck is 20in / 1440pt wide, mapped onto 1600px). */
const PT = STAGE_W / 1440;

function useStageScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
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
        <video key={replayKey} src={el.url} autoPlay muted loop playsInline style={inner} />
      ) : (
        <img key={replayKey} src={el.url} alt="" draggable={false} style={inner} />
      )}
    </div>
  );
}

function ElementView({ el, replayKey }: { el: SceneElement; replayKey: string }) {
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
                color: run.color,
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

/** Pixel-faithful recreation of one deck slide, scaled to the viewport. */
export function SceneStage({ elements, bg, sceneId }: { elements: SceneElement[]; bg: string; sceneId: string }) {
  const scale = useStageScale();
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden" style={{ background: bg }}>
      <div
        style={{
          width: STAGE_W,
          height: STAGE_H,
          position: "relative",
          background: bg,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          flex: "0 0 auto",
        }}
      >
        {elements.map((el, i) => (
          <ElementView key={`${sceneId}-${i}`} el={el} replayKey={`${sceneId}-${i}`} />
        ))}
      </div>
    </div>
  );
}
