// Which voice reads and how fast. Kept on this device.
import { useEffect, useState } from "react";
import { backLanguage, rate, setBackLanguage, setRate, type Back } from "./rate";
import { languageOf } from "./screens";
import { hush, setDeck } from "./say";
import { choose, chosen, downloaded } from "./tts";
import { navigate } from "@/lib/router";
import { useText } from "./strings";

export function Speed({ deck }: { deck?: string }) {
  const { lang } = useText();
  const [value, setValue] = useState(rate);
  useEffect(() => setDeck(deck ?? ""), [deck]);
  // Leaving the study screen silences it.
  useEffect(() => hush, []);
  return (
    <select className="mm-speed" aria-label={lang === "de" ? "Sprechtempo" : lang === "fa" ? "سرعت پخش" : "Speaking speed"} value={value} onChange={(e) => { setRate(Number(e.target.value)); setValue(Number(e.target.value)); }}>
      {[0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5].map((r) => <option key={r} value={r}>{r}×</option>)}
    </select>
  );
}

/** Changes the reading voice for both languages; the last entry opens the downloads. */
export function VoiceSwitch() {
  const { lang } = useText();
  const t = (en: string, de: string, fa: string) => (lang === "de" ? de : lang === "fa" ? fa : en);
  const [current, setCurrent] = useState(() => (chosen().de ?? chosen().en)?.parts.style);
  const voices = downloaded();
  const pick = (style: string) => {
    const voice = voices.find((v) => v.voice.parts.style === style)?.voice;
    if (!voice) return navigate("/packages");
    choose("de", voice);
    choose("en", voice);
    setCurrent(style);
  };
  return (
    <select className="mm-speed" aria-label={t("Voice", "Stimme", "صدا")} value={voices.some((v) => v.voice.parts.style === current) ? current : ""} onChange={(e) => pick(e.target.value)}>
      {!voices.some((v) => v.voice.parts.style === current) && <option value="" disabled>{t("Voice", "Stimme", "صدا")}</option>}
      {voices.map((v) => <option key={v.voice.parts.style} value={v.voice.parts.style}>{v.female ? t("♀ Female", "♀ Frau", "♀ زن") : t("♂ Male", "♂ Mann", "♂ مرد")}</option>)}
      <option value="more">{t("Download voices…", "Stimmen laden…", "دانلود صدا…")}</option>
    </select>
  );
}

/** Which language stands behind the cards: the other one, Persian, or both. */
export function BackSwitch({ deck }: { deck?: string }) {
  const { lang } = useText();
  const [value, setValue] = useState(backLanguage);
  const other = languageOf(deck ?? "") === "en" ? "DE" : "EN";
  const label = lang === "de" ? "Sprache der Rückseite" : lang === "fa" ? "زبان پشت کارت" : "Language behind the card";
  return (
    <select className="mm-speed" aria-label={label} title={label} value={value} onChange={(e) => { setBackLanguage(e.target.value as Back); setValue(e.target.value as Back); }}>
      <option value="both">{other} + فا</option>
      <option value="other">{other}</option>
      <option value="fa">فا</option>
    </select>
  );
}
