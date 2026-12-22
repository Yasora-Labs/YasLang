// Managing your own categories. Loaded only on demand, to keep the first screen small.
import { useState } from "react";
import { api, type DeckNode } from "@/lib/api";
import { navigate } from "@/lib/router";
import { useText } from "./strings";
import {
  Book, BookOpen, BookMarked, Library, GraduationCap, School, Pencil, PenLine, NotebookPen, FileText, ScrollText, Languages, Globe, Map, MapPin, Compass, Flag, MessageCircle, MessagesSquare, Mic, Headphones, Speech, Megaphone, Phone, Mail, Send, AtSign, Users, User, Handshake, Heart, Smile, Laugh, Frown, Baby, House, Building2, Hotel, Store, ShoppingCart, ShoppingBag, Shirt, Gift, Utensils, Coffee, Wine, Apple, Cake, Pizza, Plane, Train, Car, Bus, Bike, Ship, Luggage, Ticket, Mountain, TreePine, Leaf, Flower2, Sun, Moon, Cloud, Snowflake, Waves, PawPrint, Dog, Cat, Fish, Bird, BriefcaseBusiness, Presentation, ChartColumn, ChartPie, TrendingUp, Wallet, CreditCard, Banknote, PiggyBank, Landmark, Scale, Gavel, Newspaper, Code, Terminal, Cpu, Database, Server, Network, Bot, BrainCircuit, Smartphone, Laptop, Wifi, Shield, Lock, Wrench, Hammer, Cog, FlaskConical, Atom, Microscope, Calculator, Sigma, Ruler, Stethoscope, Pill, HeartPulse, Syringe, Dumbbell, Trophy, Medal, Target, Gamepad2, Puzzle, Music, Palette, Camera, Film, Theater, Clapperboard, Tv, Radio, Clock, Calendar, Bell, Lightbulb, Star, Sparkles, Zap, Flame, Rocket, Key, Tag, ListChecks, Plus, Trash2, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "book": Book, "book-open": BookOpen, "book-marked": BookMarked, "library": Library, "graduation-cap": GraduationCap, "school": School, "pencil": Pencil, "pen-line": PenLine, "notebook-pen": NotebookPen, "file-text": FileText, "scroll-text": ScrollText, "languages": Languages, "globe": Globe, "map": Map, "map-pin": MapPin, "compass": Compass, "flag": Flag, "message-circle": MessageCircle, "messages-square": MessagesSquare, "mic": Mic, "headphones": Headphones, "speech": Speech, "megaphone": Megaphone, "phone": Phone, "mail": Mail, "send": Send, "at-sign": AtSign, "users": Users, "user": User, "handshake": Handshake, "heart": Heart, "smile": Smile, "laugh": Laugh, "frown": Frown, "baby": Baby, "house": House, "building2": Building2, "hotel": Hotel, "store": Store, "shopping-cart": ShoppingCart, "shopping-bag": ShoppingBag, "shirt": Shirt, "gift": Gift, "utensils": Utensils, "coffee": Coffee, "wine": Wine, "apple": Apple, "cake": Cake, "pizza": Pizza, "plane": Plane, "train": Train, "car": Car, "bus": Bus, "bike": Bike, "ship": Ship, "luggage": Luggage, "ticket": Ticket, "mountain": Mountain, "tree-pine": TreePine, "leaf": Leaf, "flower2": Flower2, "sun": Sun, "moon": Moon, "cloud": Cloud, "snowflake": Snowflake, "waves": Waves, "paw-print": PawPrint, "dog": Dog, "cat": Cat, "fish": Fish, "bird": Bird, "briefcase-business": BriefcaseBusiness, "presentation": Presentation, "chart-column": ChartColumn, "chart-pie": ChartPie, "trending-up": TrendingUp, "wallet": Wallet, "credit-card": CreditCard, "banknote": Banknote, "piggy-bank": PiggyBank, "landmark": Landmark, "scale": Scale, "gavel": Gavel, "newspaper": Newspaper, "code": Code, "terminal": Terminal, "cpu": Cpu, "database": Database, "server": Server, "network": Network, "bot": Bot, "brain-circuit": BrainCircuit, "smartphone": Smartphone, "laptop": Laptop, "wifi": Wifi, "shield": Shield, "lock": Lock, "wrench": Wrench, "hammer": Hammer, "cog": Cog, "flask-conical": FlaskConical, "atom": Atom, "microscope": Microscope, "calculator": Calculator, "sigma": Sigma, "ruler": Ruler, "stethoscope": Stethoscope, "pill": Pill, "heart-pulse": HeartPulse, "syringe": Syringe, "dumbbell": Dumbbell, "trophy": Trophy, "medal": Medal, "target": Target, "gamepad2": Gamepad2, "puzzle": Puzzle, "music": Music, "palette": Palette, "camera": Camera, "film": Film, "theater": Theater, "clapperboard": Clapperboard, "tv": Tv, "radio": Radio, "clock": Clock, "calendar": Calendar, "bell": Bell, "lightbulb": Lightbulb, "star": Star, "sparkles": Sparkles, "zap": Zap, "flame": Flame, "rocket": Rocket, "key": Key, "tag": Tag,
};

export function CustomIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? Tag;
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />;
}

function IconPicker({ value, onPick }: { value: string | null; onPick(name: string): void }) {
  return (
    <div className="mm-icons mm-glass">
      {Object.keys(ICONS).map((name) => (
        <button key={name} type="button" aria-label={name} title={name} aria-pressed={value === name} onClick={() => onPick(name)}>
          <CustomIcon name={name} />
        </button>
      ))}
    </div>
  );
}

const WORDS = {
  newCategory: ["New category", "Neue Kategorie", "دسته‌ی جدید"],
  add: ["Add", "Hinzufügen", "افزودن"],
  editCategory: ["Edit category", "Kategorie bearbeiten", "ویرایش دسته"],
  rename: ["Rename", "Umbenennen", "تغییر نام"],
  deleteCategory: ["Delete category and its cards", "Kategorie und Karten löschen", "حذف دسته و کارت‌هایش"],
  addCard: ["Add card", "Karte hinzufügen", "کارت جدید"],
  manageCards: ["Move or copy cards", "Karten verschieben oder kopieren", "انتقال یا کپی کارت‌ها"],
  cards: ["cards", "Karten", "کارت"],
} as const;
function useWords() {
  const { lang } = useText();
  return (key: keyof typeof WORDS) => WORDS[key][lang === "de" ? 1 : lang === "fa" ? 2 : 0];
}
const go = (name: string) => navigate(`/library?topic=${encodeURIComponent(name)}`);
const clean = (form: HTMLFormElement) => String(new FormData(form).get("name")).replace(/:/g, " ").trim();
const fail = (e: Error) => alert(e.message);
const size = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;

export function NewCategory({ parent, changed }: { parent: string; changed(): void }) {
  const m = useWords();
  const [open, setOpen] = useState(false);
  if (!open) return <div className="mm-actions"><button type="button" className="mm-quiet" onClick={() => setOpen(true)}><Plus {...size} />{m("newCategory")}</button></div>;
  return (
    <form className="mm-actions" onSubmit={(e) => {
      e.preventDefault();
      const name = clean(e.currentTarget);
      if (name) void api.createDeck(`${parent}::${name}`, true).then(() => (changed(), go(`${parent}::${name}`)), fail);
    }}>
      <input className="mm-select" name="name" autoFocus required maxLength={60} aria-label={m("newCategory")} placeholder={m("newCategory")} />
      <button type="submit" className="mm-primary"><Plus {...size} />{m("add")}</button>
    </form>
  );
}

export function CategoryActions({ deck, cards, title, icon, changed }: { deck: DeckNode; cards: number; title: string; icon: string | null; changed(): void }) {
  const m = useWords();
  const [editing, setEditing] = useState(false);
  return (
    <>
      <div className="mm-actions">
        <button type="button" className="mm-quiet" onClick={() => navigate(`/deck?name=${encodeURIComponent(deck.name)}&add=1`)}><Plus {...size} />{m("addCard")}</button>
        <button type="button" className="mm-quiet" onClick={() => navigate(`/browse?q=${encodeURIComponent(`deck:"${deck.name}"`)}`)}><ListChecks {...size} />{m("manageCards")}</button>
        <button type="button" className="mm-quiet" aria-expanded={editing} onClick={() => setEditing(!editing)}><Pencil {...size} />{m("editCategory")}</button>
      </div>
      {editing && (
        <section className="mm-section">
          <form className="mm-actions" onSubmit={(e) => {
            e.preventDefault();
            const leaf = clean(e.currentTarget);
            const next = `${deck.name.slice(0, deck.name.lastIndexOf("::") + 2)}${leaf}`;
            if (leaf) void api.updateDeck(deck.name, { name: next }).then(() => (changed(), go(next)), fail);
          }}>
            <input className="mm-select" name="name" required maxLength={60} defaultValue={deck.name.split("::").pop()} aria-label={m("rename")} />
            <button type="submit" className="mm-primary">{m("rename")}</button>
            <button type="button" className="mm-quiet" onClick={() => {
              if (confirm(`${m("deleteCategory")}: ${title} (${cards} ${m("cards")})?`)) void api.deleteDeck(deck.name, true).then(() => (changed(), navigate("/library")), fail);
            }}><Trash2 {...size} />{m("deleteCategory")}</button>
          </form>
          <IconPicker value={icon} onPick={(name) => void api.updateDeck(deck.name, { icon: `art:lc-${name}` }).then(changed, fail)} />
        </section>
      )}
    </>
  );
}
