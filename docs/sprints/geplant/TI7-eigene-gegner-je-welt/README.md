# TI7 · PAP · Eigene Gegner je Welt

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** PAP
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (Auftrag 🧑 2027-01-01)

## Ausgangslage

Siehe B-1591: Bis auf vier Figuren sehen die Gegner in jeder Welt aus wie im Königswald.

## Ziel

Ägypten, Sengoku und Britannien haben eigene Gegner. Am Ende sichtbar: In jeder der drei Welten greifen andere Figuren an.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am Fernseher; Abnahme durch 🧑.

## Anforderungen

- B-1591 › Anforderungen

## Nicht-Ziele

Neue Werte und Fähigkeiten (Balancing gesperrt), eigene Endbosse je Welt.

## Regeln und Einschränkungen

Nur Bild und Name ändern sich.

- **Bereich:** `tools/paint/assets/foes-nil/**`, `tools/paint/assets/foes-sengoku/**`, `tools/paint/assets/foes-britannien/**`, `data/worlds/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/actors/**`, `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1591.

## Ausnahme- und Fehlerfälle

Siehe B-1591.

## Akzeptanzkriterien

- **AC-01** Alle Figuren sind gemalt und im Spiel (B-1591/AC-01, AC-02).
- **AC-02** Werte und Speichergrenze bleiben (B-1591/AC-03, AC-04).
- **AC-03** Die Vorschau zeigt jeden Gegner (B-1591/AC-05).
- **AC-04** 🧑 Ralf gefallen die Gegner (B-1591/AC-06).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
