# Schrift des nativen Spiels

`k3c.ttf` ist **Go Regular** (Go-Schriftfamilie, Bigelow & Holmes) in der Fassung des Go-Moduls
`golang.org/x/image v0.45.0` (`font/gofont/ttfs/Go-Regular.ttf`, unverändert kopiert, 148672 Bytes).
Lizenz: BSD-3-Clause, Text in `LICENSE` (Vermerk aus `font/gofont/ttfs/README` des Moduls: Bigelow & Holmes Inc. und Google Inc.). Kein Download aus dem Netz.

Geladen von `native/k3c-game/art` (`DefaultFontPath`, `StrictFont` an). Es fehlen `▮ ▯ ▶ ◀` (Ersatz: HUD-Sprint NG13).

## Eigene Schriften: K3C Feder

`k3c-feder.ttf` (Text, Menüs, Anzeige) und `k3c-feder-titel.ttf` (Titel, Überschriften, gewählter Menüpunkt: kräftigere Feder,
Versalien mit Zierschwüngen) sind **eigene Werke** dieses Projekts. Sie entstehen vollständig aus Code: Jedes Zeichen steht
als Folge von Breitfeder-Zügen in `tools/lettering/glyphs/`, der Generator rechnet daraus Umrisse, Seitenränder und
Unterschneidung und schreibt die TTF-Datei. Kein Zeichen ist aus einer fremden Schrift abgezeichnet oder ausgemessen;
übernommen ist nur die Zeilenhöhe von Go Regular (945 über und 211 unter der Grundlinie bei 1000 je Geviert), damit
vorhandene Layouts passen. Lizenz wie das Spiel.

Neu erzeugen: `task gen:lettering` (deterministisch; `tools/lettering/lettering.test.ts` vergleicht byte-genau mit den
eingecheckten Dateien). Enthalten sind A bis Z, a bis z, die Akzentbuchstaben aus Latin-1, ß, gleich breite Ziffern,
Satzzeichen, Rechenzeichen, Pfeile und Formen (auch `▮ ▯ ▶ ◀ ◄ ►`) und die neun Schriftzeichen der Sengoku-Welt.
