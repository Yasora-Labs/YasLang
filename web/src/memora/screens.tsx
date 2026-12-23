// Home, Library, Progress and the navigation of YasMemora, on the same API every platform serves.
import { useEffect, useState } from "react";
import { CalendarDays, ChartColumn, Download, House, Languages, Library, Play, RotateCw, Settings } from "lucide-react";
import { Logo } from "@/components/logo";
import { api, type DeckNode, type Stats } from "@/lib/api";
import { navigate } from "@/lib/router";
import { PETALS } from "./petals";
import { Rating } from "./rating";
import { VoiceSwitch } from "./speed";
import { setLang, useText, type Lang } from "./strings";

export const NAV = [
  ["/", "home", House],
  ["/library", "library", Library],
  ["/stats", "progress", ChartColumn],
  ["/agenda", "calendar", CalendarDays],
  ["/settings", "settings", Settings],
] as const;

export function MemoraNav({ path }: { path: string }) {
  const { m, dir } = useText();
  return (
    <nav className="mm-nav" dir={dir} aria-label="YasMemora">
      <div className="mm-brand"><Logo className="size-10" /> YasMemora</div>
      {NAV.map(([to, key, Icon]) => (
        <button key={to} type="button" aria-current={path === to ? "page" : undefined} onClick={() => navigate(to)}>
          <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
          <span>{m(key)}</span>
        </button>
      ))}
    </nav>
  );
}

/** Loads once per mount and again when the window regains focus, so counts follow a study session. */
export function useLoaded<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    load().then((d) => live && (setData(d), setFailed(false)), () => live && setFailed(true));
    return () => void (live = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);
  useEffect(() => {
    const again = () => setRound((r) => r + 1);
    window.addEventListener("focus", again);
    return () => window.removeEventListener("focus", again);
  }, []);
  return { data, failed, retry: () => setRound((r) => r + 1) };
}

export function Failed({ retry }: { retry(): void }) {
  const { m } = useText();
  return <button type="button" className="mm-quiet" onClick={retry}><RotateCw size={18} strokeWidth={1.5} aria-hidden="true" />{m("failed")}</button>;
}

type Word = (key: "german" | "english") => string;
/** "German B2" for a language's level deck, else the deck's own name. */
const titleOf = (m: Word, name: string) => {
  const code = languageOf(name);
  return code ? m(code === "de" ? "german" : "english") + (/ [ABC]\d$/.exec(name) ?? "") : short(name);
};
/** The language a top-level deck teaches, from its name. */
export const languageOf = (name: string) => (/deutsch|german/i.test(name) ? "de" : /english|englisch/i.test(name) ? "en" : null);
/** The top-level decks of one language together; any other deck stands alone. */
const byLanguage = (decks: DeckNode[]) => {
  const groups = new Map<string, DeckNode[]>();
  for (const d of decks) {
    const key = languageOf(d.name) ?? d.name;
    groups.set(key, [...(groups.get(key) ?? []), d]);
  }
  return [...groups.values()].map((list) => [languageOf(list[0].name), list] as const);
};
export const short = (name: string) => name.split("::").pop()!.replace(/^Reza /, "").replace(/^\d+\s+/, "");
export const study = (deck: string) => navigate(`/study?deck=${encodeURIComponent(deck)}`);
const toStudy = (d: DeckNode) => d.new + d.learning + d.review;
/** Cards in study under a deck. Stats leaves out suspended cards, so a switched-off reverse side isn't counted twice. */
export function inStudy(rows: NonNullable<Stats["decks"]>, name: string) {
  let cards = 0, learned = 0;
  for (const r of rows) if (r.deck === name || r.deck.startsWith(`${name}::`)) (cards += r.cards), (learned += r.cards - r.new);
  return { cards, learned };
}
export const tops = (decks: DeckNode[]) => decks.filter((d) => d.depth === 0 && !d.archived && d.cards > 0);

/** Days in a row with at least one review, counted back from today (or from yesterday before today's first). */
function streakOf(days: Stats["days"]) {
  const list = [...days].sort((a, b) => b.day.localeCompare(a.day));
  let i = list.length && !list[0].reviews ? 1 : 0;
  let run = 0;
  while (i < list.length && list[i].reviews) run++, i++;
  return run;
}

export function MemoraHome() {
  const { m, n, dir, lang, date } = useText();
  const { data, failed, retry } = useLoaded(async () => {
    const [decks, stats] = await Promise.all([api.decks(), api.stats({}, 365)]);
    return { decks: tops(decks), rows: stats.decks ?? [], streak: streakOf(stats.days) };
  });
  const left = data?.decks.reduce((s, d) => s + toStudy(d), 0) ?? 0;
  const done = data?.decks.reduce((s, d) => s + d.doneToday, 0) ?? 0;
  const petals = done + left ? Math.floor((5 * done) / (done + left)) : 0;
  const next = data?.decks.find((d) => toStudy(d) > 0);
  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head">
        <div>
          <h1>{m("today")}</h1>
          <p>{date(new Date(), { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <VoiceSwitch />
        <label className="mm-quiet">
        <Languages size={18} strokeWidth={1.5} aria-hidden="true" />
        <select className="mm-select" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="en">English</option>
          <option value="de">Deutsch</option>
          <option value="fa">فارسی</option>
        </select>
        </label>
        </div>
      </header>
      <Rating />
      {failed && <Failed retry={retry} />}
      {!data && !failed && <p className="mm-muted" role="status">{m("loading")}</p>}
      {data && !data.decks.length && (
        <div className="mm-today mm-glass">
          <svg className="mm-meter" viewBox="10 8 88 88" aria-hidden="true">{PETALS.map((d, i) => <path key={i} d={d} />)}<circle cx="54" cy="54" r="9" /></svg>
          <div>
            <p className="mm-muted">{m("noDecks")}</p>
            <button type="button" className="mm-primary" style={{ marginTop: 12 }} onClick={() => navigate("/packages")}>
              <Download size={18} strokeWidth={1.5} aria-hidden="true" />{m("getPackages")}
            </button>
          </div>
        </div>
      )}
      {data && !!data.decks.length && (
        <>
          <div className="mm-today mm-glass">
            <svg className="mm-meter" viewBox="10 8 88 88" role="img" aria-label={`${n(done)} / ${n(done + left)}`}>
              {PETALS.map((d, i) => <path key={i} d={d} data-on={i < petals || undefined} />)}
              <circle cx="54" cy="54" r="9" />
            </svg>
            <div>
              <div className="mm-figure">{n(left)}</div>
              <div className="mm-muted">{m("toStudy")}</div>
              <div className="mm-muted">{n(done)} {m("done")} · {n(data.streak)} {m("streak")}</div>
              <button type="button" className="mm-primary" style={{ marginTop: 12 }} disabled={!next} onClick={() => next && study(next.name)}>
                <Play size={18} strokeWidth={1.5} aria-hidden="true" />
                {next ? m("study") : m("finished")}
              </button>
            </div>
          </div>
          <section className="mm-section mm-queues">
            {byLanguage(data.decks).map(([code, decks]) => {
              const sum = (f: (d: DeckNode) => number) => decks.reduce((s, d) => s + f(d), 0);
              const title = code ? m(code === "de" ? "german" : "english") : titleOf(m, decks[0].name);
              return (
                <article key={code ?? decks[0].id} className="mm-queue mm-glass">
                  <h3>{title}</h3>
                  <p className="mm-muted" dir="ltr">{decks.map((d) => / [ABC]\d$/.exec(d.name)?.[0].trim() ?? short(d.name)).join(" · ")} — {n(sum((d) => inStudy(data.rows, d.name).cards))} {m("cards")}</p>
                  <div className="mm-counts">
                    <div><b>{n(sum((d) => d.learning + d.review))}</b><span>{m("due")}</span></div>
                    <div><b>{n(sum((d) => d.new))}</b><span>{m("new")}</span></div>
                    <div><b>{n(sum((d) => inStudy(data.rows, d.name).learned))}</b><span>{m("learned")}</span></div>
                  </div>
                  <button type="button" className="mm-quiet" onClick={() => navigate(code ? `/library?lang=${code}` : `/library?topic=${encodeURIComponent(decks[0].name)}`)}>
                    <Library size={18} strokeWidth={1.5} aria-hidden="true" />{m("open")}
                  </button>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}


function Bars({ values, days, quiet }: { values: number[]; days: string[]; quiet?: boolean }) {
  const { n, date } = useText();
  const max = Math.max(1, ...values);
  const day = (d: string) => date(new Date(`${d}T12:00:00`), { day: "numeric", month: "short" });
  return (
    <div dir="ltr">
      <div className="mm-chart" role="img" aria-label={days.map((d, i) => `${day(d)}: ${values[i]}`).join(", ")}>
        {values.map((v, i) => <i key={days[i]} data-quiet={quiet || undefined} title={`${day(days[i])}: ${n(v)}`} style={{ height: `${(100 * v) / max}%` }} />)}
      </div>
      <div className="mm-axis"><span>{days.length ? day(days[0]) : ""}</span><span>{n(max)}</span><span>{days.length ? day(days.at(-1)!) : ""}</span></div>
    </div>
  );
}

export function MemoraProgress() {
  const { m, n, dir } = useText();
  const { data, failed, retry } = useLoaded(async () => {
    const [stats, decks, settings] = await Promise.all([api.stats({}, 30), api.decks(), api.settings()]);
    const languages = await Promise.all(tops(decks).map(async (d) => ({ name: d.name, stats: await api.stats({ deck: d.name }, 30) })));
    return { stats, languages, target: settings.desiredRetention };
  });
  const pct = (v: number | null) => (v == null ? "–" : `${n(Math.round(v * 100))}%`);
  const s = data?.stats;
  const history = s ? [...s.days].sort((a, b) => a.day.localeCompare(b.day)).slice(-30) : [];
  const ahead = s?.forecast.slice(0, 14) ?? [];
  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head"><h1>{m("progress")}</h1></header>
      {failed && <Failed retry={retry} />}
      {!data && !failed && <p className="mm-muted" role="status">{m("loading")}</p>}
      {data && s && (
        <>
          <div className="mm-stats mm-glass">
            <div><div className="mm-figure">{pct(s.trueRetention.rate)}</div><div className="mm-muted">{m("retention")}</div></div>
            <div><div className="mm-figure">{pct(data.target)}</div><div className="mm-muted">{m("target")}</div></div>
            <div><div className="mm-figure">{n(s.cards.total - s.cards.new)}</div><div className="mm-muted">{m("learned")} / {n(s.cards.total)}</div></div>
          </div>
          <section className="mm-section mm-glass">
            <h2>{m("reviews30")}</h2>
            {history.some((d) => d.reviews) ? <Bars values={history.map((d) => d.reviews)} days={history.map((d) => d.day)} /> : <p className="mm-muted">{m("noReviews")}</p>}
          </section>
          <section className="mm-section mm-glass">
            <h2>{m("forecast")}</h2>
            <Bars quiet values={ahead.map((d) => d.due)} days={ahead.map((d) => d.day)} />
          </section>
          <section className="mm-section mm-glass">
            <h2>{m("byLanguage")}</h2>
            <table className="mm-table">
              <thead><tr><th scope="col" /><th scope="col">{m("learned")}</th><th scope="col">{m("learning")}</th><th scope="col">{m("retention")}</th><th scope="col">{m("total")}</th></tr></thead>
              <tbody>
                {data.languages.map(({ name, stats }) => (
                  <tr key={name}>
                    <td>{titleOf(m, name)}</td>
                    <td>{n(stats.cards.total - stats.cards.new)}</td>
                    <td>{n(stats.cards.learning)}</td>
                    <td>{pct(stats.trueRetention.rate)}</td>
                    <td>{n(stats.cards.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
