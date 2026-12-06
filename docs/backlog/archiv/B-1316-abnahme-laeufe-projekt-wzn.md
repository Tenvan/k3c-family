# B-1316 · Abnahme-Läufe Projekt WZN

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** WN4
- **Projekt:** WZN
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Projekt WZN schließt Werkzeug- und Spiel-Nachläufe ab; Sim- und Gen-Läufe laufen nicht in den Sessions (B-742).

## Ziel

Die offenen Gen-Läufe der WZN-Sprints sind nachgeholt.

## Beteiligte und Zielgruppen

Claude (autonom, nachts), Ralf für Befunde.

## Anforderungen

Nimmt die Gen-Anteile aus B-1229, B-1269, B-1286, B-1013, B-1029, B-1178, B-1190 und B-1267 auf.

## Nicht-Ziele

Sim und Balance (Sperre 2026-11-11), Abnahmen am Gerät.

## Regeln und Einschränkungen

- **Bereich:** `public/grafik/**`, `tests/paperAssets.test.ts`
- **Abhängig von:** WN1, WN2, WN3, WN4
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** golden

## Beispiele

nicht relevant.

## Ausnahme- und Fehlerfälle

Rot → neues Ticket vom Typ Problem.

## Akzeptanzkriterien

- **AC-01** Sim: `verschoben (Sperre 2026-11-11)`.
- **AC-02** Balance: `verschoben (Sperre 2026-11-11)`.
- **AC-03** Gen: `check_run task:test` (samt `gen:paper` und Golden) grün.
- **AC-04** Race: nicht relevant, `check:race` gibt es nicht mehr (Go entfernt).

## Offene Fragen

keine

## Notizen

Lauf 2026-12-05 auf `origin/main` (271083590): `check_run task:test` Exit 0, 4 min 30 s (AC-03 erfüllt). AC-01 und AC-02: verschoben (Sperre 2026-11-11). AC-04: nicht relevant.

Aufgenommen und verworfen (reine Läufe): B-1013, B-1029, B-1291. Gen-Anteil damit erledigt, die Abnahmen von Ralf bleiben offen in: B-1178, B-1190, B-1267, B-1286.
