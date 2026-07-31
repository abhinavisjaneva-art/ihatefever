import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { Settings } from "@/data/experience";

export function Proposal({
  settings,
  fadeMs,
  onYes,
  onNo,
}: {
  settings: Settings;
  fadeMs: number;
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

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fadeMs / 1000 }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-16 px-24"
    >
      <motion.h2
        key={current.message}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-4xl text-center font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-[1.05] tracking-tight text-foreground"
      >
        {current.message || settings.proposal.question}
      </motion.h2>

      <div className="flex items-center justify-center gap-16">
        <motion.button
          animate={{ scale: current.yesScale }}
          whileHover={{ scale: current.yesScale * 1.06 }}
          whileTap={{ scale: current.yesScale * 0.97 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onClick={onYes}
          className="rounded-full border-2 border-foreground/35 bg-foreground/[0.08] px-20 py-8 text-3xl font-medium tracking-[0.35em] text-foreground shadow-[0_0_60px_-20px_currentColor] transition-colors hover:bg-foreground/[0.16]"
        >
          {settings.proposal.yesLabel}
        </motion.button>
        <motion.button
          animate={{ scale: Math.max(0.08, current.noScale) }}
          whileHover={{ scale: Math.max(0.08, current.noScale) * 1.04 }}
          whileTap={{ scale: Math.max(0.08, current.noScale) * 0.94 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onClick={() => {
            onNo(stage + 1);
            setStage((s) => Math.min(s + 1, stages.length - 1));
          }}
          className="rounded-full border-2 border-border px-20 py-8 text-3xl font-medium tracking-[0.35em] text-muted-foreground transition-colors hover:text-foreground"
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
      const id = setTimeout(onFinished, 1200);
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
      className="absolute inset-0 flex items-center justify-center bg-background px-24"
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
        <video
          src={settings.yes.videoUrl}
          autoPlay
          playsInline
          onEnded={onFinished}
          className="h-full w-full object-cover"
        />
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
