# B-895 · Die Workbench bleibt nach einer Stunde mit parallelen Prüfläufen unter 500 MiB

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** live
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-11-14
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

2026-11-14, 16:12: Die Workbench-EXE läuft (Backend antwortet, MCP-Aufrufe ok), das Fenster zeigt aber nichts mehr. `workbench_resources`: Renderer `msedgewebview2.exe` 1,29 GiB, Trend Kinder-RSS +1,16 GiB/h über 40 min; Backend nur 197 MiB RSS. Gleichzeitig liefen zwei Agenten mit 11 `check_run`-Läufen (19,5 GiB Allokation, Prüflauf-Text 313 KiB) und vielen Planungs-Aufrufen. Vermutet (ungeprüft): Die Oberfläche hält Live-Daten ohne Grenze (MCP-Seite: Live-Statistik und check_run-Auswertung aus B-862, Konsole/Logs, Prüflauf-Ausgaben) oder Abos werden nicht abgemeldet.

## Ziel

Die Oberfläche der Workbench bleibt auch nach Stunden bedienbar.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Eine Stunde messen, während zwei Schleifen `check_run` laufen.
- Liegt der Wert über 500 MiB, Ursache beheben und neu messen.

## Nicht-Ziele

Begrenzte Puffer und Warnung im Log, beides ist gebaut (WZ60).

## Regeln und Einschränkungen

Klasse A. Oberflächen nach Atomic Design über `@webkit`.

- **Bereich:** `tools/k3c-workbench/frontend/src/**`, `rust/tools/crates/k3c-workbench/src/resmon/**`
- **Abhängig von:** NW12
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Start 180 MiB, nach einer Stunde 260 MiB: erfüllt.

## Ausnahme- und Fehlerfälle

Bricht die Messung ab, zählt sie nicht.

## Akzeptanzkriterien

- **AC-01** Ein Test simuliert 10 000 Live-Ereignisse und prüft, dass die Puffer begrenzt bleiben (erfüllt, WZ60).
- **AC-02** Die Notizen nennen Speicher zu Beginn und nach einer Stunde, der Wert liegt unter 500 MiB.
- **AC-03** Überschreitet der Renderer die Grenze, erscheint ein 🤒-Eintrag im Log (erfüllt, WZ60).

## Offene Fragen

keine

## Notizen

2026-12-08 (NW1.6, autonom): AC-01 und AC-03 sind durch WZ60 erfüllt und gegengeprüft. Offen: AC-02, die 1-Stunden-Messung des Renderers im Fenster (zwei parallele check_run-Schleifen, Nachweis im Ergebnis). Ticket bleibt dazu eingeplant/offen.

2026-12-24, NAC aufgeräumt: Geprüft, gilt weiter: Offen ist nur AC-02, die Messung über eine Stunde.

2026-12-24, AB1/BAL11 aufgeräumt: Auf die offene Messung gekürzt, von AB1 nach NW6 verschoben.
