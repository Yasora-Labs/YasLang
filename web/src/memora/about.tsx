// Who makes the app, and what else they make. Only products with a public page are linked.
import { useText } from "./strings";

const ORG = "https://github.com/Yasora-Labs";
const OTHERS = [
  { name: "YasNava", url: `${ORG}/YasNava-Support`, en: "Multimedia playback. In development.", de: "Medienwiedergabe. In Entwicklung.", fa: "پخش چندرسانه‌ای. در دست توسعه." },
  { name: "YasForma", url: `${ORG}/YasForma`, en: "Documents to editable Markdown. Alpha.", de: "Dokumente als bearbeitbares Markdown. Alpha.", fa: "تبدیل سند به Markdown قابل ویرایش. نسخه‌ی آلفا." },
  { name: "YasGuard", url: `${ORG}/YasGuard`, en: "Coordinates AI coding agents locally.", de: "Koordiniert KI-Programmieragenten lokal.", fa: "هماهنگی محلی ایجنت‌های برنامه‌نویسی." },
];

export function AboutYasora() {
  const { lang } = useText();
  const t = (x: { en: string; de: string; fa: string }) => x[lang === "de" || lang === "fa" ? lang : "en"];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-medium">Yasora Labs</p>
      <p className="text-muted-foreground">
        {t({ en: "An independent software project that builds open-source tools and apps.", de: "Ein unabhängiges Softwareprojekt für Open-Source-Werkzeuge und Apps.", fa: "یک پروژه‌ی نرم‌افزاری مستقل که ابزارها و برنامه‌های متن‌باز می‌سازد." })}
      </p>
      <ul className="flex flex-col gap-2">
        {OTHERS.map((p) => (
          <li key={p.name}>
            <a href={p.url} target="_blank" rel="noreferrer" className="font-medium underline-offset-2 hover:underline">{p.name}</a>
            <span className="text-muted-foreground"> · {t(p)}</span>
          </li>
        ))}
      </ul>
      <a href={ORG} target="_blank" rel="noreferrer" className="font-medium underline-offset-2 hover:underline">github.com/Yasora-Labs</a>
    </div>
  );
}
