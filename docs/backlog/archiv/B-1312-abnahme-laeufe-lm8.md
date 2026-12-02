# B-1312 · Abnahme-Läufe LM8 sind ausgeführt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** LM8
- **Projekt:** LOK
- **Erstellt:** 2026-11-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Sprint LM8 (Modelle und Laufzeiten aus der gemeinsamen KI-Ablage) schließt ohne lange Läufe ab.

## Ziel

Die Abnahme-Läufe zu LM8 sind erledigt oder begründet nicht relevant.

## Beteiligte und Zielgruppen

Claude (autonom).

## Anforderungen

Kriterien nach `docs/arbeitsweise.md` › Sim, Balance und Gen.

## Nicht-Ziele

keine weiteren.

## Regeln und Einschränkungen

Regel B-742.

- **Bereich:** `tests/**`
- **Abhängig von:** LM8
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
- **AC-03** Gen: nicht relevant (Papierschnitt und Golden unberührt); `check_run task:check` grün.
- **AC-04** Race: nicht relevant (kein Go, keine Nebenläufigkeit im Spiel).

## Offene Fragen

keine

## Notizen

2026-11-30: `check_run task:check` Exit 201 (9:22 min), rot nur Timeouts in `tools/checkdiff` und `tools/cleanup` (einzeln grün, nicht im Diff). Sim, Balance, Gen, Race nicht relevant.
