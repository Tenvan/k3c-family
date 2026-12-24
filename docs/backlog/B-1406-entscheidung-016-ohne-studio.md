# B-1406 · Entscheidung 016 und alle Regeln beschreiben die Arbeit ohne Studio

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

Regeln, Agenten und Skills schicken Claude für Welten, Hub, Assets und Läufe zu den Studio-Werkzeugen. Entscheidung 015 lässt Welten-Editor und Balancing ausdrücklich im Studio; das gilt seit 2026-12-24 nicht mehr.

## Ziel

Jede neue Session findet den richtigen Weg: Daten im Gespräch ändern, mit dem Spiel prüfen, in der Vorschau zeigen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Neue Entscheidung 016: Vorschau ist reine Präsentation mit Codes; Änderungen an Spiel, Welten und Gebäuden nur im Gespräch mit Claude; kein Studio, keine Dungeon-Master-Seite; Cheats nur im Spielbild.
- 004 ist überholt, 005, 014 und 015 verweisen auf 016.
- `CLAUDE.md`, `docs/arbeitsweise.md`, `docs/rules/`, `docs/standards/`, Glossar, Codemaps und die Agenten `k3c-*` nennen den neuen Weg: Welt- und Hub-Dateien direkt ändern, danach `k3c-game sim world` und `sim hub`.
- `docs/standards/paper-mcp.md` entfällt mit der alten Grafik.

## Nicht-Ziele

Archiv und erledigte Sprints ändern.

## Regeln und Einschränkungen

Prozess steht nur in `docs/arbeitsweise.md`.

- **Bereich:** `docs/decisions/**`, `docs/arbeitsweise.md`, `docs/rules/**`, `docs/standards/**`, `docs/glossar.md`, `CLAUDE.md`, `.claude/agents/**`, `.claude/skills/**`
- **Abhängig von:** B-1405
- **Braucht 🧑:** Freigabe
- **Größe:** S
- **Sperre:** –

## Beispiele

Eine neue Session soll eine Insel hinzufügen: Sie ändert die Welt-Datei, prüft sie mit dem Spiel und nennt Ralf den Code in der Vorschau.

## Ausnahme- und Fehlerfälle

Regeln aus dem Studio, die weiter gelten (Schreibgrenze beim Balancing), ziehen in die Arbeitsweise um.

## Akzeptanzkriterien

- **AC-01** Suche nach „Studio“ und `assets_` in Regeln, Agenten und Skills findet nur noch Verweise auf 016.
- **AC-02** 🧑 Ralf nimmt Entscheidung 016 an.

## Offene Fragen

keine

## Notizen

–
