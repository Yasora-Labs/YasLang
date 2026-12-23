// Who makes the app, and what else they make. Only products with a public page are linked.
import { useState } from "react";
import products from "../../../brand/family/products.json";
import { inNativeShell } from "@/lib/native";
import { desktopApp } from "@/lib/platform";
import { newer } from "./newer";
import { APP_VERSION } from "./packages";
import { useText } from "./strings";
import { downloadUrl, latestRelease } from "./update-notice";

const ORG = "https://github.com/Yasora-Labs";
// The one list of products, shared with the logo generator: a new one added there shows up here.
const LOGOS = import.meta.glob<string>("../../../brand/family/*.svg", { eager: true, import: "default" });
const OTHERS = products.flatMap(({ id, name, url, about }) => (url && about ? [{ name, url, ...about, logo: LOGOS[`../../../brand/family/${id}.svg`] }] : []));

function Updates() {
  const { lang } = useText();
  // undefined: not asked yet; null: GitHub could not be asked.
  const [latest, setLatest] = useState<string | null | undefined>();
  const [busy, setBusy] = useState(false);
  const t = (en: string, de: string, fa: string) => (lang === "de" ? de : lang === "fa" ? fa : en);
  const check = () => {
    setBusy(true);
    void latestRelease().then((v) => { setLatest(v); setBusy(false); });
  };
  const found = latest && newer(latest, APP_VERSION) ? latest : null;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button type="button" className="mm-quiet" disabled={busy} onClick={check}>{t("Check for updates", "Nach Updates suchen", "بررسی آپدیت")}</button>
      {latest !== undefined && !busy && (
        <span role="status" className="text-muted-foreground">
          {found ? t(`Version ${found} is ready. Your progress stays.`, `Version ${found} ist da. Dein Fortschritt bleibt erhalten.`, `نسخه‌ی ${found} آماده است. پیشرفتت حفظ می‌شود.`)
            : latest ? t("You have the newest version.", "Du hast die neueste Version.", "آخرین نسخه را داری.")
            : t("Could not check. Are you online?", "Prüfen nicht möglich. Bist du online?", "بررسی نشد. اینترنت وصل است؟")}
        </span>
      )}
      {found && (desktopApp() || inNativeShell()
        ? <a className="mm-primary" href={downloadUrl(found)} target="_blank" rel="noreferrer">{t("Get the update", "Update laden", "دریافت آپدیت")}</a>
        : <button type="button" className="mm-primary" onClick={() => location.reload()}>{t("Reload", "Neu laden", "بارگذاری دوباره")}</button>)}
    </div>
  );
}

export function AboutYasora() {
  const { lang } = useText();
  const t = (x: { en: string; de: string; fa: string }) => x[lang === "de" || lang === "fa" ? lang : "en"];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <Updates />
      <p className="font-medium">Yasora Labs</p>
      <p className="text-muted-foreground">
        {t({ en: "An independent software project that builds open-source tools and apps.", de: "Ein unabhängiges Softwareprojekt für Open-Source-Werkzeuge und Apps.", fa: "یک پروژه‌ی نرم‌افزاری مستقل که ابزارها و برنامه‌های متن‌باز می‌سازد." })}
      </p>
      <ul className="flex flex-col gap-2">
        {OTHERS.map((p) => (
          <li key={p.name} className="flex items-center gap-2">
            <img src={p.logo} alt="" className="size-6 shrink-0" />
            <span>
            <a href={p.url} target="_blank" rel="noreferrer" className="font-medium underline-offset-2 hover:underline">{p.name}</a>
            <span className="text-muted-foreground"> · {t(p)}</span>
            </span>
          </li>
        ))}
      </ul>
      <a href={ORG} target="_blank" rel="noreferrer" className="font-medium underline-offset-2 hover:underline">github.com/Yasora-Labs</a>
    </div>
  );
}
