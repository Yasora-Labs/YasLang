# Content roadmap (assessment, 2026-12-22)

## Today

The collection has 600 learning units per language, mirrored German and English: B2 390, C1 210. Grammar 60, Active Vocabulary 140, Idioms 70, Sentence Patterns 80, Collocations 70, Everyday & Professional 100, Discourse & Presentations 50, Personal Corrections 30. Work & SAP has 114 units, Technology & AI only 5. There is no A1, A2 or B1 content and no Persian text.

## Removing the owner's name

Public packages (3.0.1) hold 570: the 30 Personal Corrections units are the owner's own mistakes and are left out.

The name is in the deck names ("Reza Deutsch B2-C1", "Reza English B2-C1" and their subdecks), the two card type names and the `Source` field of all 1,200 notes. Renaming keeps note and card ids, so progress survives. It needs a one-time rename for existing collections, new package deck names (the app detects installed packages by deck name) and package version 3.1.0.

## More content

1. Split by level: one package per language and level (B2 and C1 first, from the existing `Level` field), then B1, A2, A1.
2. Job packages with their own decks: Software Development, AI, SAP, ABAP.
3. Grow thin areas, Grammar first.

Write new cards as original text, or from sources whose licence allows redistribution (Wiktionary CC BY-SA, Tatoeba CC BY), with attribution. Do not copy publisher or exam-board word lists. Every batch needs a duplicate check and a review by a fluent speaker before release.

## Persian and other languages

An optional translation field per language (`MeaningFA`, example translations), shown right to left when the learner turns it on. Ship translations as separate optional packages so the base ones stay small.

## Audio

German: Piper Thorsten (CC0). English needs a new voice with redistributable training data before any English audio can ship. Persian voices need a licence check.

## Tooling

Obscura is a headless browser for web scraping (Apache-2.0). It does not write cards, and scraped dictionary or course pages usually may not be redistributed, so it is not needed here.
