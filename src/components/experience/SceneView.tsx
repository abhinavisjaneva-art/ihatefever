import { motion } from "motion/react";
import type { Scene } from "@/data/experience";
import { SceneStage } from "./SceneStage";
import { assetUrl } from "@/lib/asset-url";

/** Renders one recreated slide. Media is keyed by scene id so GIFs replay on revisit. */
export function SceneView({ scene, fadeMs }: { scene: Scene; fadeMs: number }) {
  const [first, ...rest] = scene.lines;
  const hasMedia = Boolean(scene.media);

  if (scene.elements && scene.elements.length > 0) {
    return (
      <motion.section
        key={scene.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: fadeMs / 1000, ease: "easeInOut" }}
        className="absolute inset-0"
      >
        <SceneStage elements={scene.elements} bg={scene.bg ?? "#000000"} sceneId={scene.id} />
      </motion.section>
    );
  }

  return (
    <motion.section
      key={scene.id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: fadeMs / 1000, ease: "easeInOut" }}
      className="absolute inset-0 flex items-center justify-center px-24 py-24"
    >
      <div
        className={
          hasMedia
            ? "grid w-full max-w-6xl grid-cols-[1.05fr_0.95fr] items-center gap-16"
            : "w-full max-w-4xl text-center"
        }
      >

        <div className={hasMedia ? "text-left" : ""}>
          {first ? (
            <h2 className="font-display text-[clamp(2.2rem,4.2vw,4rem)] leading-[1.08] tracking-tight text-foreground">
              {first}
            </h2>
          ) : null}
          {rest.length > 0 && (
            <div className="mt-7 space-y-3">
              {rest.map((line, i) => (
                <p
                  key={`${scene.id}-${i}`}
                  className="text-[clamp(1rem,1.35vw,1.35rem)] font-light leading-relaxed text-muted-foreground"
                >
                  {line}
                </p>
              ))}
            </div>
          )}
        </div>

        {scene.media && (
          <div className="overflow-hidden rounded-[var(--radius-2xl)] border border-border/60 bg-card/40 shadow-[var(--shadow-scene)]">
            {scene.media.type === "video" ? (
              <video
                key={`${scene.id}-media`}
                src={assetUrl(scene.media.url)}
                autoPlay
                muted
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                key={`${scene.id}-media`}
                src={`${assetUrl(scene.media.url)}${scene.media.url.includes("?") ? "&" : "?"}r=${scene.id}`}
                alt={scene.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
}
