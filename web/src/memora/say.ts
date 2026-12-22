// Loads the speech engine only when something is first read aloud.
let deckLang: "de" | "en" = "de";
/** Cards that don't name a language are read in the language of the deck being studied. */
export const setDeck = (deck: string) => void (deckLang = deck.startsWith("English") ? "en" : "de");

export function say(text: string, asked: unknown, auto: boolean) {
  const lang = asked === "de" || asked === "en" ? asked : deckLang;
  void import("./tts").then(({ speak }) => {
    // Autoplay stays quiet without a voice; a tap says what is missing.
    if (!speak(text, lang) && !auto) alert(lang === "de" ? "Download a German voice first: Library, Learning packages." : "Download an English voice first: Library, Learning packages.");
  });
}
