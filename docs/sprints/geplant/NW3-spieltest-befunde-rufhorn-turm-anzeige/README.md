# NW3 · CLI · Info-Schilder, Häuser im Hub mit Abstand, letzte ruhige Musikstücke

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-936, B-1432
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Aus dem Klang-Nachlauf fehlen vier Stücke. Gebäude erklären sich nicht, und Häuser im Hub überdecken sich.

## Ziel

Kein Stück klingt mehr nach 8 Bit, jedes Haus ist ganz zu sehen und erklärt sich. Am Ende sichtbar: Info-Schilder im Hub.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-936 › Anforderungen
- B-1432 › Anforderungen

## Nicht-Ziele

Regeln und Preise ändern.

## Regeln und Einschränkungen

Läuft nur auf dem Hauptrechner, Ralf entscheidet dort über Grafik und Klang. Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/{hud,props,audio}/**`, `rust/crates/{k3c-data,k3c-level}/src/**`, `rust/crates/k3c-sim/src/{world,hub,island}/**`, `tools/soundpaint/**`, `tools/paint/**`, `data/**`, `public/audio/**`, `docs/rules/**`
- **Abhängig von:** NW14
- **Braucht 🧑:** Entscheidung, Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Alle Musik ist selbst erzeugt (B-936/AC-01).
- **AC-02** Jedes Gebäude hat ein Info-Schild mit Tafel (B-1432/AC-01 bis AC-03).
- **AC-03** Entfällt: Häuser im Hub liegen seit 2026-12-26 in NW17 (B-1437).
- **AC-04** 🧑 Ralf nimmt Musik und Schild ab (B-936/AC-02, B-1432/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Vier Musikstücke, Hörprobe in der Vorschau (AC-01)
- Info-Schilder und Tafel an Gebäuden (AC-02)
- Review (AC-01, AC-02, AC-04)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
