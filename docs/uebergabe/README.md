# Übergabe (Stand 2026-12-30)

## Einen Rechner einrichten

```bash
git switch main
git pull
task install
task build
```

`task build` malt die nicht eingecheckte Grafik (`gen:gemalt`) und legt das spielbare Paket nach `dist/k3c-game/`.

## Vorschau auf jedem Rechner neu aufbauen

```bash
task vorschau:bauen
task vorschau
```

- **Was entsteht:** alle Bilder, Filme, Klänge und Skizzen der Vorschau unter `.preview/` (nicht eingecheckt, mehrere GB), jedes Mal mit denselben Zeitpunkten im Spiel.
- **Woraus:** Rezepte in `tools/preview/recipes/`, Plätze und Codes in `tools/preview/slots.json` und `codes.json`, Skizzen in `tools/preview/sketches/`,
  gestellte Szenen in `tools/paint/scenes/`. Alles davon ist eingecheckt.
- **Nur ein Stück:** `task vorschau:bauen -- S858`. Ohne `--alles` entsteht nur, was sich geändert hat; `--spiele 4` nimmt vier Spiele zugleich auf.
- **Dauer:** Auf dem Hauptrechner 25 Minuten für alles samt Malen (mit `--spiele 4`). Meldet ein Stück, seine Einstellungen kamen zu spät, war der Rechner überlastet: nur dieses Stück noch einmal bauen.
- **Aufbau und Regeln:** `tools/preview/codemap.md`.

## Abnahme

Die Liste in Spielreihenfolge ist [abnahme-2026-12-30.html](abnahme-2026-12-30.html) (im Browser öffnen, Antworten bleiben gespeichert), ihre Punkte
stehen in `abnahme-2026-12-30.js`. Die ältere Liste [abnahme-2026-12-29.md](abnahme-2026-12-29.md) enthält zusätzlich Punkte schon geschlossener Tickets.

## Offen

- **Gesperrt:** Simulationen und Balancing (🧑, 2026-12-30 bestätigt). Darum bleiben die Abnahme-Läufe der Sprints und Projekte offen.
- **Zurückgestellt:** kürzere Dämmerungen (🧑, 30.12.). Switch-Pads gingen nur ohne „Gamepad reagiert ohne Fensterfokus“ (B-1458) oder mit einer zusätzlichen Bibliothek.
- **Wartet auf 🧑:** alle Punkte der Abnahmeliste, die Freigabe der Präsentationsseite (B-908) und die Aufhebung der Balancing-Sperre (B-1174, B-1285).

## Intro-Stimme

`tools/tts/README.md` beschreibt Einrichtung und Aufruf. Die gesprochenen Sätze sind eingecheckt, nur für neue Texte wird das Sprachmodell gebraucht.

## First und Second Worker

**Entscheidungen zu Grafik und Klang fallen nur auf dem First Worker (Hauptrechner).** Der Second Worker bearbeitet nur Sessions mit `Lane: zweit`.
Verbindlich ist `docs/arbeitsweise.md` › Second Worker, den Ablauf kennt der Skill `second-worker`; gestartet wird er mit „Du bist der Second Worker.“
Zurzeit liegt für ihn keine Arbeit bereit.

- **Tabu:** `tools/paint/assets/**`, `tools/soundpaint/**`, `public/grafik/**`, `public/audio/**`, `data/sounds.json` und `tools/preview/codes.json`.
- Er legt keine Tickets, Sprints oder Sessions an, ändert keine Lanes und hakt keine manuellen Abnahmen ab.
- Auffälliges an Grafik oder Klang schreibt er in das Ergebnis seiner Session unter `### Für den Hauptrechner`.

Je Sprint ein Zweig `sprint/<präfix>` und ein PR gegen `main`, nach jeder Session pushen. Der PR startet keine Rust-Tests, darum den vollen Lauf
von Hand starten und erst bei Grün mit Squash mergen:

```bash
gh workflow run ci.yml --ref sprint/<präfix>
```
