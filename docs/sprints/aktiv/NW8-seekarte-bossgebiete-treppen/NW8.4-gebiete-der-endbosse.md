# NW8.4 · Gebiete der fünf Endbosse

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.1
- **Tickets:** B-1384
- **Kriterien:** AC-05, AC-09

## Ziel

Jeder Endboss haust an einem eigenen Ort.

## Kontext

Die fünf Gebiete sind seit 2026-12-24 gemalt (`tools/paint/assets/bossground-*`, `bossplatz/<ebene>-<stück>`), die Anordnung steht in `data/painted-scenes/boss-grounds.json`: Liste je Ebene in Malreihenfolge mit `asset`, `dx`, `dy`, `scale`, `layer`, `flip`, `light`; `dx` in Units zum Boss, negativ zum Levelinneren, am linken Rand Vorzeichen und `flip` umkehren. Vorschau: S412, S413 (Nacht), S435, S438, S451, S452, Filme S453 bis S455. Heute zeichnet `props/plan_lair.rs` überall denselben Felshügel; `LAIR_HALF = 7.0` ist zu klein, die Gebiete reichen bis etwa 24 Units vom Boss.

## Erlaubte Dateien

- `tools/paint/assets/**`
- `data/painted/**`
- `data/painted-scenes/**`
- `data/painted-packs.json`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/art/**`

## Nicht-Ziele

Boss-Werte.

## Schritte

1. Anordnung laden (Daten nur in `k3c-data` oder beim Zeichnen, eigener Ordner, weil `data/painted/` nur die fünf Ebenen enthält) und in `plan_lair.rs` samt Licht und Glut zeichnen.
2. Beim Endboss entfallen `objekte/bau` und die Findlinge.
3. Bäume, Türstöcke, Schilder und Truhen im Gebiet aussparen.
4. Paare mit gleichem Fußpunkt zusammen zeichnen: Ofen und Ofenglut, Tiegel und Guss, Galgen und Lampe, Druse und Herz.
5. Speicher je Ebene (13,6 bis 22,9 MB) gegen das Budget prüfen, auch zu zweit in verschiedenen Ebenen.

## Fertig, wenn

- [x] AC-05: Test, auch für den linken Rand.
- [x] AC-09: Bilder aus dem Spiel in der Vorschau.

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

- AC-05 geprüft: `props/boss_ground_tests.rs`, `world/painted/ground_tests.rs`, `grounds.test.ts` (alle fünf Ebenen, rechts und links gespiegelt, Zeichnen über beide Drawer).
- AC-09 geprüft: Vorschau L585 bis L589 und L602, Bilder angesehen.
- Getrenntes Review mit Gegenprüfung: 9 Befunde, 1 widerlegt. Behoben: Platz für Portal, Truhe und Lava neben dem Bau, fehlende Tests für Spiegelung und Einbau, Wächter der Zuordnung. Die Bosse in Höhle, Mine und Eisenstollen stehen frei vor hellem Grund.
- Übergeben an NW8.5 (gemeinsame Dateien): beschädigtes Blatt darf nur das Gebiet kosten, Startfilm lädt das Waldgebiet nicht unnötig, Speichergrenzen.
- Offen für die Abnahme: Wirkung beim Heranreiten und beim Angriff im laufenden Spiel.
