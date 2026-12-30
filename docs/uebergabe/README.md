# Übergabe an den anderen Rechner (Stand 2026-12-30)

`git switch main`, `git pull`, `task install`, `task build`. Alles Gebaute liegt auf `main`, es gibt keine offenen PRs.

- **Abnahme:** ruht, bis alles außer Grafik und Sound umgesetzt ist (Ralf, 29.12.). Liste: [abnahme-2026-12-29.md](abnahme-2026-12-29.md). Die Punkte dort sind im Spiel noch nicht abgenommen.
- **Offen ohne neue Grafik und Sound:** B-1452 (Session NW21.2), B-1463 (braucht Figuren, Session NW22.2, Lane zweit), B-1481, B-1496, B-1509, B-1562. Weitere eingeplante Tickets aus NW21 vor der Umsetzung am Code prüfen.
- **Grafik und Klang (Rechner mit den Vorbildern):** B-1522, B-1531, B-1536, B-1543 (AC-02), B-1554, B-1560, Treppen-Galopp aus B-1561, Aussehen der Schnellreiseportale; B-1526 (Grasen).
- **Intro-Stimme (B-1522):** Skript `tools/tts/intro.py`. Es erwartet Piper 1.9.2 samt der Stimme `de_DE-thorsten_emotional-medium` unter `.work/tts/voices/` und ffmpeg; beides ist nicht eingecheckt.
- **Kürzere Dämmerungen:** zurückgestellt (Ralf, 30.12.); die eingefrorene Go-Referenz hängt an den heutigen Zeiten.
- **Switch-Pads:** nicht angeschlossen; ginge nur ohne „Gamepad reagiert ohne Fensterfokus“ (B-1458) oder mit zusätzlicher Bibliothek.
- **Rust 1.99 auf 1.101:** eigenes Projekt RUP, ruht.

## Aufteilung First und Second Worker (Stand 2026-12-25)

## Wer macht was

**Entscheidungen zu Grafik und Klang fallen nur auf dem First Worker (Hauptrechner).** Dort liegen die Vorschau mit allen Bildern und Klängen, die Skizzen und die Vergleichsbilder. Der Second Worker bearbeitet nur alle anderen Tickets.

| Rechner | Sprints |
|---|---|
| **First Worker** | NW14 (alte Grafik abbauen), NW3, NW4, NW11, NW12, NW13, TI2 bis TI6 |
| **Second Worker** | NW10, NW6, NW15, NW16, NW5 (alle Sessions mit `Lane: zweit`) |

Verbindlich ist `docs/arbeitsweise.md` › Second Worker.

## Second Worker starten

1. Voraussetzungen nach `requirements.md` installieren, dann das Repo klonen oder `git switch main` und `git pull`.
2. `task install`, danach `task gen:gemalt` (malt die nicht eingecheckten Bilder aus den vorhandenen Quellen) und `task k3c-workbench:build`.
3. `bin/k3c-workbench.exe` starten, danach Claude im Repo öffnen.
4. Claude sagen: **„Du bist der Second Worker.“** Der Skill `second-worker` kennt den Ablauf.

## Reihenfolge für den Second Worker

| Schritt | Sessions | Wann |
|---|---|---|
| 1 | NW6.4: Hänger beim Anzeigen messen | sofort, möglichst bevor NW14 gemergt ist. Der Rechner muss frei sein, der Bildschirm entsperrt |
| 2 | NW10.1 bis NW10.5: KI der eigenen Leute | sofort |
| 3 | NW6.1, NW6.2, NW6.5: Planung, stillgelegte Tests, Speicher der Workbench | sofort. NW6.5 nicht neben anderen Läufen |
| 4 | NW10.6, NW10.7 | wenn NW14 auf `main` liegt |
| 5 | NW15: Spielstand und Regel-Fehler | wenn NW10 und NW14 auf `main` liegen |
| 6 | NW6.3, NW6.6 bis NW6.9 | wenn NW10 und NW14 auf `main` liegen |
| 7 | NW16: Hinweise an Horn, Turm, Mauer, Schiff | wenn NW10 und NW14 auf `main` liegen |
| 8 | NW5: Fenster, Geschichte, Paket | wenn NW16 auf `main` liegt |

- NW15, NW16 und NW5 sind fertig vorbereitet, aber noch `geplant`. Sobald ihre Voraussetzung auf `main` liegt, setzt der Second Worker sie selbst auf `aktiv` (`plan_set`).
- Meldet `plan_next` eine Session aus Schritt 1 bis 3 als gesperrt durch NW14, darf sie trotzdem starten. Jeder Sprint hat seinen eigenen Zweig; Überschneidungen löst der First Worker beim Merge von NW14.
- Ist nichts frei: warten wie im Skill beschrieben, nichts vorziehen.

## Was der Second Worker nicht tut

- Bilder, Farben, Animationen, Symbole, Klänge oder Musik malen, ändern oder aussuchen. Tabu sind `tools/paint/assets/**`, `tools/soundpaint/**`, `public/grafik/**`, `public/audio/**`, `data/sounds.json` und `tools/preview/codes.json`.
- Am Zweig `sprint/nw14` arbeiten oder ein Ticket ohne `Lane: zweit` anfassen.
- Tickets, Sprints oder Sessions anlegen, Lanes ändern.
- Manuelle Abnahmen abhaken. Die macht Ralf.

Fällt ihm etwas an Grafik oder Klang auf, schreibt er es in das Ergebnis seiner Session unter `### Für den Hauptrechner`. Der First Worker macht daraus ein Ticket und zeigt es Ralf in der Vorschau.

## Merge

Je Sprint ein Zweig `sprint/<präfix>` und ein PR gegen `main`, nach jeder Session pushen. Der PR startet keine Rust-Tests, darum den vollen Lauf von Hand starten und erst bei Grün mit Squash mergen:

```powershell
gh workflow run ci.yml --ref sprint/nw10
```

## First Worker

NW14 bleibt auf diesem Rechner: Die Vergleichsbilder und das alte Paket für die Messung liegen nur hier. Nach dem Merge von NW14 folgen NW3, NW4, NW13 und TI2 bis TI6. Die Vorschau läuft als Dienst `vorschau` der Workbench auf http://127.0.0.1:5198.
