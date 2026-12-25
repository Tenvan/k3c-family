# NW9.2 · Radar im Fluss

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.1
- **Tickets:** B-1387, B-1395
- **Kriterien:** AC-03, AC-10

## Ziel

Das Radar ist wieder da, und Adern fallen auf.

## Kontext

`hud/radar.rs` liefert die Marken, `drawworld.rs` › `draw_radar` zeichnet die alte Leiste, `drawlean.rs` die knappe Anzeige ohne Radar. Gemalte Zeichen: `gemalt/anzeige/karte`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/props/**`
- `tools/paint/assets/**`
- `data/painted/**`
- `data/painted-packs.json`

## Nicht-Ziele

Neue Aufklärungsregeln.

## Schritte

1. Fehlende Radar-Zeichen und die Adern malen.
2. Radar in der knappen Anzeige je Bildhälfte zeichnen.
3. Adern mit Schein und Zustand zeichnen.

## Fertig, wenn

- [x] AC-03, AC-10: Tests und Bilder in der Vorschau.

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

2026-12-25, Stand vor dem Commit.

- **AC-03:** Radar in jeder Bildhälfte unten im Fluss über die ganze Breite, mit Lichtschein für den Kamera-Ausschnitt. Neu im Radar: Boss, Hafen, Adern je Material, Treppe hinauf und hinab; Gegner bündeln sich zu Scharen, Zeichen weichen nach Vorrang aus. Tests `radar_ueber_die_volle_breite_im_fluss`, `jede_marke_hat_ein_gemaltes_zeichen`, `an_der_grenze_flackert_nichts`, `eine_ziehende_welle_springt_nicht`.
- **AC-10:** Jede Ader hat ein großes eigenes Blatt für unmarkiert und markiert; die Kristall-Ader leuchtet und funkelt in Bernstein, Rubin oder Smaragd. Tests `jede_ader_hat_ein_blatt_unmarkiert_und_markiert`, `ader_ueberragt_jeden_zierkristall`.
- **Bilder aus dem echten Bau:** S665, S666, S315, S316.
- **Speicher:** Landschaft der Kristallhöhle 78,0 von 80 MiB; dafür haben die hintersten Prismen halbe Dichte.
- **Abweichungen:** Adern liegen vor den Findlingen, damit Lore und Hacke frei bleiben. Die Medaillons stehen zu zweit rechts unten. Die alte Leiste `draw_radar` bleibt für das volle HUD, sie fällt mit NW14.
- **Offen bei Ralf:** Lesbarkeit am Fernseher (B-1387/AC-03), Adern ohne Suchen (B-1395/AC-03). Das Vorratszeichen für Kristall ist noch blau.
