// How fast card recordings play. Kept on this device and handed to the card frame.
import { useEffect, useState } from "react";
import { rate, setRate } from "./rate";
import { setDeck } from "./say";
import { useText } from "./strings";

export function Speed({ deck }: { deck?: string }) {
  const { lang } = useText();
  const [value, setValue] = useState(rate);
  useEffect(() => setDeck(deck ?? ""), [deck]);
  return (
    <select className="mm-speed" aria-label={lang === "de" ? "Sprechtempo" : lang === "fa" ? "سرعت پخش" : "Speaking speed"} value={value} onChange={(e) => { setRate(Number(e.target.value)); setValue(Number(e.target.value)); }}>
      {[0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5].map((r) => <option key={r} value={r}>{r}×</option>)}
    </select>
  );
}
