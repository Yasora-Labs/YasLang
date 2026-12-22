import { navigate } from "@/lib/router";
// Loads the speech engine only when something is first read aloud.
let deckLang: "de" | "en" = "de";
/** Cards that don't name a language are read in the language of the deck being studied. */
export const setDeck = (deck: string) => void (deckLang = deck.startsWith("English") ? "en" : "de");

// A card is untrusted: it may post as often and as much as it likes, so the limits live here.
export function say(text: string, asked: unknown, auto: boolean) {
  const lang = asked === "de" || asked === "en" ? asked : deckLang;
  void import("./tts").then(({ speak }) => {
    // Only a real tap may raise a message.
    if (speak(text.slice(0, 600), lang) || auto || !navigator.userActivation?.isActive) return;
    if (confirm(`Cards are read aloud after you download a ${lang === "de" ? "German" : "English"} voice. Open the voices now?`)) navigate("/packages");
  });
}
