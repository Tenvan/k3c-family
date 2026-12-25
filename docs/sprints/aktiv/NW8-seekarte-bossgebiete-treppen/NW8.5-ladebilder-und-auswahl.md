# NW8.5 · Ladebilder und Spielauswahl gemalt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** –
- **Tickets:** B-1372, B-1383
- **Kriterien:** AC-04, AC-09

## Ziel

Vom Start bis in die Partie ist alles gemalt, auch in Sengoku, Nil und Britannien.

## Kontext

Alle Bilder sind gemalt und angesehen, es fehlt nur der Einbau in Rust. Ausführliche Berichte der Maler: `.work/nw8-bilder-einbau.md` (nicht eingecheckt); das Wichtigste steht hier.

**Lade- und Weltbilder** (`gemalt/weltbilder/`, Vorschau S469 bis S486): acht große Bilder `standard`, `sengoku`, `nil`, `britannien`, `cave`, `mine`, `ironhold`, `crystal`, je `hinten`, `mitte`, `vorn`, zusammen rund 26 MB. Fußpunkt ist die Bildmitte, 45,3 Punkte je Unit (1:1 bei 1080p), ohne Lichtshader. Langsam verschieben: hinten ±8, mitte ±16, vorn ±32 Punkte. Im geteilten Bild den mittleren Ausschnitt nehmen. Balken und Text zwischen x 530 und 1390 ab y 885 halten. Rahmen des Balkens: `anzeige/balken`. Karten `<welt>-karte` (568 × 708) und Trophäen `trophaee-<welt>` als Bewegung `stand`, die Fahne zeichnet weiter das Spiel. Die Stücke stehen in keinem Paket: einzeln laden und nach dem Laden wieder freigeben.

**Weltauswahl:** vier Karten nebeneinander wie S471, die gewählte größer.

**Reittiere** (F460 bis F462): `sengokuHorse` nimmt `figuren/monarch-rappe`, `camel` nimmt `figuren/monarch-kamel` (`actors/figures.rs`, `listen_players`); Gattertiere `reittiere/rappe` und `reittiere/kamel`. Nur laden, wenn die Welt das Tier laut `data/mounts.json` hat, denn je Reiter sind es 149 MiB. Blätter `zauber` und `hieb` liegen über 16 MiB wie beim Standardpferd.

**Gegner** (F456 bis F459): Ersatz aus `data/worlds` im Test `jeder_gegner_hat_sein_paket` mitzählen, den ersetzten Grundgegner nicht zusätzlich laden, `gegner/moorgeist` in `HOVER` (`actors/foes.rs`).

**Bauten und Zeichen** (S439 bis S446, L447): `actors/towers.rs` und `fx/painted_shots.rs` nehmen fest den Steinturm, nötig ist das Blatt der Welt (Pagode). Pagodenschaden `objekte/riss-pagode-1` bis `-3` in `props/plan_sites_marks.rs`. `objekte/steinkreis` braucht `objekte/steinkreis-wirbel` (`props/painted.rs`) und blaues statt violettes Licht (`world/painted/lamps.rs`). Dazu `fracht-truppe`, `beutesack`, `truppe-last`, `marke-spieler-1` bis `-4`, `marke-gruppe`, `beerenbusch`, `anzeige/taste-pad`.

**Wetter** (L448 bis L450): `flut-welle` mit `hinten` und `vorn` um die Figuren, `flut-gischt`, `regen-striche`, `wind-striche`, `sand-schwaden`, `sand-striche`; Kacheln laufen nahtlos um und werden mit Wiederholung abgetastet.

## Erlaubte Dateien

- `data/paper.json`
- `data/painted-packs.json`
- `data/worlds/**`
- `rust/crates/k3c-game/src/**`
- `tools/paint/assets/**`
- `tools/paint/codemap.md`
- `tools/rustpaket/pruefen.ts`

## Nicht-Ziele

Neue Menüstruktur.

## Schritte

1. Lade- und Weltbilder, Weltauswahl und Trophäen umstellen, einzeln laden und freigeben.
2. Reittiere und Gegner der eigenen Welten umstellen, nur in ihrer Welt laden.
3. `things-worlds` je Welt laden statt immer (44 MiB, davon 13 MiB Wirbel).
4. Bauten, Zeichen, Tasten und Wetter umstellen.
5. Aufnahmen je Welt und Ladebild ansehen, `PAINTED_DIRS` und Codemap um `weltbilder` ergänzen.

## Fertig, wenn

- [x] AC-04: Test.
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

- Ladebilder, Weltbilder, Trophäen, eigene Gegner, Reittiere, Bauten und Wetter der Welten sind gemalt; Tests k3c-game 1712, k3c-platform 126, Vitest 597 grün.
- Flut: Der Fluss steigt über den Weg, mit echter Spiegelung (L593, L614, L615). Ohne Flut ist das Bild punktgleich.
- Grafikspeicher unter allen Obergrenzen, schlimmster Fall Sengoku mit 1025 von 1050 MiB. Reiter laden je Tier und Farbe, Normalen der Figuren in halber Auflösung.
- Langlauf-Test: Spieler 1 lief in den neuen Bau und verlor die Krone; der Test pendelt jetzt vor dem Bau und prüft strenger. Dabei gefunden: B-1425, B-1426.
- Getrenntes Review aus drei Blickwinkeln mit Gegenprüfung: 18 Befunde behoben.
- Nicht gemessen: Bildzeit mit Flut und Sandsturm zu zweit (NW8.7).
