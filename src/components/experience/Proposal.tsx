import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import type { Scene, Settings } from "@/data/experience";
import { SceneStage } from "./SceneStage";
import { VideoPlayer } from "./VideoPlayer";

export function Proposal({
  settings,
  fadeMs,
  scene,
  onYes,
  onNo,
}: {
  settings: Settings;
  fadeMs: number;
  scene?: Scene | undefined;
  onYes: () => void;
  onNo: (stage: number) => void;
}) {
  const [stage, setStage] = useState(0);
  const stages = settings.proposal.stages;
  const current = stages[Math.min(stage, stages.length - 1)] ?? {
    message: settings.proposal.question,
    noScale: 1,
    yesScale: 1,
  };
  const message = current.message || settings.proposal.question;

  // The slide itself carries the question — swap its text with the live stage line.
  const elements = useMemo(() => {
    if (!scene?.elements?.length) return null;
    return scene.elements.map((el) => {
      if (el.kind !== "text" || !el.paragraphs?.length) return el;
      const p = el.paragraphs[0]!;
      const run = p.runs[0];
      return {
        ...el,
        paragraphs: [{ ...p, runs: [{ text: message, sz: run?.sz ?? 54, color: run?.color ?? "#FF66C4", bold: run?.bold ?? true }] }],
      };
    });
  }, [scene, message]);

  const noScale = Math.max(0.1, current.noScale);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fadeMs / 1000 }}
      className="absolute inset-0"
      style={{ background: scene?.bg ?? "#000000" }}
    >
      {elements ? (
        <SceneStage elements={elements} bg={scene?.bg ?? "#000000"} sceneId={`${scene?.id ?? "proposal"}-${stage}`} />
      ) : (
        <div className="absolute inset-0 flex items-start justify-center pt-[22vh] px-24">
          <motion.h2
            key={message}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-4xl text-center font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-[1.05] tracking-tight text-foreground"
          >
            {message}
          </motion.h2>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-[14vh] flex items-center justify-center gap-14">
        <motion.button
          animate={{ scale: current.yesScale }}
          whileHover={{ scale: current.yesScale * 1.06 }}
          whileTap={{ scale: current.yesScale * 0.97 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onClick={onYes}
          className="pointer-events-auto rounded-full bg-[#FF66C4] px-16 py-6 text-2xl font-semibold tracking-[0.3em] text-white shadow-[0_18px_60px_-18px_rgba(0,0,0,0.55)]"
        >
          {settings.proposal.yesLabel}
        </motion.button>
        <motion.button
          animate={{ scale: noScale }}
          whileHover={{ scale: noScale * 1.04 }}
          whileTap={{ scale: noScale * 0.94 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onClick={() => {
            onNo(stage + 1);
            setStage((s) => Math.min(s + 1, stages.length - 1));
          }}
          className="pointer-events-auto rounded-full border-2 border-black/40 bg-white/70 px-16 py-6 text-2xl font-semibold tracking-[0.3em] text-black/70"
        >
          {settings.proposal.noLabel}
        </motion.button>
      </div>
    </motion.section>
  );
}


export function YesSequence({
  settings,
  onFinished,
}: {
  settings: Settings;
  onFinished: () => void;
}) {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setShowVideo(true), settings.yes.pauseMs + settings.timing.videoDelayMs);
    return () => clearTimeout(id);
  }, [settings.yes.pauseMs, settings.timing.videoDelayMs]);

  useEffect(() => {
    if (showVideo && !settings.yes.videoUrl) {
      const id = setTimeout(onFinished, 500);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [showVideo, settings.yes.videoUrl, onFinished]);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-24"
      style={{ background: showVideo ? "#FBE4E7" : undefined }}
    >
      {!showVideo ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.4 }}
          className="max-w-3xl text-center font-display text-[clamp(1.8rem,3.4vw,3rem)] leading-tight text-foreground"
        >
          {settings.yes.sentence}
        </motion.p>
      ) : settings.yes.videoUrl ? (
        <>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center font-display text-[clamp(1.6rem,3vw,2.6rem)] leading-tight text-[#FF66C4]"
          >
            {settings.yes.videoIntro}
          </motion.p>
          <VideoPlayer url={settings.yes.videoUrl} rotate={settings.yes.videoRotate} onEnded={onFinished} />
        </>
      ) : (
        <p className="text-sm tracking-[0.3em] text-muted-foreground">…</p>
      )}
    </motion.section>
  );
}


export function Ending({
  settings,
  onStartAgain,
  onContinue,
}: {
  settings: Settings;
  onStartAgain: () => void;
  onContinue: () => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="absolute inset-0 flex items-center justify-center gap-10"
    >
      <button
        onClick={onStartAgain}
        className="text-sm tracking-[0.3em] text-muted-foreground transition-colors hover:text-foreground"
      >
        {settings.ending.startAgainLabel}
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        onClick={onContinue}
        className="text-sm tracking-[0.3em] text-muted-foreground transition-colors hover:text-foreground"
      >
        {settings.ending.continueLabel}
      </button>
    </motion.section>
  );
}
