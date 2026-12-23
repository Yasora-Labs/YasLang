// Asks now and then how the app is doing. Nothing is sent from here: a happy learner may open the
// project page and star it there, and anyone may write on the issue page, both by their own click.
import { useState } from "react";
import { Star } from "lucide-react";
import { due, WAIT } from "./ask";
import { useText } from "./strings";

export const REPO = "https://github.com/Yasora-Labs/YasMemora";
export const FEEDBACK = `${REPO}/issues/new`;
const KEY = "yasmemora.ask";

export function Rating() {
  const { lang } = useText();
  const [open, setOpen] = useState(() => {
    const stored = localStorage.getItem(KEY);
    if (stored === null) localStorage.setItem(KEY, String(Date.now() + WAIT.first));
    return due(stored, Date.now());
  });
  const [stars, setStars] = useState(0);
  if (!open) return null;
  const t = (en: string, de: string, fa: string) => (lang === "de" ? de : lang === "fa" ? fa : en);
  const close = (next: number | "never") => {
    localStorage.setItem(KEY, next === "never" ? next : String(Date.now() + next));
    setOpen(false);
  };
  return (
    <section className="mm-glass mm-ask" aria-label={t("Your opinion", "Deine Meinung", "نظر تو")}>
      <p>
        {!stars ? t("Enjoying YasMemora? Please give us five stars and a star on GitHub.", "Gefällt dir YasMemora? Gib uns fünf Sterne und einen Stern auf GitHub.", "از YasMemora راضی هستی؟ لطفاً به ما پنج ستاره بده و در گیت‌هاب هم ستاره‌ی ما را بزن.")
          : stars === 5 ? t("Thank you! On the GitHub page, press the Star button.", "Danke! Drück auf der GitHub-Seite auf „Star“.", "ممنون! در صفحه‌ی گیت‌هاب دکمه‌ی Star را بزن.")
          : t("What should be better? Problems and ideas are welcome.", "Was sollte besser sein? Probleme und Ideen sind willkommen.", "چه چیزی باید بهتر شود؟ ایراد و پیشنهادت را بنویس.")}
      </p>
      <div role="group">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className="mm-quiet" aria-label={`${n}/5`} aria-pressed={stars === n} onClick={() => {
              setStars(n);
              // All five open the project page at once: one click there is all a star takes.
              if (n === 5) window.open(REPO, "_blank", "noopener");
            }}>
            <Star size={20} strokeWidth={1.5} aria-hidden="true" fill={n <= stars ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <div>
        {stars === 5 && <a className="mm-primary" href={REPO} target="_blank" rel="noreferrer" onClick={() => close("never")}>{t("Open GitHub", "GitHub öffnen", "رفتن به گیت‌هاب")}</a>}
        {stars > 0 && stars < 5 && <a className="mm-quiet" href={FEEDBACK} target="_blank" rel="noreferrer" onClick={() => close(WAIT.told)}>{t("Write to us", "Schreib uns", "پیام به ما")}</a>}
        <button type="button" className="mm-quiet" onClick={() => close(stars === 5 ? "never" : WAIT.later)}>{stars === 5 ? t("Done", "Fertig", "تمام") : t("Later", "Später", "بعداً")}</button>
      </div>
    </section>
  );
}
