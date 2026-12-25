# NW8.8 · Eigener Fluss je Tiefe

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** –
- **Tickets:** B-1413
- **Kriterien:** AC-11

## Ziel

Höhle, Mine, Eisenstollen und Kristallhöhle haben ihren eigenen Fluss wie in L500 bis L503.

## Kontext

Wasser rechnet `rust/crates/k3c-platform/src/backend/scene/water.wgsl`, Werte und Ufer stehen in `data/painted/<ebene>.json`, gezeichnet wird in `world/painted/`. Startwerte und Hinweise: B-1413 › Notizen.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-platform/src/**`
- `rust/crates/k3c-data/src/painted*`
- `data/painted/**`
- `data/painted-packs.json`
- `tools/paint/**`

## Nicht-Ziele

Fluss im Wald, Lava, Radar (B-1387).

## Schritte

1. Mine: Ufer, Stege, Gleis und Lore, ohne neuen Shader.
2. Höhle: Felsufer, Tropfsteine, Tropfenringe.
3. Eisenstollen: Kanalwand mit Auslässen und Dampf.
4. Kristallhöhle: Grund, Drusen, Lichtnetze.
5. Bildzeit vorher und nachher mit zwei Ansichten messen.

## Fertig, wenn

- [x] AC-11: Tests, Messung und Spielaufnahmen je Tiefe in der Vorschau.
- [x] Der Wald sieht unverändert aus.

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

Umgesetzt 2026-12-24.

- AC-11 geprüft: Jede Tiefe hat ihren eigenen Fluss im Spiel, Vorschau L500 Höhle, L501 Mine, L502 Eisenstollen, L503 Kristallhöhle. Bildzeit (Release, 1920 × 1080, zwei Spieler, Median vorher/nachher in ms): Höhle 3,56/3,48, Mine 4,42/4,61, Eisenstollen 4,24/4,04, Kristallhöhle 3,98/4,21. Die Messung lief neben anderen Bauläufen und streut.
- Wald am Tag punktgleich, nachts etwa ein Punkt um eine Farbstufe anders. Lava-Code unverändert, ohne eigenen Bildvergleich.
- Getrenntes Review mit Gegenprüfung: kein schwerer Befund, sechs kleine behoben (Naht im Minenufer, Tropfenringe im Eisenstollen, strengere Datenprüfung, Paketprüfung, altes Ufer lädt nicht mehr mit, ein beschädigtes Flussblatt kostet nur noch den Fluss).
- Landschaften in MiB: Höhle 73,9, Mine 77,6, Eisenstollen 76,3, Kristallhöhle 80,0 (Grenze 80, dort ist kein Platz mehr).
- Neues Ticket: B-1416 (Mal-Cache bemerkt Änderungen in mitbenutzten Gruppen nicht).
