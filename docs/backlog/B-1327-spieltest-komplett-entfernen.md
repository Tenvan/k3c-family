# B-1327 · Der Spieltest (Aufnahme, Marker, Befunde, MCP) wird komplett entfernt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** offen
- **Sprint:** NW1
- **Projekt:** NAC
- **Erstellt:** 2026-12-06
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beschluss Ralf in der NW1-Abnahme (2026-12-06): Der Spieltest wird nicht mehr gebraucht und entfernt. Alle offenen Spieltest-Tickets (B-1220, B-1222, B-1224, B-1225, B-1233 bis B-1242) sind verworfen. Der Code steckt in vier Bereichen: Spiel (`rust/crates/k3c-game/src/playtest`, `game/run.rs` mit `--playtest`, `hud/rec.rs`), Workbench-Backend (`rust/tools/crates/k3c-workbench/src/playtest`, `app/playtest*.rs`, `mcp/playtest*.rs`), Workbench-Frontend (`tools/k3c-workbench/frontend/src/playtest`) und die Playtest-MCP-Tools (`playtest_*`). Etwa 690 Treffer in 75 Dateien.

## Ziel

Spiel, Workbench und MCP kennen keinen Spieltest mehr; nichts davon bleibt als toter Code, Test, Doku-Verweis oder Reiter zurück.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

Entfernen: Seite Spieltest und ihr Reiter in der Workbench, Frontend-Ordner `playtest/`, Backend-Module samt Tests, MCP-Tools `playtest_*` samt Prompts und Tool-Liste, Spiel-Flag `--playtest` mit REC-Anzeige, Pad-Marker und Fragebogen, Verweise in `checkout_policy.rs`, `resources_tests.rs`, `window.rs`, Doku (`docs/`, Codemaps, CLAUDE.md-Verweise auf Spieltest) und Taskfile. Aufnahmen unter `playtests/` bleiben als Daten liegen (nicht im Repo), nur die Werkzeuge gehen. Zu prüfen: Abhängigkeiten, die nur der Spieltest brauchte (z. B. ffmpeg-Aufruf, Whisper-Anbindung), entfallen mit.

## Nicht-Ziele

Keine neuen Funktionen; Frame-Messung und Cheat-Fenster bleiben (eigene Mechanismen).

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`, Entscheidungen (`docs/decisions/`), Domäne, Komplexitäts-Budget, Verträge (Protokoll, Spielstand).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `pfad/**`, `pfad/datei.go` (alle Dateien, die das Ticket anfasst; Sammeldateien wie `docs/backlog/README.md` nicht nennen)
- **Abhängig von:** – (nur IDs: B-000, SP00, SP00.1; der andere Stand muss erledigt und gemergt sein)
- **Braucht 🧑:** – (oder Freigabe | Entscheidung | Abnahme | Gerät; `–` heißt vollständig autonom)
- **Größe:** S (S = eine Session, M = zwei bis drei, L = vor der Freigabe in Tickets je Teil zerlegen)
- **Sperre:** – (oder golden | protokoll | spielstand | deps | taskfile | exe)

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Kein Code-Treffer mehr für `playtest` in `rust/` und `tools/` außer in der Git-Historie.
- **AC-02** Workbench zeigt keinen Reiter Spieltest, `tools/list` des MCP `k3c-workbench` enthält kein `playtest_*`.
- **AC-03** `k3c-game --playtest` ist unbekannt, das Spiel zeichnet kein REC.
- **AC-04** `task check:diff` und `task check:dev` grün.
- **AC-05** Doku, Codemaps und CLAUDE.md verweisen nicht mehr auf den Spieltest.

## Offene Fragen

Spec ist Entwurf: Freigabe durch Ralf (Beschluss „entfernen“ liegt vor, Umfang oben ist mein Vorschlag).

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
