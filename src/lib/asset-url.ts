const LOVABLE_ASSET_ORIGIN = "https://ihatefever.lovable.app";

/** Resolve a root-relative asset for the current host. Pages builds live under /ihatefever/. */
export function assetUrl(url: string | undefined | null): string {
  if (!url) return "";
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith("/__l5e/") && import.meta.env.VITE_GITHUB_PAGES === "1") {
    return `${LOVABLE_ASSET_ORIGIN}${url}`;
  }
  if (url.startsWith("/")) {
    return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  }
  return url;
}
