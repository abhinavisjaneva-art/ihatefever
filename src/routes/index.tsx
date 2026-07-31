import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useExperience, track } from "@/lib/experience-store";
import { SceneView } from "@/components/experience/SceneView";
import { Proposal, YesSequence, Ending } from "@/components/experience/Proposal";
import { Soundtrack } from "@/components/experience/Soundtrack";
import { useAutoHideCursor, useLargeScreen } from "@/hooks/use-experience-ui";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hey you — an experience" },
      { name: "description", content: "A quiet, cinematic experience made for one person. Best on a laptop, with the volume on." },
      { property: "og:title", content: "Hey you — an experience" },
      { property: "og:description", content: "A quiet, cinematic experience made for one person." },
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

type Phase = "opening" | "scenes" | "proposal" | "yes" | "ending";

function ExperiencePage() {
  const { preview } = useSearch({ from: "/" });
  const { data } = useExperience(preview === "draft" ? "draft" : "published");
  const large = useLargeScreen();
  const cursorHidden = useAutoHideCursor(3000);

  const [phase, setPhase] = useState<Phase>("opening");
  const [index, setIndex] = useState(0);
  const [locked, setLocked] = useState(false);
  const [freeMode, setFreeMode] = useState(false);

  useEffect(() => {
    setFreeMode(typeof window !== "undefined" && localStorage.getItem("exp_completed") === "1");
    void track("visit");
  }, []);

  const scenes = useMemo(() => (data?.scenes ?? []).filter((s) => !s.hidden), [data]);
  const settings = data?.settings;
  const fadeMs = settings?.timing.fadeMs ?? 300;
  const delaysOn = Boolean(settings?.timing.firstRunDelays) && !freeMode;
  const scene = scenes[index];

  // First-run pacing: the forward control stays disabled until the scene's timer ends.
  useEffect(() => {
    if (phase !== "scenes" || !scene) return undefined;
    if (!delaysOn) {
      setLocked(false);
      return undefined;
    }
    setLocked(true);
    const id = setTimeout(() => setLocked(false), scene.delayMs);
    return () => clearTimeout(id);
  }, [phase, index, scene, delaysOn]);

  const next = useCallback(() => {
    if (phase !== "scenes" || locked) return;
    setIndex((i) => {
      if (i >= scenes.length - 1) {
        setPhase("proposal");
        return i;
      }
      return i + 1;
    });
  }, [phase, locked, scenes.length]);

  const prev = useCallback(() => {
    if (phase !== "scenes") return;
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

  // Preload neighbouring media, lazy-load the rest.
  useEffect(() => {
    [index + 1, index + 2].forEach((i) => {
      const m = scenes[i]?.media;
      if (m?.type === "image") {
        const img = new Image();
        img.src = m.url;
      }
    });
  }, [index, scenes]);

  if (large === null || !settings) return <div className="min-h-screen bg-background" />;

  if (!large) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-8">
        <p className="max-w-sm text-center text-base font-light leading-relaxed text-muted-foreground">
          {settings.mobileMessage}
        </p>
      </main>
    );
  }

  return (
    <main className={`relative min-h-screen overflow-hidden bg-background ${cursorHidden && phase !== "opening" ? "cursor-none" : ""}`}>
      <Soundtrack
        url={settings.music.url}
        volume={settings.music.volume}
        loop={settings.music.loop}
        fadeInMs={settings.music.fadeInMs}
        playing={phase !== "opening"}
      />

      <AnimatePresence mode="wait">
        {phase === "opening" && (
          <motion.section
            key="opening"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-14"
          >
            <div className="space-y-3 text-center">
              {settings.opening.lines.map((line, i) => (
                <p key={i} className="text-[0.95rem] font-light leading-relaxed tracking-wide text-muted-foreground">
                  {line}
                </p>
              ))}
            </div>
            <button
              onClick={() => {
                void track("begin");
                setPhase("scenes");
              }}
              className="text-sm tracking-[0.35em] text-foreground/80 transition-colors hover:text-foreground"
            >
              {settings.opening.beginLabel} →
            </button>
          </motion.section>
        )}

        {phase === "scenes" && scene && <SceneView key={scene.id} scene={scene} fadeMs={fadeMs} />}

        {phase === "proposal" && (
          <Proposal
            key="proposal"
            settings={settings}
            fadeMs={fadeMs}
            onNo={(stage) => void track("no", { stage })}
            onYes={() => {
              void track("yes");
              setPhase("yes");
            }}
          />
        )}

        {phase === "yes" && (
          <YesSequence
            key="yes"
            settings={settings}
            onFinished={() => {
              localStorage.setItem("exp_completed", "1");
              setFreeMode(true);
              void track("complete");
              setPhase("ending");
            }}
          />
        )}

        {phase === "ending" && (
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
            disabled={index === 0}
            aria-label="Previous"
            className="fixed bottom-8 left-10 text-lg text-muted-foreground/60 transition-opacity hover:text-foreground disabled:opacity-20"
          >
            ←
          </button>
          <button
            onClick={next}
            disabled={locked}
            aria-label="Next"
            className="fixed bottom-8 right-10 text-lg text-muted-foreground/60 transition-opacity hover:text-foreground disabled:opacity-20"
          >
            →
          </button>
          <span className="fixed bottom-9 left-1/2 -translate-x-1/2 text-[0.7rem] tracking-[0.25em] text-muted-foreground/40">
            {index + 1} / {scenes.length}
          </span>
        </>
      )}
    </main>
  );
}
