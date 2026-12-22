// Home, Library, Progress and the navigation of YasMemora, on the same API every platform serves.
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Briefcase, CalendarDays, ChartColumn, House, Library, Link2, Mic, PenLine, Puzzle, Settings, SpellCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { api, type DeckNode, type Stats } from "@/lib/api";
import { navigate } from "@/lib/router";
import { PETALS } from "./petals";
import { setLang, useText, type Lang } from "./strings";

const NAV = [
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
      <div className="mm-brand"><Logo className="size-7" /> YasMemora</div>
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
function useLoaded<T>(load: () => Promise<T>) {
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

function Failed({ retry }: { retry(): void }) {
  const { m } = useText();
  return <button type="button" className="mm-quiet" onClick={retry}>{m("failed")}</button>;
}

/** The language a top-level deck teaches, from its name. */
const languageOf = (name: string) => (/deutsch|german/i.test(name) ? "de" : /english|englisch/i.test(name) ? "en" : null);
const short = (name: string) => name.split("::").pop()!.replace(/^Reza /, "").replace(/^\d+\s+/, "");
const study = (deck: string) => navigate(`/study?deck=${encodeURIComponent(deck)}`);
const toStudy = (d: DeckNode) => d.new + d.learning + d.review;
/** Cards in study under a deck. Stats leaves out suspended cards, so a switched-off reverse side isn't counted twice. */
function inStudy(rows: NonNullable<Stats["decks"]>, name: string) {
  let cards = 0, learned = 0;
  for (const r of rows) if (r.deck === name || r.deck.startsWith(`${name}::`)) (cards += r.cards), (learned += r.cards - r.new);
  return { cards, learned };
}
const tops = (decks: DeckNode[]) => decks.filter((d) => d.depth === 0 && !d.archived && d.cards > 0);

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
        <select className="mm-quiet" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="en">English</option>
          <option value="de">Deutsch</option>
          <option value="fa">فارسی</option>
        </select>
      </header>
      {failed && <Failed retry={retry} />}
      {data && !data.decks.length && <p className="mm-muted">{m("noDecks")}</p>}
      {data && !!data.decks.length && (
        <>
          <div className="mm-today">
            <svg className="mm-meter" viewBox="10 8 88 88" role="img" aria-label={`${n(done)} / ${n(done + left)}`}>
              {PETALS.map((d, i) => <path key={i} d={d} data-on={i < petals || undefined} />)}
              <circle cx="54" cy="54" r="9" />
            </svg>
            <div>
              <div className="mm-figure">{n(left)}</div>
              <div className="mm-muted">{m("toStudy")}</div>
              <div className="mm-muted">{n(done)} {m("done")} · {n(data.streak)} {m("streak")}</div>
              <button type="button" className="mm-primary" style={{ marginTop: 12 }} disabled={!next} onClick={() => next && study(next.name)}>
                {next ? m("study") : m("finished")}
              </button>
            </div>
          </div>
          <section className="mm-section mm-queues">
            {data.decks.map((d) => {
              const code = languageOf(d.name);
              return (
                <article key={d.id} className="mm-queue">
                  <h3>{code === "de" ? m("german") : code === "en" ? m("english") : short(d.name)}</h3>
                  <div className="mm-counts">
                    <div><b>{n(d.learning + d.review)}</b><span>{m("due")}</span></div>
                    <div><b>{n(d.new)}</b><span>{m("new")}</span></div>
                    <div><b>{n(inStudy(data.rows, d.name).learned)}</b><span>{m("learned")}</span></div>
                  </div>
                  <button type="button" className="mm-quiet" disabled={!toStudy(d)} onClick={() => study(d.name)}>
                    {toStudy(d) ? m("study") : m("finished")}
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

const ICONS: [RegExp, typeof BookOpen][] = [
  [/gramm/i, SpellCheck],
  [/wortschatz|vocab/i, BookOpen],
  [/redewend|idiom/i, Mic],
  [/satz|sentence/i, Puzzle],
  [/collocat|verbind/i, Link2],
  [/beruf|business|work|sap/i, Briefcase],
];
const iconOf = (name: string) => ICONS.find(([re]) => re.test(name))?.[1] ?? PenLine;

export function MemoraLibrary() {
  const { m, n, dir } = useText();
  const { data: loaded, failed, retry } = useLoaded(() => Promise.all([api.decks(), api.stats({}, 1)]));
  const data = loaded?.[0];
  const rows = loaded?.[1].decks ?? [];
  const [filter, setFilter] = useState<"all" | "de" | "en">("all");
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tops(data ?? [])
      .filter((top) => filter === "all" || languageOf(top.name) === filter)
      .map((top) => {
        const under = (data ?? []).filter((d) => !d.archived && d.name.startsWith(`${top.name}::`));
        // Searching reaches every subtopic; browsing shows one level.
        const shown = under.filter((d) => (q ? d.name.slice(top.name.length).toLowerCase().includes(q) : d.depth === 1));
        return { top, shown: under.length || q ? shown : [top] };
      })
      .filter((g) => g.shown.length);
  }, [data, filter, query]);
  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head"><h1>{m("library")}</h1></header>
      <div className="mm-tools">
        <input type="search" aria-label={m("search")} placeholder={m("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mm-seg" role="group">
          {(["all", "de", "en"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>
              {m(v === "all" ? "all" : v === "de" ? "german" : "english")}
            </button>
          ))}
        </div>
      </div>
      {failed && <Failed retry={retry} />}
      {data && !groups.length && <p className="mm-muted">{m("none")}</p>}
      {groups.map(({ top, shown }) => (
        <section key={top.id} className="mm-section">
          <h2 dir="ltr">{short(top.name)} · {n(inStudy(rows, top.name).cards)} {m("cards")}</h2>
          <div className="mm-tiles">
            {shown.map((d) => {
              const Icon = iconOf(d.name);
              const { cards, learned } = inStudy(rows, d.name);
              return (
                <button key={d.id} type="button" className="mm-tile" onClick={() => study(d.name)}>
                  <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
                  <b dir="ltr">{query ? d.name.slice(top.name.length + 2).split("::").map(short).join(" · ") : short(d.name)}</b>
                  <small>{n(learned)} / {n(cards)} {m("learned")}</small>
                  <span className="mm-bar"><i style={{ width: `${(100 * learned) / Math.max(1, cards)}%` }} /></span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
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
      {data && s && (
        <>
          <div className="mm-stats">
            <div><div className="mm-figure">{pct(s.trueRetention.rate)}</div><div className="mm-muted">{m("retention")}</div></div>
            <div><div className="mm-figure">{pct(data.target)}</div><div className="mm-muted">{m("target")}</div></div>
            <div><div className="mm-figure">{n(s.cards.total - s.cards.new)}</div><div className="mm-muted">{m("learned")} / {n(s.cards.total)}</div></div>
          </div>
          <section className="mm-section">
            <h2>{m("reviews30")}</h2>
            {history.some((d) => d.reviews) ? <Bars values={history.map((d) => d.reviews)} days={history.map((d) => d.day)} /> : <p className="mm-muted">{m("noReviews")}</p>}
          </section>
          <section className="mm-section">
            <h2>{m("forecast")}</h2>
            <Bars quiet values={ahead.map((d) => d.due)} days={ahead.map((d) => d.day)} />
          </section>
          <section className="mm-section">
            <h2>{m("byLanguage")}</h2>
            <table className="mm-table">
              <thead><tr><th scope="col" /><th scope="col">{m("learned")}</th><th scope="col">{m("learning")}</th><th scope="col">{m("retention")}</th><th scope="col">{m("total")}</th></tr></thead>
              <tbody>
                {data.languages.map(({ name, stats }) => (
                  <tr key={name}>
                    <td>{languageOf(name) === "de" ? m("german") : languageOf(name) === "en" ? m("english") : short(name)}</td>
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
