import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_EXPERIENCE, normalizeExperience, type Experience } from "@/data/experience";

export type VersionLabel = "draft" | "published";

export async function loadExperience(label: VersionLabel): Promise<Experience> {
  const { data, error } = await supabase
    .from("experience_versions")
    .select("data")
    .eq("label", label)
    .maybeSingle();
  if (error || !data) return DEFAULT_EXPERIENCE;
  return normalizeExperience(data.data);
}

export async function saveExperience(label: VersionLabel, experience: Experience) {
  const { error } = await supabase
    .from("experience_versions")
    .upsert({ label, data: experience as never, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export function useExperience(label: VersionLabel) {
  return useQuery({
    queryKey: ["experience", label],
    queryFn: () => loadExperience(label),
    staleTime: 30_000,
  });
}

function sessionId() {
  if (typeof window === "undefined") return "server-session";
  let id = localStorage.getItem("exp_session");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("exp_session", id);
  }
  return id;
}

export async function track(type: "visit" | "begin" | "complete" | "yes" | "no" | "scene", meta: Record<string, unknown> = {}) {
  try {
    await supabase.from("experience_events").insert({ session_id: sessionId(), type, meta: meta as never });
  } catch {
    /* analytics must never break the experience */
  }
}
