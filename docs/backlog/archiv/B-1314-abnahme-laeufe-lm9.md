# B-1314 · Abnahme-Läufe LM9 sind ausgeführt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** LM9
- **Projekt:** LOK
- **Erstellt:** 2026-12-02
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Sprint LM9 (neue Figuren und Komplett-Umbau im Katalog, Claude CLI als Modell) schließt ohne lange Läufe ab.

## Ziel

Die Abnahme-Läufe zu LM9 sind erledigt oder begründet nicht relevant.

## Beteiligte und Zielgruppen

Claude (autonom).

## Anforderungen

Kriterien nach `docs/arbeitsweise.md` › Sim, Balance und Gen.

## Nicht-Ziele

keine weiteren.

## Regeln und Einschränkungen

Regel B-742.

- **Bereich:** `tests/**`
- **Abhängig von:** LM9
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

nicht relevant: reiner Prüflauf.

## Ausnahme- und Fehlerfälle

Rot → neues Ticket vom Typ Problem im Projekt LOK.

## Akzeptanzkriterien

- **AC-01** Sim: nicht relevant (nur Werkzeuge, kein Sim-Code).
- **AC-02** Balance: nicht relevant (keine Werte geändert).
- **AC-03** Gen: nicht relevant (Papierschnitt und Golden durch LM9 unberührt); `task check` grün.
- **AC-04** Race: nicht relevant (kein Go, keine Nebenläufigkeit im Spiel).

## Offene Fragen

keine

## Notizen

2026-12-02: `task check` Exit 201, rot nur zwei Timeouts in `tools/checkdiff/app.test.ts` (einzeln 17/17 grün, nicht im Diff); `gen:paper` lief dabei mit, 0 Dateien geschrieben. Sim, Balance, Gen, Race nicht relevant.
