# B-1338 · Musik folgt der Tageszeit, Gefahr kündigt sich an, der Wald klingt lebendig

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM3
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Spiel hat Platzhalter-Musik, harte Übergänge und keine Umgebungsklänge. Ralf hat die Klangproben in der Vorschau (K40, K46 bis K49, K51) bestätigt und will den Kampf leiser und dünner, die Warnung davor deutlich.

## Ziel

Das Spiel klingt wie die bestätigten Proben: Musik nach Tageszeit, Warnung vor dem Angriff, leiser Kampf, dazu Wald, Fluss und Feuer.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Generator für Musik und Umgebung aus Code (bun), fester Seed, Ausgabe als OGG unter `public/audio/`.
- Morgen und Tag Laute und Flöte, Abend und Nacht Harfe und Streicher; Menüstück im Hauptmenü.
- Übergang der Tageszeit: 4,5 s aus, neues Stück ab 1 s vor Ende mit 1,5 s ein.
- Warnung sofort bei Gefahr, möglichst 16 s vor Sichtkontakt; Kampfmusik 16,4 s nach Beginn der Warnung, 2,7 s ein, -28 LUFS; Entwarnung beim Tod des letzten Gegners.
- Umgebung in Schichten nach Ort und Tageszeit: Vögel, Grillen, Blätter, Wind, Fluss, Feuer; alle Pegel weich nachgeführt, in der Pause gedämpft.
- Dekodieren außerhalb des Takts, kein Ruckler beim Wechsel.

## Nicht-Ziele

Neue Effekte je Zauber und Gegner; Musik anderer Welten.

## Regeln und Einschränkungen

Entscheidung 015. Nur selbst erzeugte Klänge, nichts aus Kingdom Two Crowns. Keine neue Abhängigkeit. Die eingefrorenen Goldens bleiben; der Vergleich von `data/sounds.json` mit dem Go-Stand bekommt eine begründete Ausnahme im Test.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `rust/crates/k3c-platform/src/backend/sound.rs`, `rust/crates/k3c-data/src/sounds.rs`, `data/sounds.json`, `public/audio/**`, `tools/soundpaint/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Abend am Fluss: Harfe, Grillen setzen ein, das Lagerfeuer knistert lauter, je näher der König kommt.

## Ausnahme- und Fehlerfälle

Datei fehlt: eine Meldung im Log, das Spiel läuft ohne diesen Klang weiter. Kein Tongerät: stumm.

## Akzeptanzkriterien

- **AC-01** Test: Musik je Tageszeit, Warnung, Kampf und Entwarnung in den genannten Zeiten.
- **AC-02** Test: Umgebungspegel folgen Ort und Tageszeit ohne Sprung, Pause dämpft.
- **AC-03** Messung: Lautheit je Stück liegt im Zielwert, keine Übersteuerung, Schleifen ohne Knacken.
- **AC-04** Test: Dekodieren blockiert den Takt nicht.
- **AC-05** Ein Mitschnitt „ein Tag im Spiel“ steht in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
