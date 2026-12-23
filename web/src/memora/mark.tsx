// "Important": a star on the card being studied, and a way to study only the starred cards of a category.
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { navigate } from "@/lib/router";
import { useText } from "./strings";

const TAG = "important";

export function MarkButton({ itemId, tags }: { itemId: string; tags: string[] }) {
  const { lang } = useText();
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const marked = changed[itemId] ?? tags.includes(TAG);
  const label = lang === "de" ? "Wichtig" : lang === "fa" ? "مهم" : "Important";
  return (
    <button type="button" className="mm-speed" aria-pressed={marked} aria-label={label} title={label}
      onClick={() => void api.bulkItems("tag", [itemId], marked ? { remove: [TAG] } : { add: [TAG] }).then(() => setChanged((c) => ({ ...c, [itemId]: !marked })))}>
      <Star size={18} strokeWidth={1.5} aria-hidden="true" fill={marked ? "currentColor" : "none"} />
    </button>
  );
}

/** Shown only where something is starred. */
export function StudyImportant({ deck }: { deck: string }) {
  const { lang } = useText();
  const [any, setAny] = useState(false);
  useEffect(() => {
    void api.deckTags(deck).then((r) => setAny(r.tags.includes(TAG)), () => setAny(false));
  }, [deck]);
  if (!any) return null;
  return (
    <button type="button" className="mm-quiet" onClick={() => navigate(`/study?${new URLSearchParams({ deck, q: `tag:${TAG}`, ahead: "1" })}`)}>
      <Star size={18} strokeWidth={1.5} aria-hidden="true" fill="currentColor" />
      {lang === "de" ? "Nur wichtige" : lang === "fa" ? "فقط مهم‌ها" : "Important only"}
    </button>
  );
}
