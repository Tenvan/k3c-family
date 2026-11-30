# LM7 · DEV · Modell und Laufzeit per Klick laden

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

Siehe B-1308: Laufzeit nur von Hand, Download-Liste leer.

## Ziel

Laufzeit und Modelle lassen sich im Studio per Klick laden wie in orgaCapture. Am Ende sichtbar: Karte „Laufzeit“ mit llama.cpp-Download, drei Gemma-Modelle zum Herunterladen.

## Beteiligte und Zielgruppen

🧑 im Studio.

## Anforderungen

B-1308 › Anforderungen.

## Nicht-Ziele

B-1308 › Nicht-Ziele.

## Regeln und Einschränkungen

Wie in B-1308.

- **Bereich:** wie B-1308
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme AC-06
- **Sperre:** –

## Beispiele

Siehe B-1308.

## Ausnahme- und Fehlerfälle

Siehe B-1308.

## Akzeptanzkriterien

- **AC-01** B-1308/AC-01 bis AC-05.
- **AC-02** B-1308/AC-06 (🧑).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM7.1 | `LM7.1-laufzeit-modelle-laden.md` | Umsetzung | autonom | fertig |
| LM7.2 | `LM7.2-modell-ordner-waehlbar.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
