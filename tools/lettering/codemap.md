# tools/lettering/

## Responsibility

Zeichnet die eigenen Schriften des Spiels aus Code: `public/schrift/k3c-feder.ttf` (Text, Menüs, Anzeige) und `public/schrift/k3c-feder-titel.ttf` (Titel, Auswahl). Aufruf `task gen:lettering`.

## Design

- `glyphs/`: jedes Zeichen als Folge von Breitfeder-Zügen; `nib.ts` (Feder), `kit.ts` (Bausteine), `faces.ts` (die zwei Schnitte).
- `field.ts` und `fit.ts`: Züge zu überlappungsfreien Umrissen aus Kurven.
- `spacing.ts`: Seitenränder und Unterschneidung aus den Formen; `font.ts` und `ttf.ts`: Zeichensatz und TTF-Datei.

## Flow

`main.ts` baut je Schnitt alle Zeichen, rechnet Abstände und schreibt die Datei nur bei Änderung. Gleicher Code ergibt byte-gleiche Dateien (`lettering.test.ts` vergleicht mit den eingecheckten).

## Integration

Das Spiel lädt beide Schriften in `rust/crates/k3c-game/src/art/library.rs`. Herkunft und Lizenz stehen in `public/schrift/README.md`.
