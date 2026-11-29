# B-1301 · Abnahme-Läufe LM1 sind ausgeführt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** offen
- **Sprint:** LM1
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Sprint LM1 (Katalog aufräumen, Einstellungsseite für lokale Modelle) schließt ohne lange Läufe ab.

## Ziel

Die Abnahme-Läufe zu LM1 sind erledigt oder begründet nicht relevant.

## Beteiligte und Zielgruppen

Claude (autonom).

## Anforderungen

Kriterien nach `docs/arbeitsweise.md` › Sim, Balance und Gen.

## Nicht-Ziele

Manuelle Abnahme B-1297/AC-05 (🧑).

## Regeln und Einschränkungen

Regel B-742.

- **Bereich:** `tests/**`
- **Abhängig von:** LM1
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

nicht relevant: reiner Prüflauf.

## Ausnahme- und Fehlerfälle

Rot → neues Ticket vom Typ Problem im Projekt LOK.

## Akzeptanzkriterien

- **AC-01** Sim: nicht relevant (LM1 ändert nur Studio-Werkzeug).
- **AC-02** Balance: nicht relevant (keine Werte geändert).
- **AC-03** Gen: nicht relevant (keine Specs und kein Renderer geändert); `check_run task:test` grün.

## Offene Fragen

keine

## Notizen

–
