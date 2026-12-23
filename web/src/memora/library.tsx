import { useState, useEffect, lazy, Suspense } from "react";
import { ChevronLeft, ChevronRight, Download, Play, Search, Volume2 } from "lucide-react";
import { api, type DeckNode, type Stats } from "@/lib/api";
import { navigate, useLocation } from "@/lib/router";
import { topicOf } from "./icons";
import { say, hush } from "./say";
import { useText } from "./strings";
import { useLoaded, Failed, languageOf, short, inStudy, study } from "./screens";
import { StudyImportant } from "./mark";

const tools = () => import("./category-tools");
const CustomIcon = lazy(() => tools().then((x) => ({ default: x.CustomIcon })));
const CategoryActions = lazy(() => tools().then((x) => ({ default: x.CategoryActions })));
const NewCategory = lazy(() => tools().then((x) => ({ default: x.NewCategory })));
// The icons of the category tree are many, so they load with the library.
const TopicIcon = lazy(() => import("./topic-icons").then((x) => ({ default: ({ name }: { name: string }) => (x.hasTopicIcon(name) ? <x.TopicIcon name={name} /> : <Tag name={name} />) })));
const Tag = ({ name }: { name: string }) => {
  const { icon: Icon } = topicOf(name);
  return <Icon size={20} strokeWidth={1.5} aria-hidden="true" />;
};
const ICON_PREFIX = "art:lc-";
const iconOf = (d: DeckNode) => (d.icon?.startsWith(ICON_PREFIX) ? d.icon.slice(ICON_PREFIX.length) : null);

/** A category, or one of its subtopics, with its icon, progress and the count of cards in study. */
function Tile({ deck, rows, onClick, drill, label }: { deck: DeckNode; rows: NonNullable<Stats["decks"]>; onClick(): void; drill?: boolean; label?: string }) {
  const { m, n, dir } = useText();
  const { hue } = topicOf(deck.name);
  const { cards, learned } = inStudy(rows, deck.name);
  const Chevron = dir === "rtl" ? ChevronLeft : ChevronRight;
  const Action = drill ? Chevron : Play;
  return (
    <button type="button" className="mm-tile" data-hue={hue} onClick={onClick}>
      <span className="mm-icon">{iconOf(deck) ? <Suspense fallback={null}><CustomIcon name={iconOf(deck)!} /></Suspense> : <Suspense fallback={null}><TopicIcon name={short(deck.name)} /></Suspense>}</span>
      <b dir="ltr">{label ?? short(deck.name)}</b>
      <Action className="mm-go" size={16} strokeWidth={1.5} aria-hidden="true" />
      <small>{n(learned)} / {n(cards)} {m("learned")}</small>
      <span className="mm-bar"><i style={{ width: `${(100 * learned) / Math.max(1, cards)}%` }} /></span>
    </button>
  );
}

/** The cards of a topic with nothing below it, each with a button to hear it. */
function Cards({ deck }: { deck: string }) {
  const { m } = useText();
  const { data, failed, retry } = useLoaded(() => api.search(`deck:"${deck}"`, { limit: 200 }));
  useEffect(() => hush, []);
  // A note with a reverse side has two cards under one title.
  const rows = [...new Map((data?.rows ?? []).map((r) => [r.itemId, r])).values()];
  if (failed) return <Failed retry={retry} />;
  return (
    <ul className="mm-section" aria-label={m("cards")}>
      {rows.map((r) => (
        <li key={r.itemId}>
          <button type="button" className="mm-quiet" style={{ width: "100%", justifyContent: "flex-start", marginBottom: 8 }} onClick={() => say(r.title, languageOf(deck), false)}>
            <Volume2 size={18} strokeWidth={1.5} aria-hidden="true" /><bdi>{r.title}</bdi>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MemoraLibrary() {
  const { m, n, dir } = useText();
  const { data: loaded, failed, retry } = useLoaded(() => Promise.all([api.decks(), api.stats({}, 1)]));
  const data = loaded?.[0];
  const rows = loaded?.[1].decks ?? [];
  const topic = useLocation().params.get("topic");
  // Home opens a language's page; the choice stays in the address so Back returns to it.
  const asked = useLocation().params.get("lang");
  const filter = asked === "de" || asked === "en" ? asked : "all";
  const [query, setQuery] = useState("");
  const all = (data ?? []).filter((d) => !d.archived);
  const childrenOf = (d: DeckNode) => all.filter((c) => c.depth === d.depth + 1 && c.name.startsWith(`${d.name}::`));
  // Every topic opens its own page: study it, add to it, or move cards.
  const open = (d: DeckNode) => navigate(`/library?topic=${encodeURIComponent(d.name)}`);
  const addCategory = async (parent: string, form: HTMLFormElement) => {
    const name = String(new FormData(form).get("name")).replace(/:/g, " ").trim();
    if (!name) return;
    await api.createDeck(`${parent}::${name}`, true).then(() => navigate(`/library?topic=${encodeURIComponent(`${parent}::${name}`)}`), (e: Error) => alert(e.message));
  };
  const chosen = topic ? all.find((d) => d.name === topic) : undefined;
  const q = query.trim().toLowerCase();
  // A level whose folders are still empty is listed too, after the ones with cards.
  const groups = (data ?? []).filter((d) => d.depth === 0 && !d.archived && (d.cards > 0 || childrenOf(d).length))
    .sort((a, b) => Number(!a.cards) - Number(!b.cards))
    .filter((top) => filter === "all" || languageOf(top.name) === filter)
    .map((top) => ({
      top,
      // Searching reaches every subtopic; browsing shows the categories.
      shown: all.filter((d) => d.name.startsWith(`${top.name}::`) && (q ? d.name.slice(top.name.length).toLowerCase().includes(q) : d.depth === 1)),
    }))
    .filter((g) => g.shown.length);
  if (chosen) {
    return (
      <div className="mm-page" dir={dir}>
        <header className="mm-head">
          <button type="button" className="mm-quiet" onClick={() => history.back()}>
            {dir === "rtl" ? <ChevronRight size={18} strokeWidth={1.5} aria-hidden="true" /> : <ChevronLeft size={18} strokeWidth={1.5} aria-hidden="true" />}
            {m("library")}
          </button>
          <div className="mm-actions">
            <StudyImportant key={chosen.name} deck={chosen.name} />
            {!chosen.depth && <Suspense fallback={null}><NewCategory parent={chosen.name} changed={retry} /></Suspense>}
            <button type="button" className="mm-primary" onClick={() => study(chosen.name)}>
              <Play size={18} strokeWidth={1.5} aria-hidden="true" />{m("study")}
            </button>
          </div>
        </header>
        <h1 className="mm-title" dir="ltr">{short(chosen.name)}</h1>
        <Suspense fallback={null}>
          <CategoryActions key={chosen.name} deck={chosen} cards={inStudy(rows, chosen.name).cards} title={short(chosen.name)} icon={iconOf(chosen)} changed={retry} />
        </Suspense>
        <div className="mm-tiles" style={{ marginTop: 16 }}>
          {childrenOf(chosen).map((d) => <Tile key={d.id} deck={d} rows={rows} drill={!!childrenOf(d).length} onClick={() => open(d)} />)}
        </div>
        {data && !childrenOf(chosen).length && <Cards key={chosen.name} deck={chosen.name} />}
      </div>
    );
  }
  return (
    <div className="mm-page" dir={dir}>
      <header className="mm-head">
        <h1>{m("library")}</h1>
        <button type="button" className="mm-quiet" onClick={() => navigate("/packages")}><Download size={18} strokeWidth={1.5} aria-hidden="true" />{m("packages")}</button>
      </header>
      <div className="mm-tools">
        <label className="mm-search">
          <Search size={18} strokeWidth={1.5} aria-hidden="true" />
          <input type="search" aria-label={m("search")} placeholder={m("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className="mm-seg" role="group">
          {(["all", "de", "en"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={filter === v} onClick={() => navigate(v === "all" ? "/library" : `/library?lang=${v}`, { replace: true })}>
              {m(v === "all" ? "all" : v === "de" ? "german" : "english")}
            </button>
          ))}
        </div>
      </div>
      {failed && <Failed retry={retry} />}
      {!data && !failed && <p className="mm-muted" role="status">{m("loading")}</p>}
      {data && !groups.length && <p className="mm-muted">{m("none")}</p>}
      {/* Browsing shows the levels as tiles; a level opens its categories. Searching shows the matching topics. */}
      {!q && (["de", "en", null] as const).map((lang) => {
        const levels = groups.filter((g) => languageOf(g.top.name) === lang).map((g) => g.top).sort((a, b) => a.name.localeCompare(b.name));
        return !!levels.length && (
          <section key={lang ?? "other"} className="mm-section">
            {lang && <h2>{m(lang === "de" ? "german" : "english")}</h2>}
            <div className="mm-tiles">
              {levels.map((d) => <Tile key={d.id} deck={d} rows={rows} drill onClick={() => open(d)} label={short(d.name).replace(/^(Deutsch|English) /, "")} />)}
            </div>
          </section>
        );
      })}
      {q && groups.map(({ top, shown }) => (
        <section key={top.id} className="mm-section">
          <h2><bdi dir="ltr">{short(top.name)}</bdi> · {n(inStudy(rows, top.name).cards)} {m("cards")}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {top.cards > 0 && <button type="button" className="mm-quiet" onClick={() => study(top.name)}><Play size={18} strokeWidth={1.5} aria-hidden="true" />{m("study")}</button>}
            {top.cards > 0 && <StudyImportant deck={top.name} />}
            <Suspense fallback={null}><NewCategory parent={top.name} changed={retry} /></Suspense>
          </div>
          <div className="mm-tiles">
            {shown.map((d) => (
              <Tile key={d.id} deck={d} rows={rows} drill={!!childrenOf(d).length} onClick={() => open(d)}
                label={q ? d.name.slice(top.name.length + 2).split("::").map(short).join(" · ") : undefined} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

