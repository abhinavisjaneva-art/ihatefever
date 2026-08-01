import sceneSeed from "./scenes.seed.json";
import irisAsset from "@/assets/iris.mp3.asset.json";


export type SceneMedia = { type: "image" | "video"; url: string };

export type TextRunSpec = { text: string; sz: number; color: string; bold: boolean };
export type ParagraphSpec = { align: string; lineHeightPt: number | null; runs: TextRunSpec[] };

export type SceneElement = {
  kind: "image" | "video" | "text" | "shape";
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  url?: string;
  crop?: number[];
  fill?: string;
  anchor?: string;
  paragraphs?: ParagraphSpec[];
};

export type Scene = {
  id: string;
  title: string;
  lines: string[];
  media: SceneMedia | null;
  delayMs: number;
  hidden: boolean;
  bg?: string;
  elements?: SceneElement[];
};

export type ProposalStage = { message: string; noScale: number; yesScale: number };

export type Settings = {
  opening: { lines: string[]; beginLabel: string };
  mobileMessage: string;
  proposal: {
    question: string;
    yesLabel: string;
    noLabel: string;
    stages: ProposalStage[];
  };
  yes: { sentence: string; pauseMs: number; videoUrl: string; videoIntro: string; videoRotate: number };
  ending: { startAgainLabel: string; continueLabel: string };
  music: { url: string; volume: number; loop: boolean; fadeInMs: number; fadeOutMs: number };
  timing: { fadeMs: number; firstRunDelays: boolean; videoDelayMs: number };
};

export type Experience = { scenes: Scene[]; settings: Settings };

const stageCurve = (i: number): ProposalStage => ({
  message: "",
  noScale: Number((1 - i * 0.063).toFixed(3)),
  yesScale: Number((1 + i * 0.26).toFixed(3)),
});

const stageMessages = [
  "Can i be your boyfriend ?",
  "Think about it once more.",
  "Are you sure ?",
  "Really sure ?",
  "That button is getting tired.",
  "Take your time. I'll wait.",
  "You know where this is going.",
  "Still here. Still asking.",
  "One of these buttons is honest.",
  "It isn't that one.",
  "Last few tries.",
  "Okay, now you're just teasing.",
  "The other one is right there.",
  "Almost impossible now.",
  "Just say yes.",
];

export const DEFAULT_SETTINGS: Settings = {
  opening: {
    lines: [
      "This experience was designed for a laptop.",
      "Please switch to a larger screen.",
      "Turn your volume on.",
      "Take your time.",
    ],
    beginLabel: "Begin",
  },
  mobileMessage: "This experience was designed for a larger screen.",
  proposal: {
    question: "Can i be your boyfriend ?",
    yesLabel: "YES",
    noLabel: "NO",
    stages: stageMessages.map((message, i) => ({ ...stageCurve(i), message })),
  },
  yes: {
    sentence: "I was hoping you'd say that.",
    pauseMs: 2600,
    videoUrl: "",
    videoIntro: "Here is a message for you.",
    videoRotate: 90,
  },
  ending: { startAgainLabel: "Start Again", continueLabel: "Continue" },
  music: { url: irisAsset.url, volume: 0.45, loop: true, fadeInMs: 2500, fadeOutMs: 500 },
  timing: { fadeMs: 300, firstRunDelays: false, videoDelayMs: 600 },
};

export const DEFAULT_EXPERIENCE: Experience = {
  scenes: sceneSeed as Scene[],
  settings: DEFAULT_SETTINGS,
};

export function normalizeExperience(data: unknown): Experience {
  const raw = (data ?? {}) as Partial<Experience>;
  const scenes = Array.isArray(raw.scenes) && raw.scenes.length ? raw.scenes : DEFAULT_EXPERIENCE.scenes;
  const s = (raw.settings ?? {}) as Partial<Settings>;
  return {
    scenes: scenes.map((scene) => ({
      ...scene,
      lines: Array.isArray(scene.lines) ? scene.lines : [],
      delayMs: Number.isFinite(scene.delayMs) ? scene.delayMs : 3000,
      hidden: Boolean(scene.hidden),
      media: scene.media ?? null,
      bg: scene.bg ?? "#000000",
      elements: Array.isArray(scene.elements) ? scene.elements : [],
    })),
    settings: {
      ...DEFAULT_SETTINGS,
      ...s,
      opening: { ...DEFAULT_SETTINGS.opening, ...s.opening },
      proposal: { ...DEFAULT_SETTINGS.proposal, ...s.proposal },
      yes: { ...DEFAULT_SETTINGS.yes, ...s.yes },
      ending: { ...DEFAULT_SETTINGS.ending, ...s.ending },
      music: { ...DEFAULT_SETTINGS.music, ...s.music },
      timing: { ...DEFAULT_SETTINGS.timing, ...s.timing },
    },
  };
}
