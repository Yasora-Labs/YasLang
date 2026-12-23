// Offers the newest release from GitHub. Installing it over the app keeps the collection and the progress.
// The web version needs none of this: a reload brings the newest one.
import { useEffect, useState } from "react";
import { inNativeShell, shellPlatform } from "@/lib/native";
import { desktopApp } from "@/lib/platform";
import { newer } from "./newer";
import { APP_VERSION } from "./packages";
import { useText } from "./strings";

const REPO = "https://github.com/Yasora-Labs/YasMemora";
const LATER = "yasmemora.later";

function asset(): string {
  if (shellPlatform() === "android") return "YasMemora-Android.apk";
  if (navigator.userAgent.includes("Windows")) return "YasMemora-Windows-setup.exe";
  if (navigator.userAgent.includes("Mac")) return "YasMemora-Mac-apple-silicon.dmg";
  return "YasMemora-linux-x86_64.AppImage";
}

export function UpdateNotice() {
  const { lang } = useText();
  const [latest, setLatest] = useState<string | null>(null);
  useEffect(() => {
    if (!desktopApp() && !inNativeShell()) return;
    void fetch("https://api.github.com/repos/Yasora-Labs/YasMemora/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((r: { tag_name?: string } | null) => {
        const tag = r?.tag_name?.replace(/^v/, "");
        if (tag && /^\d+(\.\d+)*$/.test(tag) && newer(tag, APP_VERSION) && localStorage.getItem(LATER) !== tag) setLatest(tag);
      })
      // Offline: the next start asks again.
      .catch(() => {});
  }, []);
  if (!latest) return null;
  const [title, get, later] =
    lang === "fa" ? [`نسخه‌ی ${latest} آماده است. پیشرفتت حفظ می‌شود.`, "دریافت آپدیت", "بعداً"]
    : lang === "de" ? [`Version ${latest} ist da. Dein Fortschritt bleibt erhalten.`, "Update laden", "Später"]
    : [`Version ${latest} is ready. Your progress stays.`, "Get the update", "Later"];
  return (
    <div role="status" className="fixed inset-x-3 bottom-20 z-[90] mx-auto flex max-w-md flex-wrap items-center gap-3 rounded-xl border border-border bg-popover p-4 text-sm shadow-lg">
      <span className="min-w-0 flex-1">{title}</span>
      <a className="mm-primary" href={`${REPO}/releases/download/v${latest}/${asset()}`} target="_blank" rel="noreferrer">{get}</a>
      <button type="button" className="mm-quiet" onClick={() => { localStorage.setItem(LATER, latest); setLatest(null); }}>{later}</button>
    </div>
  );
}
