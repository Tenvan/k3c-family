# NW6.4 · Hänger beim Anzeigen auf dem zweiten Rechner messen

- **Status:** verworfen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PLAT
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** –
- **Tickets:** B-1376
- **Kriterien:** AC-07

## Ziel

Die Notizen von B-1376 enthalten Messwerte des zweiten Rechners und die daraus folgende Ursache.

## Kontext

Nur messen, kein Code. Referenz vom Hauptrechner (Intel Arc):
- 2026-12-24, Vollbild, 60 Hz, 240 s: Spiel 29 Hänger, längster 552 ms; fast leere Szene mit 200 Bildern 30 Hänger, längster 1332 ms.
- 2026-12-25, 1920 × 1080, VSync, Nacht: 60 Bilder je Sekunde, in 12 s 11 bis 13 Bilder über 25 ms, längstes 74 bis 158 ms, ohne VSync bis 225 ms. Zeichnen dauert rund 0,5 ms.

Werkzeuge, am Code geprüft:
- Schalter in k3c-game/src/game/scene.rs: --seed, --players, --tick, --input, --size, --measure <s>, --warmup <s>, --report <datei>, --novsync, --measure-frames <datei>.
- --measure-frames schreibt je Bild eine JSON-Zeile mit unter anderem dt_ms und draw_ms (measure_frames.rs, Feldnamen wie in tools/measure/measure.ps1 › Get-FrameStats). Hoher Wert dt_ms bei kleinem draw_ms heißt: Die Zeit vergeht beim Anzeigen.
- task rust:game:measure ruft tools/measure/measure.ps1 -Engine rustgame auf. Szene nacht: --seed k3c --players 2 --tick 15600 --input 0@0=-,1@0=-. Schalter des Skripts: -Seconds, -Vsync, -Frames, -Runs, -Szenen.
- WGPU_BACKEND=vulkan oder dx12 wählt die Grafikschnittstelle (k3c-platform/src/backend/gpu.rs, Zeile 85).
- Leichte Szene: k3c-game demo --driver rust/demo/reiten.json --sprites 200 --measure 240. Vermutlich ist das die „fast leere Szene“ des Tickets, belegt ist es nicht. Der Unterbefehl fällt mit NW14 weg, darum diese Session möglichst vor dem Merge von NW14 machen.

Fallstricke:
- Es gibt keinen Schalter für die Welt. Immer Seed k3c in der Standard-Welt nehmen und den Unterschied zur Referenz (Welt nil) nennen.
- Der Messmodus nutzt einen Wegwerf-Ordner für Spielstände und Einstellungen, also Fenster 1920 × 1080 statt Vollbild.
- Während der Messung keine Agenten, Builds, Browser, Vorschau und Workbench-Fenster. Nicht gleichzeitig mit Session 5.
- Das Spiel braucht ein sichtbares Fenster. Ist der Bildschirm gesperrt oder die Sitzung aus der Ferne, zählt der Lauf nicht.

## Erlaubte Dateien

- `reports/**`

## Nicht-Ziele

Änderungen in k3c-platform oder k3c-game, neue Messwerkzeuge, Optimierung.

## Schritte

1. task install und task build ausführen, Commit, Grafikkarte, Treiberversion, Bildwiederholrate und Windows-Version notieren.
2. Szene nacht je 240 s mit --warmup 5 und --measure-frames messen: mit VSync, dann mit --novsync. Berichte nach reports/.
3. Leichte Szene 240 s messen. Fehlt der Unterbefehl demo, statt dessen --menu main mit denselben Messschaltern nehmen und das vermerken.
4. Szene nacht mit VSync noch einmal mit der anderen Grafikschnittstelle (WGPU_BACKEND).
5. Je Lauf zählen: Bilder über 25 ms und über 100 ms, längstes Bild, draw_ms im längsten Bild, Abstand der Hänger zueinander.
6. Ursache nach dieser Regel eingrenzen: keine Hänger hier bedeutet Treiber oder Rechner; Hänger nur mit einer Schnittstelle bedeutet Treiber dieser Schnittstelle; Hänger überall bedeutet Fensterschicht oder Windows, dann Vorschlag für die Behebung unter „Für den Hauptrechner“.
7. Tabelle beider Rechner und Ursache mit plan_section in die Notizen von B-1376 schreiben, Unbelegtes als „vermutet“ kennzeichnen. Rohdateien löschen, die nicht in den Bericht gehören.

## Fertig, wenn

- [ ] AC-07: Die Notizen von B-1376 nennen für den zweiten Rechner mindestens vier Läufe mit Befehl, Dauer, Zahl der Bilder über 25 ms und längstem Bild.
- [ ] AC-07: Die Notizen stellen beide Rechner gegenüber und nennen die Ursache oder die verbleibende Eingrenzung mit Beleg.
- [ ] AC-07: Kein Programmcode ist geändert.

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

Verworfen auf Entscheidung von 🧑 (2026-12-25, im Chat): Die Messung ist nicht mehr wichtig. Sie wurde nie gestartet; AC-07 ist damit nicht nachgewiesen. Kein Code geändert.

### Für den Hauptrechner

- B-1376 prüfen: Ist dort nur noch diese Messung offen, kann das Ticket mit derselben Begründung verworfen werden. AC-07 im Sprint entfällt.
- `docs/uebergabe/README.md` nennt NW6.4 und NW6.5 noch als Schritte 1 und 3, beide sind verworfen.
