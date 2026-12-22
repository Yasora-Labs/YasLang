// Loads the speech engine only when something is first read aloud.
let deckLang: "de" | "en" = "de";
/** Cards that don't name a language are read in the language of the deck being studied. */
export const setDeck = (deck: string) => void (deckLang = deck.startsWith("English") ? "en" : "de");

// A card is untrusted: it may post as often and as much as it likes, so the limits live here.
let warned = false;
export function say(text: string, asked: unknown, auto: boolean) {
  const lang = asked === "de" || asked === "en" ? asked : deckLang;
  void import("./tts").then(({ speak }) => {
    // Only a real tap may raise a message, and only once.
    if (speak(text.slice(0, 600), lang) || auto || warned || !navigator.userActivation?.isActive) return;
    warned = true;
    alert(lang === "de" ? "Download a German voice first: Library, Learning packages." : "Download an English voice first: Library, Learning packages.");
  });
}
