# LM5 · DEV · Vorschläge ohne volles Rendern

- **Status:** geplant
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Siehe B-1303.

## Ziel

Vorschläge zu Figuren erscheinen in Sekunden. Am Ende sichtbar: Vorschlag am Monarchen ohne minutenlanges Warten.

## Beteiligte und Zielgruppen

🧑 als Designer.

## Anforderungen

B-1303 › Anforderungen.

## Nicht-Ziele

Renderer beschleunigen.

## Regeln und Einschränkungen

Wie in B-1303.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`
- **Abhängig von:** LM3
- **Braucht 🧑:** Freigabe
- **Sperre:** –

## Beispiele

Siehe B-1303.

## Ausnahme- und Fehlerfälle

Siehe B-1303.

## Akzeptanzkriterien

- **AC-01** B-1303/AC-01 und AC-02.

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
