# LM7 · DEV · Modell und Laufzeit per Klick laden

- **Status:** erledigt
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** B-1308, B-1309
- **Start-Commit:** 3a2444551
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-02 Chat (rückwirkend, Abschluss LOK)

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

Wie in B-1308 und B-1309.

- **Bereich:** wie B-1308 und B-1309
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme AC-02, AC-04
- **Sperre:** –

## Beispiele

Siehe B-1308.

## Ausnahme- und Fehlerfälle

Siehe B-1308.

## Akzeptanzkriterien

- **AC-01** B-1308/AC-01 bis AC-05.
- **AC-02** B-1308/AC-06 (🧑).
- **AC-03** B-1309/AC-01 bis AC-04.
- **AC-04** B-1309/AC-05 (🧑).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM7.1 | `LM7.1-laufzeit-modelle-laden.md` | Umsetzung | autonom | fertig |
| LM7.2 | `LM7.2-modell-ordner-waehlbar.md` | Umsetzung | autonom | fertig |
| LM7.3 | `LM7.3-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-02 (rückwirkend): AC-01 und AC-03 geprüft (Ergebnisse LM7.1, LM7.2, Review LM7.3); Code seit #923 auf `main`.
AC-02 (B-1308/AC-06) und AC-04 (B-1309/AC-05) abgenommen: 🧑 2026-12-02. Kein Abnahme-Ticket nötig (kein Sim-, Balance- oder Gen-Bezug).
