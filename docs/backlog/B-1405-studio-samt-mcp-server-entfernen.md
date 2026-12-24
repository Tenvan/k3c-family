# B-1405 · Das Studio ist samt MCP-Server entfernt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW12
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „KI-Einsatz für Game-Anpassungen nur noch in Sessions im Dialog mit Claude oder anderen Chats, Studio kann komplett raus.“ Das Studio besteht aus `tools/k3c-studio` (rund 18.000 Zeilen Oberfläche), dem Crate `k3c-studio` und dem Crate `k3c-assetkit` (zusammen rund 54.000 Zeilen Rust). Die Workbench nutzt aus `k3c-assetkit` nur das Modul `ticket`.

## Ziel

Weniger Code und kürzere Prüfläufe; Anpassungen laufen im Gespräch, die Vorschau zeigt das Ergebnis.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Oberfläche, Backend, MCP-Server `k3c-studio` (Port 5181), EXE, Symbol und Dienst sind entfernt.
- Das Modul `ticket` zieht nach `k3c-workbench` um, danach entfällt `k3c-assetkit`; gemeinsamer Code, den nur das Studio nutzte, entfällt in `k3c-kit` und `tools/webkit`.
- `.mcp.json`, `.claude/settings.json`, `.claude/launch.json`, Taskfiles, CI, `services.json`, `tools/checkdiff` und die Tests der Wurzel kennen das Studio nicht mehr.
- Dateien, die nur das Studio las (`data/asset-prompts.json`, `data/assets-recherche.json`, `data/assets-vorschlaege.json`), entfallen, sobald kein anderer Leser gefunden ist.

## Nicht-Ziele

Workbench und Vorschau umbauen; `k3c-game sim` und `k3c-balance` bleiben.

## Regeln und Einschränkungen

Löst Entscheidung 004 und den Studio-Teil von 005, 014 und 015 ab. Letzten Stand vorher mit dem Tag `studio-final` sichern.

- **Bereich:** `tools/k3c-studio/**`, `rust/tools/**`, `tools/webkit/**`, `tools/checkdiff/**`, `tools/cleanup/**`, `tools/k3c-workbench/**`, `tests/**`, `.mcp.json`, `.claude/**`, `.github/workflows/ci.yml`, `Taskfile.yml`, `data/**`
- **Abhängig von:** B-1402, B-1403, B-1404
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** taskfile

## Beispiele

`task --list` zeigt keinen Namensraum `k3c-studio`, `task buildall` baut Workbench und Spiel.

## Ausnahme- und Fehlerfälle

Läuft auf dem Rechner noch ein Studio, bleibt es unangetastet; Claude bittet Ralf, es zu schließen. Findet sich eine Angabe, die weder Vorschau noch `k3c-game sim` liefern, kommt sie vorher in die Vorschau.

## Akzeptanzkriterien

- **AC-01** Suche nach `k3c-studio`, `k3c_studio` und `assetkit` außerhalb von Archiv, erledigten Sprints und überholten Entscheidungen ohne Treffer.
- **AC-02** Alle Prüfungen der Wurzel, der Workbench und des Spiels sind grün.
- **AC-03** 🧑 Ralf bestätigt vor dem Löschen, dass ihm in der Vorschau nichts fehlt.

## Offene Fragen

keine

## Notizen

–
