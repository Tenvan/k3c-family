# B-1115 · Ein Mausklick wählt in der Werte-Seite (F10) die Stelle in der Welt

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** RSU
- **Erstellt:** 2026-11-19
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`game/devvalues.rs` kann die Stelle in der Welt nicht per Maus wählen, weil `InputState` weder Zeiger noch Klick liefert.

## Ziel

Werte einer Stelle lassen sich beim Anspielen mit einem Klick ablesen.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Die Plattform meldet Zeiger und Linksklick.
- Ein Klick auf der Werte-Seite wählt Spieler und Stelle unter dem Zeiger, auch zu zweit.

## Nicht-Ziele

Bildschirmfoto mit F12 (B-1345), Maus im normalen Spiel.

## Regeln und Einschränkungen

Klasse A.

- **Bereich:** `rust/crates/k3c-platform/**`, `rust/crates/k3c-game/src/game/devvalues.rs`
- **Abhängig von:** B-1094
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Ein Klick setzt die Auswahl auf Spieler und Welt-x der Zelle unter dem Zeiger.
- **AC-02** Test: Außerhalb der Werte-Seite ändert ein Klick nichts.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Der F12-Teil steckt in B-1345 und ist hier gestrichen.
