// Interface text for the YasMemora screens. Card content keeps its own language and direction.
import { useSyncExternalStore } from "react";

export type Lang = "en" | "de" | "fa";
const KEY = "yasmemora.lang";

const TEXT = {
  home: ["Home", "Start", "خانه"],
  library: ["Library", "Bibliothek", "کتابخانه"],
  progress: ["Progress", "Fortschritt", "پیشرفت"],
  calendar: ["Calendar", "Kalender", "تقویم"],
  settings: ["Settings", "Einstellungen", "تنظیمات"],
  today: ["Today", "Heute", "امروز"],
  toStudy: ["cards to study", "Karten zu lernen", "کارت برای مطالعه"],
  done: ["done today", "heute erledigt", "امروز انجام شد"],
  streak: ["day streak", "Tage in Folge", "روز پیاپی"],
  study: ["Study now", "Jetzt lernen", "شروع مطالعه"],
  finished: ["Done for today", "Für heute fertig", "برای امروز تمام شد"],
  due: ["Due", "Fällig", "موعد"],
  new: ["New", "Neu", "جدید"],
  learned: ["Learned", "Gelernt", "آموخته"],
  german: ["German", "Deutsch", "آلمانی"],
  english: ["English", "Englisch", "انگلیسی"],
  all: ["All", "Alle", "همه"],
  search: ["Search topics", "Themen suchen", "جستجوی موضوع"],
  cards: ["cards", "Karten", "کارت"],
  open: ["Open", "Öffnen", "باز کردن"],
  none: ["Nothing matches", "Keine Treffer", "موردی پیدا نشد"],
  noDecks: ["No learning content yet", "Noch keine Lerninhalte", "هنوز محتوای آموزشی ندارید"],
  reviews30: ["Reviews, last 30 days", "Wiederholungen, letzte 30 Tage", "مرورها در ۳۰ روز گذشته"],
  forecast: ["Due in the next 14 days", "Fällig in den nächsten 14 Tagen", "موعد در ۱۴ روز آینده"],
  retention: ["Retention, last 30 days", "Behaltensquote, 30 Tage", "یادآوری در ۳۰ روز"],
  target: ["Target", "Ziel", "هدف"],
  noReviews: ["No reviews yet", "Noch keine Wiederholungen", "هنوز مروری ثبت نشده"],
  byLanguage: ["By language", "Nach Sprache", "به تفکیک زبان"],
  learning: ["Learning", "Am Lernen", "در حال یادگیری"],
  total: ["Total", "Gesamt", "کل"],
  packages: ["Learning packages", "Lernpakete", "بسته‌های آموزشی"],
  getPackages: ["Get learning packages", "Lernpakete holen", "دریافت بسته‌های آموزشی"],
  loading: ["Loading", "Lädt", "در حال بارگیری"],
  failed: ["Couldn't load. Try again", "Laden fehlgeschlagen. Erneut versuchen", "بارگیری نشد. دوباره تلاش کنید"],
} as const;

const listeners = new Set<() => void>();
export function getLang(): Lang {
  const v = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  return v === "de" || v === "fa" ? v : "en";
}
export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  listeners.forEach((f) => f());
}

/** A label outside React, for menus built on demand. */
export const label = (k: keyof typeof TEXT) => TEXT[k][getLang() === "de" ? 1 : getLang() === "fa" ? 2 : 0];

export function useText() {
  const lang = useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), getLang);
  const at = lang === "de" ? 1 : lang === "fa" ? 2 : 0;
  const locale = lang === "fa" ? "fa-IR" : lang === "de" ? "de-DE" : "en-GB";
  return { lang, locale, dir: lang === "fa" ? ("rtl" as const) : ("ltr" as const), m: (k: keyof typeof TEXT) => TEXT[k][at], n: (v: number) => new Intl.NumberFormat(locale).format(v), date: (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(d) };
}
