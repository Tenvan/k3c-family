# NW8.3 · Gemalte Seekarte und Schiffsfahrt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.2
- **Tickets:** B-1382
- **Kriterien:** AC-03, AC-09

## Ziel

Die Karte ist gemalt und füllt das Bild.

## Kontext

Die Karte „Lebendes Meer“ ist gemalt und scrollt waagerecht für beliebig viele Inseln: 37 Stücke unter `gemalt/seekarte/` (49 MiB), Quelle `tools/paint/assets/seachart/`. Anordnung in `data/painted-scenes/sea-chart.json` (Erklärung im Feld `notes`). Alle Formeln (Plätze, Grenzen, Kamera, Wege, Fahrt) stehen getestet in `tools/paint/assets/seachart/layout.ts` und werden 1:1 nach Rust übertragen; `layout.test.ts` liefert die Prüfwerte. Vorschau: S488 (20 Inseln), S489 (geteilt), S467 (Fahrt), S463 bis S466, S487. Zeichenfolge: `himmel` fest; `kueste` (Tempo 0,07) und `meer` als Kachel 2048; `wellenglanz`; `abendlicht` und `sonnenbahn` fest; Wolkenschatten, Wege; Inseln nach y mit Ring, Insel, Nebel, Banner, Siegel, Schiff; Namen; Wolken; fest im Bild Leisten, Ecken, Kompass, Zeichen `weiter`, Titel, Fußzeile, Hinweis. Auf der Fahrt fehlen Titel, Namen und Fußzeile. Die heutige Karte zeichnet `hud/seekarte*.rs`, `hud/drawsea*.rs`, die Fahrt `hud/voyage.rs`, `hud/drawvoyage.rs`, `game/voyage.rs`.

## Erlaubte Dateien

- `tools/paint/assets/**`
- `data/painted-scenes/**`
- `data/painted-packs.json`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/src/art/**`

## Nicht-Ziele

Andere Bedienung.

## Schritte

1. `data/painted-scenes/*.json` laden und einbetten (`k3c-data/src/source.rs`, Test `eingebettet_wie_go_embed` um den Ordner erweitern, Pflichtdateien in `tools/rustpaket/pruefen.ts`).
2. Eigenes Bildpaket für die Karte, das beim Annähern an das Schiff lädt und danach wieder geht; kein Hänger beim Öffnen.
3. Kamera je Bildhälfte (gleitet zum Zeiger, folgt auf der Fahrt dem Schiff) und Plätze nach der Regel aus der Anordnung rechnen, ohne Grenze für die Inselzahl; Tests zuerst. Nur sichtbare Inseln zeichnen.
4. Karte in beiden Formaten zeichnen: Meer, Glanz, Wolken, Route, Inseln, Namen, Fußzeile mit Wählen, Segel setzen und Zurück, Hinweis bei fehlendem Mitspieler.
5. Überfahrt mit Schiff, Kielwasser und langem Weg nach `voyage`.
6. Bilder aus dem Spiel gegen S463 bis S467 vergleichen.

## Fertig, wenn

- [x] AC-03: Test über alle Welten.
- [x] AC-09: Bilder in der Vorschau.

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

- AC-03 geprüft: `game/chart_tests.rs`, die Kamera erreicht jede Insel jeder Welt; die Rechnung zusätzlich mit 1, 5, 12, 40 und 200 Inseln.
- AC-09 geprüft: Vorschau S594 bis S601 (Karte allein, zu zweit, 40 Inseln, Warten, Fahrt). Bilder außerhalb des Fensters gerendert.
- Eigenes Bildpaket (64 MiB), lädt erst am fertigen Schiff und auf der Fahrt.
- Getrenntes Review mit Gegenprüfung: 8 Befunde, 7 behoben (vor allem: Meldungen wurden von der Karte verdeckt). Offen und nach NW8.6: Hochformat-Stücke der Seekarte entfernen (rund 2 MiB).
- Offen für die Abnahme: schlechtester Frame beim Öffnen im laufenden Spiel, Abblende beim Ablegen, Fahrtdauer 5 s.
