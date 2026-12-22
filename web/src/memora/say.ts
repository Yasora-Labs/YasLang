import { navigate } from "@/lib/router";
// Loads the speech engine only when something is first read aloud.
let deckLang: "de" | "en" = "de";
/** Cards that don't name a language are read in the language of the deck being studied. */
export const setDeck = (deck: string) => {
  deckLang = deck.startsWith("English") ? "en" : "de";
  void import("./tts").then(({ warm }) => warm(deckLang));
};

export const hush = () => void import("./tts").then(({ stop }) => stop());

// A card is untrusted: it may post as often and as much as it likes, so the limits live here.
// Measured from when the dialog closes, so queued card messages cannot reopen it.
let quietUntil = 0;
export function say(text: string, asked: unknown, auto: boolean) {
  const lang = asked === "de" || asked === "en" ? asked : deckLang;
  void import("./tts").then(({ speak }) => {
    // Only a real tap may raise a message.
    if (speak(text.slice(0, 600), lang) || auto || Date.now() < quietUntil || !navigator.userActivation?.isActive) return;
    const open = confirm(`Cards are read aloud after you download a ${lang === "de" ? "German" : "English"} voice. Open the voices now?`);
    quietUntil = Date.now() + 30_000;
    if (open) navigate("/packages");
  });
}
