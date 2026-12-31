import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import type { Scene, Settings } from "@/data/experience";
import { SceneStage } from "./SceneStage";
import { playSfx } from "@/lib/sfx";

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
        paragraphs: [
          {
            ...p,
            runs: [
              {
                text: message,
                sz: run?.sz ?? 54,
                color: run?.color ?? "#2c2420",
                bold: run?.bold ?? true,
              },
            ],
          },
        ],
      };
    });
  }, [scene, message]);

  const noScale = Math.max(0.1, current.noScale);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const check = () => setCompact(window.innerWidth < 720);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  // Keep the growing YES button on a phone without covering the question or the player.
  const yesScale = compact ? Math.min(current.yesScale, 1.28) : current.yesScale;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fadeMs / 1000 }}
      className="absolute inset-0 scrap-desk scrap-desk-blush"
    >
      {elements ? (
        <SceneStage
          elements={elements}
          bg={scene?.bg ?? "#FBE4E7"}
          sceneId={`${scene?.id ?? "proposal"}-${stage}`}
        />
      ) : (
        <div className="absolute inset-0 flex items-start justify-center px-6 pt-[18vh]">
          <motion.h2
            key={message}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-4xl text-center font-display text-[clamp(2.2rem,6vw,4.4rem)] leading-[1.05] text-[#2c2420]"
          >
            {message}
          </motion.h2>
        </div>
      )}

      <div className="scrap-proposal-actions">
        <motion.button
          animate={{ scale: yesScale }}
          whileHover={{ scale: yesScale * 1.04 }}
          whileTap={{ scale: yesScale * 0.97 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onMouseEnter={() => playSfx("hover")}
          onClick={() => {
            playSfx("yes");
            onYes();
          }}
          className="scrap-yes pointer-events-auto rounded-full bg-[#c2185b] px-8 py-3 text-lg font-bold tracking-[0.22em] text-white shadow-[4px_5px_0_#2c2420] sm:px-14 sm:py-5 sm:text-2xl"
        >
          {settings.proposal.yesLabel}
        </motion.button>
        <motion.button
          animate={{ scale: noScale }}
          whileHover={{ scale: noScale * 1.04 }}
          whileTap={{ scale: noScale * 0.94 }}
          transition={{ type: "spring", stiffness: 160, damping: 18 }}
          onClick={() => {
            playSfx("no");
            onNo(stage + 1);
            setStage((s) => Math.min(s + 1, stages.length - 1));
          }}
          className="pointer-events-auto rounded-full border-2 border-[#2c2420] bg-white px-8 py-3 text-lg font-bold tracking-[0.22em] text-[#2c2420] sm:px-14 sm:py-5 sm:text-2xl"
        >
          {settings.proposal.noLabel}
        </motion.button>
      </div>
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
      className="absolute inset-0 scrap-desk flex items-center justify-center px-5"
    >
      <div className="scrap-note">
        <span className="scrap-tape" style={{ top: -12, left: 28, transform: "rotate(-8deg)" }} />
        <span
          className="scrap-tape"
          style={{ top: -10, right: 32, transform: "rotate(7deg)", background: "#f3c1d0" }}
        />
        <div className="flex items-center justify-center gap-6">
          <button
            onClick={() => {
              playSfx("page");
              onStartAgain();
            }}
            className="text-sm font-bold tracking-[0.18em] text-[#2c2420]"
          >
            {settings.ending.startAgainLabel}
          </button>
          <span className="h-4 w-px bg-[#d7c4b4]" />
          <button
            onClick={() => {
              playSfx("page");
              onContinue();
            }}
            className="text-sm font-bold tracking-[0.18em] text-[#2c2420]"
          >
            {settings.ending.continueLabel}
          </button>
        </div>
      </div>
    </motion.section>
  );
}
