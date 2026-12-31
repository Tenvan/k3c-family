# B-1582 · Zusatztasten am Controller lösen weitere Fähigkeiten aus

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-31, Ralf: „Der hat noch 6 zusätzliche Tasten. Man könnte die Primärtasten belegen wie bisher, und alle zusätzlichen aktiven Fähigkeiten legt man auf alle Zusatztasten, die du auslesen kannst. Controller, die das unterstützen, können das verwenden, alle anderen halt nicht.“ Heute gibt es vier Plätze für aktive Fähigkeiten (LB, RB, LT, Steuerkreuz hoch); wer mehr lernt, kann die übrigen nicht auslösen.

## Ziel

Wer einen Controller mit Zusatztasten hat, löst damit weitere gelernte Fähigkeiten aus.

## Beteiligte und Zielgruppen

Spieler mit solchen Controllern.

## Anforderungen

- Die bisherige Belegung bleibt.
- Die fünfte und jede weitere aktive Fähigkeit liegt der Reihe nach auf den Zusatztasten, die Windows meldet.
- Ohne Zusatztasten ändert sich nichts.

## Nicht-Ziele

Freie Tastenbelegung, Umprogrammieren des Controllers.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-platform/src`, `rust/crates/k3c-game/src/input`, `rust/crates/k3c-game/src/hud`, `rust/crates/k3c-sim/src/monarch`, `docs/rules/monarch.md`
- **Abhängig von:** B-1575
- **Braucht 🧑:** Messung am Gerät, Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein Zauberer mit fünf aktiven Fähigkeiten löst die fünfte mit der ersten Zusatztaste aus.

## Ausnahme- und Fehlerfälle

Sendet eine Zusatztaste nur die Kopie einer normalen Taste, kann das Spiel sie nicht unterscheiden; sie wirkt dann wie diese.

## Akzeptanzkriterien

- **AC-01** Gemessen: Welche Nummern die Zusatztasten am Gerät von Ralf melden.
- **AC-02** Test: Weitere Fähigkeiten liegen der Reihe nach auf den gemeldeten Zusatztasten, die vier Plätze bleiben.
- **AC-03** Der Tasten-Test zeigt gedrückte Zusatztasten.
- **AC-04** 🧑 Ralf löst eine fünfte Fähigkeit mit einer Zusatztaste aus.

## Offene Fragen

- Melden sich die sechs Zusatztasten einzeln oder nur als Kopie? Die Messung entscheidet, ob und wie gebaut wird.

## Notizen

Spielstand und Simulation erlauben heute höchstens vier Plätze (`island/save_parse.rs`, `monarch/mod.rs`). Der Pro Controller meldet Windows in seiner einfachen Betriebsart vermutlich nur 16 Tasten, davon sind 14 bekannt.
