// The one place a topic gets its icon and colour. German and English names of the same topic share an entry.
import {
  AudioLines, BookOpen, BookOpenText, BriefcaseBusiness, ChartColumn, Clapperboard, ClipboardCheck, Clock, Coffee, Cpu, Database, Dumbbell,
  FlaskConical, GraduationCap, Handshake, Headphones, Headset, HeartPulse, House, Landmark, Leaf, Link, ListChecks, MessageCircle,
  MessagesSquare, Mic, Palette, PenLine, Plane, Presentation, Puzzle, ScrollText, ShoppingCart, SpellCheck, Speech, Tag, UserRoundCheck,
  Users, UsersRound, Utensils, Wallet, Wine, type LucideIcon,
} from "lucide-react";

export type Hue = "lavender" | "blue" | "amber" | "turquoise" | "rose" | "indigo" | "green" | "coral";
export interface Topic { icon: LucideIcon; hue: Hue }

// First match wins, so the eight categories and the longer names come first.
const TOPICS: [RegExp, LucideIcon, Hue][] = [
  [/grammati|grammar/i, SpellCheck, "lavender"],
  [/wortschatz|vocabulary/i, BookOpen, "blue"],
  [/redewendung|idiom/i, MessagesSquare, "amber"],
  [/satzbaustein|sentence pattern/i, Puzzle, "turquoise"],
  [/kollokation|collocation/i, Link, "rose"],
  [/alltag und beruf|everyday & professional/i, BriefcaseBusiness, "indigo"],
  [/gespräch und vortrag|discourse/i, Presentation, "green"],
  [/fehler|correction|error/i, ListChecks, "coral"],
  [/famil/i, Users, "rose"],
  [/freunde|friends/i, Handshake, "amber"],
  [/beruf & sap|work & sap/i, BriefcaseBusiness, "indigo"],
  [/\bsap\b/i, Database, "blue"],
  [/bewerbung|interview|salary/i, UserRoundCheck, "lavender"],
  [/diagramm|charts/i, ChartColumn, "green"],
  [/technolog/i, Cpu, "turquoise"],
  [/reisen|travel/i, Plane, "blue"],
  [/einkauf|shopping/i, ShoppingCart, "coral"],
  [/gesundheit|health/i, HeartPulse, "rose"],
  [/bildung|education/i, GraduationCap, "lavender"],
  [/allgemein|general/i, BookOpen, "blue"],
  [/soziale|social/i, MessageCircle, "amber"],
  [/gesellschaft|society/i, UsersRound, "turquoise"],
  [/politi/i, Landmark, "indigo"],
  [/finan/i, Wallet, "green"],
  [/hobb/i, Palette, "coral"],
  [/kultur|culture|film/i, Clapperboard, "rose"],
  [/sport/i, Dumbbell, "coral"],
  [/umwelt|environment/i, Leaf, "green"],
  [/wohnen|housing/i, House, "amber"],
  [/zeitmanagement|time management/i, Clock, "turquoise"],
  [/wissenschaft|science/i, FlaskConical, "indigo"],
  [/geschichten|storytelling/i, ScrollText, "lavender"],
  [/kunden|customer/i, Headset, "blue"],
  [/einladung|dinner|invitation/i, Wine, "rose"],
  [/essen|food/i, Utensils, "amber"],
  [/redefluss|fluency|pronunciation|aussprache/i, AudioLines, "turquoise"],
  [/diskussion|discussion/i, Speech, "green"],
  [/gespräch|conversation|speaking|sprechen/i, Mic, "coral"],
  [/listening|hören/i, Headphones, "blue"],
  [/reading|lesen/i, BookOpenText, "green"],
  [/writing|schreiben/i, PenLine, "indigo"],
  [/exam|prüfung/i, ClipboardCheck, "lavender"],
  [/vortrag|presentation/i, Presentation, "green"],
  [/alltag|everyday/i, Coffee, "amber"],
];

/** The icon and colour of a deck, by the last part of its name. */
export function topicOf(deck: string): Topic {
  const name = deck.split("::").pop()!;
  const hit = TOPICS.find(([re]) => re.test(name));
  return hit ? { icon: hit[1], hue: hit[2] } : { icon: Tag, hue: "lavender" };
}
