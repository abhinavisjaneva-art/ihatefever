import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useExperience, track } from "@/lib/experience-store";
import { SceneView } from "@/components/experience/SceneView";
import { Proposal, Ending } from "@/components/experience/Proposal";
import { Soundtrack } from "@/components/experience/Soundtrack";
import { useAutoHideCursor } from "@/hooks/use-experience-ui";
import { assetUrl } from "@/lib/asset-url";
import { playSfx, preloadSfx, unlockSfx } from "@/lib/sfx";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hey you — an experience" },
      {
        name: "description",
        content: "A quiet, handmade experience made for one person. Best with the volume on.",
      },
      { property: "og:title", content: "Hey you — an experience" },
      { property: "og:description", content: "A quiet, handmade experience made for one person." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    preview: search["preview"] === "draft" ? ("draft" as const) : undefined,
  }),
  component: ExperiencePage,
});

type Phase = "opening" | "scenes" | "proposal" | "ending";

/** Closing YES video is retired. Published settings.yes.videoUrl must never render. */
const CLOSING_VIDEO_ENABLED = false;

function openingLines(lines: string[]) {
  return lines.filter((line) => !/laptop|larger screen/i.test(line));
}

function ExperiencePage() {
  const { preview } = useSearch({ from: "/" });
  const { data } = useExperience(preview === "draft" ? "draft" : "published");
  const cursorHidden = useAutoHideCursor(3000);

  const [phase, setPhase] = useState<Phase>("opening");
  const [index, setIndex] = useState(0);
  useEffect(() => {
    void track("visit");
    preloadSfx();
  }, []);

  const scenes = useMemo(() => (data?.scenes ?? []).filter((s) => !s.hidden), [data]);
  const settings = data?.settings;
  const fadeMs = settings?.timing.fadeMs ?? 300;
  const scene = scenes[index];

  const next = useCallback(() => {
    if (phase !== "scenes") return;
    playSfx("page");
    setIndex((i) => {
      if (i >= scenes.length - 1) {
        setPhase("proposal");
        return i;
      }
      return i + 1;
    });
  }, [phase, scenes.length]);

  const prev = useCallback(() => {
    if (phase !== "scenes") return;
    playSfx("page");
    setIndex((i) => Math.max(0, i - 1));
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      }
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  useEffect(() => {
    [index + 1, index + 2].forEach((i) => {
      const m = scenes[i]?.media;
      if (m?.type === "image") {
        const img = new Image();
        img.src = assetUrl(m.url);
      }
    });
  }, [index, scenes]);

  if (!settings) return <div className="min-h-screen bg-background" />;

  // Hard guard: even if published data still has a YES video URL, never enter a video phase.
  const yesVideoUrl =
    CLOSING_VIDEO_ENABLED && settings && "yes" in settings
      ? String((settings as { yes?: { videoUrl?: string } }).yes?.videoUrl ?? "")
      : "";

  return (
    <main
      className={`relative min-h-screen overflow-hidden bg-background ${cursorHidden && phase !== "opening" ? "cursor-none" : ""}`}
    >
      <Soundtrack
        url={settings.music.url}
        volume={settings.music.volume}
        loop={settings.music.loop}
        fadeInMs={settings.music.fadeInMs}
        playing={phase !== "opening"}
        fadeOut={phase === "ending"}
        fadeOutMs={settings.music.fadeOutMs}
        visible={phase !== "opening"}
      />

      <AnimatePresence mode="wait">
        {phase === "opening" && (
          <motion.section
            key="opening"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="scrap-desk absolute inset-0 flex items-center justify-center px-4"
          >
            <div className="scrap-note">
              <span
                className="scrap-tape"
                style={{ top: -12, left: 28, transform: "rotate(-10deg)" }}
              />
              <span
                className="scrap-tape"
                style={{ top: -10, right: 30, transform: "rotate(8deg)", background: "#f3c1d0" }}
              />
              <p className="font-display text-[clamp(3.4rem,12vw,6.5rem)] leading-none text-[#c2185b]">
                Hey!!
              </p>
              <div className="mt-4 space-y-2">
                {openingLines(settings.opening.lines).map((line, i) => (
                  <p
                    key={i}
                    className="text-[0.98rem] font-semibold leading-relaxed text-[#2c2420]"
                  >
                    {line}
                  </p>
                ))}
              </div>
              <button
                onClick={() => {
                  unlockSfx();
                  playSfx("begin");
                  void track("begin");
                  setPhase("scenes");
                }}
                className="scrap-begin"
              >
                {settings.opening.beginLabel} →
              </button>
            </div>
          </motion.section>
        )}

        {phase === "scenes" && scene && <SceneView key={scene.id} scene={scene} fadeMs={fadeMs} />}

        {phase === "proposal" && (
          <Proposal
            key="proposal"
            settings={settings}
            fadeMs={fadeMs}
            scene={scenes[scenes.length - 1]}
            onNo={(stage) => void track("no", { stage })}
            onYes={() => {
              void track("yes");
              localStorage.setItem("exp_completed", "1");
              void track("complete");
              setPhase("ending");
            }}
          />
        )}

        {phase === "ending" && !yesVideoUrl && (
          <Ending
            key="ending"
            settings={settings}
            onStartAgain={() => {
              setIndex(0);
              setPhase("scenes");
            }}
            onContinue={() => {
              setIndex(Math.max(0, scenes.length - 1));
              setPhase("scenes");
            }}
          />
        )}
      </AnimatePresence>

      {phase === "scenes" && (
        <>
          <button
            onClick={prev}
            onMouseEnter={() => playSfx("hover")}
            disabled={index === 0}
            aria-label="Previous"
            className="scrap-nav scrap-nav-prev"
          >
            ←
          </button>
          <button
            onClick={next}
            onMouseEnter={() => playSfx("hover")}
            aria-label="Next"
            className="scrap-nav scrap-nav-next"
          >
            →
          </button>
          <span className="scrap-count">
            {index + 1} / {scenes.length}
          </span>
        </>
      )}
    </main>
  );
}
