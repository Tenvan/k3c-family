# B-1177 · Das Backend liefert je Welt-Wert Einheit und Min/Max, damit die Werte-Tabelle Regler und Bereichsprüfung beim Tippen bietet

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** WN4
- **Projekt:** WZN
- **Erstellt:** 2026-11-20
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Werte-Tabelle im Welten-Editor (`frontend/src/world/WorldValues.tsx`, WZ62.7) prüft Eingaben nach Typ (Zahl, Ja/Nein, Text, Liste). Einheit und zulässiger Bereich je Feld kennt sie nicht, weil `worldValues` (`internal/world/values.go`) nur Datei, Pfad, Basiswert und Override liefert. Den Bereich prüft erst der Server beim Schreiben (`docs/rules/welten.md` § 1).

## Ziel

Jedes Feld der Werte-Tabelle trägt Einheit (z. B. Gold, Units, Sekunden) und, wo bekannt, Min und Max. Die Tabelle zeigt die Einheit, bietet Regler plus Zahl und meldet Bereichsverletzungen schon beim Tippen.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Metadaten kommen aus einer Quelle in `data/` oder der Engine, nicht aus Heuristik im Frontend.
- Felder ohne Metadaten bleiben wie heute bedienbar.
- Die Prüfung im Backend bleibt maßgeblich.

## Nicht-Ziele

Neue Werte oder Regeln, Balancing.

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`, Entscheidungen (`docs/decisions/`), Domäne, Komplexitäts-Budget, Verträge (Protokoll, Spielstand).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `pfad/**`, `pfad/datei.go` (alle Dateien, die das Ticket anfasst; Sammeldateien wie `docs/backlog/README.md` nicht nennen)
- **Abhängig von:** – (nur IDs: B-000, SP00, SP00.1; der andere Stand muss erledigt und gemergt sein)
- **Braucht 🧑:** – (oder Freigabe | Entscheidung | Abnahme | Gerät; `–` heißt vollständig autonom)
- **Größe:** S (S = eine Session, M = zwei bis drei, L = vor der Freigabe in Tickets je Teil zerlegen)
- **Sperre:** – (oder golden | protokoll | spielstand | deps | taskfile | exe)

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Rust-Test: Zahlenfelder tragen eine Einheit aus dem Backend; ohne Metadaten fehlt das Feld.
- **AC-02** Rust-Test: Min/Max nur dort, wo die Engine eine Grenze prüft.
- **AC-03** Rust-Test: Jede gemeldete Grenze entspricht der Prüfung der Spiel-EXE.
- **AC-04** Vitest: Die Tabelle zeigt die Einheit, meldet Verletzungen beim Tippen und sendet ungültige Werte nicht.
- **AC-05** Vitest: Regler plus Zahl nur bei bekanntem Min und Max; ohne Metadaten wie bisher.

## Offene Fragen

keine

## Notizen

Umgesetzt WN4.3: eine Quelle `world/value_meta.rs`, die die Prüfungen der Engine spiegelt (`grenzen_wie_engine` sichert sie ab; überspringt sich bei veralteter EXE). Einheiten nur bei eindeutigen Feldnamen.
