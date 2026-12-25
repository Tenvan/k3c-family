# NW3 · CLI · Hinweise zu Rufhorn und Ausbau, Kronenraub nach dem Laden, letzte ruhige Musikstücke

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1243, B-1251, B-1008, B-936, B-1432, B-1434
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Von den Befunden des Spieltests vom 2026-11-22 sind Turmschützen, Pfeilflug, Tageszeile und Bildrate mit der gemalten Welt gelöst. Übrig sind die Erklärungen am Horn und am Ausbau; aus dem Klang-Nachlauf fehlen vier Stücke.

## Ziel

Das Spiel erklärt sich an Horn, Turm und Mauer selbst, und kein Stück klingt mehr nach 8 Bit. Am Ende sichtbar: Hinweise in der Zeile über dem Fluss.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1243 › Anforderungen
- B-1251 › Anforderungen
- B-1008 › Anforderungen
- B-936 › Anforderungen
- B-1432 › Anforderungen
- B-1434 › Anforderungen

## Nicht-Ziele

Regeln und Preise ändern.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/audio/**`, `rust/crates/k3c-sim/src/combat/spots.rs`, `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-room/**`, `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`, `docs/rules/klang.md`
- **Abhängig von:** NW10
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** spielstand

B-1407 (TI2) ändert denselben Speicher-Code, darum nicht gleichzeitig umsetzen.

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Am Horn, am Turm und an der Mauer steht, was fehlt (B-1243/AC-01, AC-02, B-1251/AC-01, AC-02).
- **AC-02** Alle Musik ist selbst erzeugt (B-936/AC-01).
- **AC-03** 🧑 Ralf nimmt Hinweise und Musik ab (B-1243/AC-03, B-936/AC-02).
- **AC-04** Die Krone liegt nach dem Laden am Boden (B-1008/AC-01, AC-02, AC-03).
- **AC-05** Jedes Gebäude hat ein Info-Schild mit Tafel (B-1432/AC-01, AC-02, AC-03).
- **AC-06** 🧑 Ralf gefallen Schild und Tafel (B-1432/AC-04).
- **AC-07** Am Schiff öffnet ein kurzer Druck die Seekarte, Halten bezahlt den Laderaum (B-1434/AC-01, AC-02, AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Hinweise zu Horn, Turm und Mauer, Laderaum am Schiff (AC-01, AC-07)
- Krone im Spielstand (AC-04)
- Vier Musikstücke, Hörprobe in der Vorschau (AC-02)
- Info-Schilder und Tafel an Gebäuden (AC-05), Skizzen in der Vorschau vorab
- Review (AC-01 bis AC-07)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
