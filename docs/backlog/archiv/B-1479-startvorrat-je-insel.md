# B-1479 · Der Startvorrat ist je Insel in der Welten-Datei einstellbar, Gebäude entstehen leer

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-27
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Gründen der Burg liegen 3 Hämmer vor der Burg (fester Wert `HAMMERS` in `island/founding.rs`).

## Ziel

Ob es einen Startvorrat gibt und wie groß er ist, steht je Insel in der Welten-Datei. Ohne Angabe entstehen Gebäude leer und alles muss gebaut werden.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Vor der Umsetzung zu klären: Ohne Start-Hämmer trägt nach der Gründung niemand Gold und Holz zur Burg, weil das Tragen einen Hammer braucht. Ohne Gold lässt sich kein Baumeister ausbilden, der den ersten Hammer mitbringt.

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Die Welten-Datei bestimmt je Insel die Zahl der Start-Werkzeuge.
- **AC-02** Eine Insel ohne Startvorrat lässt sich von der Gründung bis zur ersten Werkstatt spielen (Test).

## Offene Fragen

Wie kommt ohne Start-Hammer das Startgold zum Monarchen (🧑)? Was gehört außer Werkzeug zum Startvorrat (🧑)?

## Notizen

2026-12-27, Entscheidung (Claude): Die Welten-Datei kennt je Insel `startHammers`. Ohne Angabe bleibt es bei 3, damit sich nichts ungefragt ändert. Bei 0 legt die Burg zum Tagesbeginn einen Ersatzhammer ab.
