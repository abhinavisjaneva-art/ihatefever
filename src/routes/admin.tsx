import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  adminLogin,
  adminLogout,
  adminStatus,
  adminLoadVersion,
  adminSaveVersion,
  adminStats,
  adminCreateUpload,
  adminPublicUrl,
} from "@/lib/admin.functions";
import { DEFAULT_EXPERIENCE, normalizeExperience, type Experience, type Scene } from "@/data/experience";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin" },
      { name: "description", content: "Private dashboard." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

type Stats = { visits: number; begins: number; completes: number; yes: number; no: number };

/** Uploads a file to private storage and returns a long-lived signed URL. */
async function uploadMedia(file: File): Promise<string> {
  const { path, token } = await adminCreateUpload({ data: { filename: file.name } });
  const { error } = await supabase.storage.from("experience-media").uploadToSignedUrl(path, token, file);
  if (error) throw new Error(error.message);
  const { url } = await adminPublicUrl({ data: { path } });
  return url;
}

function AdminPage() {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);

  useEffect(() => {
    adminStatus().then((s) => setUnlocked(s.unlocked)).catch(() => setUnlocked(false));
  }, []);

  if (unlocked === null) return <div className="min-h-screen bg-background" />;
  if (!unlocked) return <PasscodeCard onUnlocked={() => setUnlocked(true)} />;
  return <Dashboard onLocked={() => setUnlocked(false)} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-10 py-12 text-foreground">
      <div className="mx-auto max-w-5xl">{children}</div>
    </main>
  );
}

function PasscodeCard({ onUnlocked }: { onUnlocked: () => void }) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { ok } = await adminLogin({ data: { passcode } });
      if (ok) onUnlocked();
      else setError("Incorrect passcode");
    } catch {
      setError("Something went wrong");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="font-display text-2xl">Enter passcode</h1>
        <input
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring"
          type="password"
          required
          autoFocus
          placeholder="passcode"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <button
          disabled={busy}
          className="w-full rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
        >
          Enter
        </button>
      </form>
    </main>
  );
}


function Dashboard({ onLocked }: { onLocked: () => void }) {
  const [draft, setDraft] = useState<Experience | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<"overview" | "scenes" | "text" | "media">("overview");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const dragFrom = useRef<number | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    adminLoadVersion({ data: { label: "draft" } })
      .then(({ json }) => setDraft(json ? normalizeExperience(JSON.parse(json)) : DEFAULT_EXPERIENCE))
      .catch(() => setDraft(DEFAULT_EXPERIENCE));
    adminStats().then(setStats).catch(() => undefined);
  }, []);

  // Auto-save draft — no save button.
  useEffect(() => {
    if (!draft) return undefined;
    if (firstLoad.current) {
      firstLoad.current = false;
      return undefined;
    }
    setStatus("Saving…");
    const id = setTimeout(() => {
      adminSaveVersion({ data: { label: "draft", json: JSON.stringify(draft) } })
        .then(() => setStatus("Draft saved"))
        .catch((e: Error) => setStatus(e.message));
    }, 900);
    return () => clearTimeout(id);
  }, [draft]);

  const scene = useMemo(() => draft?.scenes.find((s) => s.id === selected) ?? null, [draft, selected]);
  if (!draft) return <Shell>Loading…</Shell>;

  const update = (fn: (d: Experience) => Experience) => setDraft((d) => (d ? fn(structuredClone(d)) : d));
  const patchScene = (id: string, patch: Partial<Scene>) =>
    update((d) => ({ ...d, scenes: d.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

  return (
    <Shell>
      <header className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl">Experience dashboard</h1>
        <div className="flex items-center gap-4 text-xs tracking-widest text-muted-foreground">
          <span>{status}</span>
          <a href="/?preview=draft" target="_blank" rel="noreferrer" className="hover:text-foreground">
            PREVIEW DRAFT
          </a>
          <button
            onClick={() =>
              adminSaveVersion({ data: { label: "published", json: JSON.stringify(draft) } })
                .then(() => setStatus("Published"))
                .catch((e: Error) => setStatus(e.message))
            }
            className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground"
          >
            PUBLISH
          </button>
          <button onClick={() => adminLogout().then(onLocked)} className="hover:text-foreground">
            LOCK
          </button>

        </div>
      </header>

      <nav className="mb-8 flex gap-6 border-b border-border pb-3 text-xs tracking-widest">
        {(["overview", "scenes", "text", "media"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tab === t ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid grid-cols-5 gap-4">
          {[
            ["Visits", stats?.visits],
            ["Started", stats?.begins],
            ["Completed", stats?.completes],
            ["YES", stats?.yes],
            ["NO", stats?.no],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-lg border border-border bg-card p-5">
              <p className="text-xs tracking-widest text-muted-foreground">{String(label).toUpperCase()}</p>
              <p className="mt-2 font-display text-3xl">{value ?? "—"}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "scenes" && (
        <div className="grid grid-cols-[1.1fr_1fr] gap-8">
          <ul className="max-h-[70vh] space-y-1 overflow-auto pr-2">
            {draft.scenes.map((s, i) => (
              <li
                key={s.id}
                draggable
                onDragStart={() => (dragFrom.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() =>
                  update((d) => {
                    const from = dragFrom.current;
                    if (from === null || from === i) return d;
                    const arr = [...d.scenes];
                    const [moved] = arr.splice(from, 1);
                    if (moved) arr.splice(i, 0, moved);
                    return { ...d, scenes: arr };
                  })
                }
                onClick={() => setSelected(s.id)}
                className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-sm ${
                  selected === s.id ? "border-ring bg-accent" : "border-border bg-card"
                } ${s.hidden ? "opacity-40" : ""}`}
              >
                <span className="truncate">
                  <span className="mr-3 text-xs text-muted-foreground">{i + 1}</span>
                  {s.title || "Untitled"}
                </span>
                <span className="flex shrink-0 gap-3 text-xs text-muted-foreground">
                  <button onClick={(e) => { e.stopPropagation(); patchScene(s.id, { hidden: !s.hidden }); }}>
                    {s.hidden ? "show" : "hide"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      update((d) => {
                        const arr = [...d.scenes];
                        arr.splice(i + 1, 0, { ...s, id: `${s.id}-copy-${Date.now()}` });
                        return { ...d, scenes: arr };
                      });
                    }}
                  >
                    copy
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      update((d) => ({ ...d, scenes: d.scenes.filter((x) => x.id !== s.id) }));
                    }}
                  >
                    delete
                  </button>
                </span>
              </li>
            ))}
            <li>
              <button
                onClick={() =>
                  update((d) => ({
                    ...d,
                    scenes: [
                      ...d.scenes,
                      { id: `new-${Date.now()}`, title: "New scene", lines: [""], media: null, delayMs: 3000, hidden: false },
                    ],
                  }))
                }
                className="mt-2 w-full rounded-md border border-dashed border-border py-2 text-xs tracking-widest text-muted-foreground hover:text-foreground"
              >
                + ADD SCENE
              </button>
            </li>
          </ul>

          <div className="rounded-lg border border-border bg-card p-5">
            {!scene ? (
              <p className="text-sm text-muted-foreground">Select a scene to edit it.</p>
            ) : (
              <div className="space-y-4">
                <Field label="Title" value={scene.title} onChange={(v) => patchScene(scene.id, { title: v })} />
                <div>
                  <p className="mb-1 text-xs tracking-widest text-muted-foreground">LINES</p>
                  <textarea
                    rows={6}
                    value={scene.lines.join("\n")}
                    onChange={(e) => patchScene(scene.id, { lines: e.target.value.split("\n") })}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                  />
                </div>
                <Field
                  label="Delay (ms)"
                  value={String(scene.delayMs)}
                  onChange={(v) => patchScene(scene.id, { delayMs: Number(v) || 0 })}
                />
                <Field
                  label="Media URL (image, gif or video)"
                  value={scene.media?.url ?? ""}
                  onChange={(v) =>
                    patchScene(scene.id, {
                      media: v ? { type: /\.(mp4|webm|mov)$/i.test(v) ? "video" : "image", url: v } : null,
                    })
                  }
                />
                <UploadButton
                  label="Upload scene media"
                  accept="image/*,video/*"
                  onDone={(url) =>
                    patchScene(scene.id, {
                      media: { type: /\.(mp4|webm|mov)/i.test(url) ? "video" : "image", url },
                    })
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "text" && (
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl">Opening & ending</h2>
            <textarea
              rows={4}
              value={draft.settings.opening.lines.join("\n")}
              onChange={(e) =>
                update((d) => ({ ...d, settings: { ...d.settings, opening: { ...d.settings.opening, lines: e.target.value.split("\n") } } }))
              }
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
            />
            <Field
              label="Begin label"
              value={draft.settings.opening.beginLabel}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, opening: { ...d.settings.opening, beginLabel: v } } }))}
            />
            <Field
              label="Small-screen message"
              value={draft.settings.mobileMessage}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, mobileMessage: v } }))}
            />
            <Field
              label="Sentence after YES"
              value={draft.settings.yes.sentence}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, sentence: v } } }))}
            />
            <Field
              label="Start again label"
              value={draft.settings.ending.startAgainLabel}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, ending: { ...d.settings.ending, startAgainLabel: v } } }))}
            />
            <Field
              label="Continue label"
              value={draft.settings.ending.continueLabel}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, ending: { ...d.settings.ending, continueLabel: v } } }))}
            />
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl">Proposal · 15 stages</h2>
            <Field
              label="YES label"
              value={draft.settings.proposal.yesLabel}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, proposal: { ...d.settings.proposal, yesLabel: v } } }))}
            />
            <Field
              label="NO label"
              value={draft.settings.proposal.noLabel}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, proposal: { ...d.settings.proposal, noLabel: v } } }))}
            />
            <div className="max-h-[52vh] space-y-2 overflow-auto pr-2">
              {draft.settings.proposal.stages.map((st, i) => (
                <input
                  key={i}
                  value={st.message}
                  onChange={(e) =>
                    update((d) => {
                      const stages = [...d.settings.proposal.stages];
                      const target = stages[i];
                      if (target) stages[i] = { ...target, message: e.target.value };
                      return { ...d, settings: { ...d.settings, proposal: { ...d.settings.proposal, stages } } };
                    })
                  }
                  className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring"
                  placeholder={`Stage ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "media" && (
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl">Soundtrack & video</h2>
            <Field
              label="Music URL"
              value={draft.settings.music.url}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, music: { ...d.settings.music, url: v } } }))}
            />
            <UploadButton
              label="Upload music (mp3)"
              accept="audio/*"
              onDone={(url) => update((d) => ({ ...d, settings: { ...d.settings, music: { ...d.settings.music, url } } }))}
            />
            <Field
              label="Music volume (0–1)"
              value={String(draft.settings.music.volume)}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, music: { ...d.settings.music, volume: Math.min(1, Math.max(0, Number(v) || 0)) } } }))}
            />
            <Field
              label="Music fade in (ms)"
              value={String(draft.settings.music.fadeInMs)}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, music: { ...d.settings.music, fadeInMs: Number(v) || 0 } } }))}
            />
            <Field
              label="Proposal video URL"
              value={draft.settings.yes.videoUrl}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, videoUrl: v } } }))}
            />
            <UploadButton
              label="Upload proposal video"
              accept="video/*"
              onDone={(url) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, videoUrl: url } } }))}
            />
            <Field
              label="Text shown above the video"
              value={draft.settings.yes.videoIntro}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, videoIntro: v } } }))}
            />
            <Field
              label="Video rotation (0 / 90 / 180 / 270)"
              value={String(draft.settings.yes.videoRotate)}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, videoRotate: Number(v) || 0 } } }))}
            />
          </div>
          <div className="space-y-4">
            <h2 className="font-display text-xl">Timing</h2>
            <Field
              label="Fade duration (ms)"
              value={String(draft.settings.timing.fadeMs)}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, timing: { ...d.settings.timing, fadeMs: Number(v) || 300 } } }))}
            />
            <Field
              label="Pause before video (ms)"
              value={String(draft.settings.yes.pauseMs)}
              onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, yes: { ...d.settings.yes, pauseMs: Number(v) || 0 } } }))}
            />
          </div>
        </div>
      )}
    </Shell>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs tracking-widest text-muted-foreground">{label.toUpperCase()}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-ring"
      />
    </label>
  );
}

function UploadButton({ label, accept, onDone }: { label: string; accept: string; onDone: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <label className="block">
      <span className="mb-1 block text-xs tracking-widest text-muted-foreground">{label.toUpperCase()}</span>
      <input
        type="file"
        accept={accept}
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          setError("");
          try {
            onDone(await uploadMedia(file));
          } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed");
          }
          setBusy(false);
        }}
        className="w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-xs file:text-foreground"
      />
      {busy && <p className="mt-1 text-xs text-muted-foreground">Uploading…</p>}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </label>
  );
}
