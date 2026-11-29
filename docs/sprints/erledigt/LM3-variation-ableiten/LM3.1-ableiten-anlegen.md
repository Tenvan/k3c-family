# LM3.1 · Ableiten und anlegen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm3/1-ableiten-anlegen
- **Abhängig von:** –
- **Tickets:** B-1299
- **Kriterien:** AC-01

## Ziel

Im Katalog lassen sich aus einem Asset 1 bis 3 Variationen ableiten und anlegen.

## Kontext

B-1299, Design `docs/decisions/005/mockup-katalog-neuzeichnen.html`. Aufbauend auf `revise` (B-1298) und dem Schreibweg `paperassets/set.rs`, `anlegen.rs`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/frontend/**`
- `docs/glossar.md`
- `docs/standards/paper-mcp.md`

## Nicht-Ziele

Einbinden ins Spiel; B-1300.

## Schritte

1. Glossar, Backend mit Attrappen-Modell.
2. Oberfläche nach Design.
3. Probe mit echtem Modell.

## Fertig, wenn

- [ ] AC-01: Tests belegen B-1299/AC-01 bis AC-03 und AC-05; `check_run task:check:diff` grün.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

AC-01 geprüft: `task check:diff` grün (zweiter Lauf; erster rot durch `EPERM` im Renderer-Test). B-1299/AC-01 bis AC-03 und AC-05 in `revise/derive_tests.rs` und `Redraw.test.tsx`; Oberfläche im Mock angesehen. AC-04 offen (🧑).
Probe mit Qwen3.5-4B (Schmiede/Werkstatt, Monarch): nach drei Korrekturen am Antwortschema kommen Vorschläge nach 7 bis 10 s; die Qualität ist mäßig (kopiert Lagen ohne Gespür für die Lage im Bild), die manuelle Abnahme entscheidet.
Variationen werden geprüft, nicht voll gerendert; „anlegen“ rendert voll (beim Monarchen rund 170 s, B-1303).
Review: drei Befunde behoben (Anzeige bei doppeltem Tausch, Teil-Auswahl bei Variante/Stufe, Übernehmen auch beim Überarbeiten).
