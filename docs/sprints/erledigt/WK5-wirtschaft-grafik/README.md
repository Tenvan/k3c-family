# WK5 · PAP · Wirtschafts-Grafik: Siegel, Mauern, Grundfiguren und Texte

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** PAP
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Drei Grafik-Tickets aus WIR sind offen: Wachssiegel je Schwierigkeitsgrad (B-1191), jägerzaunartige Mauern mit lückenlosem Anschluss (B-1213) sowie Grafik und Texte der Grundfiguren und Meister-Gebäude im Standard (B-1201). Assets ändern nur die MCP-Tools `assets_*` (Entscheidung 005); Asset-Änderungen laufen auf Lane `zweit` (Second Worker).

## Ziel

Siegel, Mauern und die Grundfiguren samt Meister-Gebäuden haben im Standard ihre Papierschnitt-Grafik und ihre Texte (de, en). Am Ende sichtbar: `assets_preview` je Asset zeigt sauberen Schnitt; Mauern schließen lückenlos aneinander.

## Beteiligte und Zielgruppen

Spieler am PC; Second Worker setzt um; 🧑 nimmt die Optik nachträglich ab.

## Anforderungen

B-1191, B-1213, B-1201 › Akzeptanzkriterien (ohne Sichtprüfungen 🧑).

Geplante Sessions (alle Lane `zweit`):
- WK5.1 B-1191 Siegel je Schwierigkeitsgrad (`public/grafik/icons`).
- WK5.2 B-1213 Mauern: Jägerzaun auf Holz-Stufe, Anschluss, Höhe nach Ausbaustufe.
- WK5.3 B-1201 Grafik der Grundfiguren und Meister-Gebäude, Texte de und en (benötigt B-1199 aus WK1; fehlt die Figur noch, werden zuerst die Gegenstände und Gebäude geliefert).
- WK5.4 Review.

## Nicht-Ziele

Anzeige der Siegel in Menü, Spielständen und HUD (WK6, B-1192); Gen-Läufe (`gen:paper`) außer am Feature.

## Regeln und Einschränkungen

Entscheidung 005: Specs nur über `assets_*`, Rendern mit `assets_render`, `public/grafik/**/golden.json` gehen mit. Texte stehen in `rust/crates/k3c-game/src/menu/` (de und en gleich vollständig).

- **Bereich:** `public/grafik/icons/**`, `public/grafik/gebaeude-paper/**`, `public/grafik/figuren/**`, `public/grafik/objekte/**`, `data/paper.json`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-game/src/menu/**`, `tools/paper/**`
- **Abhängig von:** B-1199 (nur für WK5.3)
- **Braucht 🧑:** Abnahme (Optik)
- **Sperre:** –

## Beispiele

Siegel „schwer“: dunkelroter Wachsklecks mit Prägung, im HUD noch klein erkennbar. Holz-Mauer: halbhoher Jägerzaun, ohne Spalt zur nächsten.

## Ausnahme- und Fehlerfälle

Asset fehlt oder lädt nicht → bisheriger Platzhalter und ein Log (wie bei Boss-Sheets). Fehlender englischer Text → der Test `texts_tests` schlägt an.

## Akzeptanzkriterien

- **AC-01** Je Schwierigkeitsgrad ein Siegel-Asset, `assets_preview` ohne Schnittkante (B-1191).
- **AC-02** Mauern und Zaun schließen lückenlos, Höhe wechselt mit der Ausbaustufe (B-1213, Test).
- **AC-03** Grundfiguren, Meister-Gebäude und Gegenstände haben Grafik und Texte de und en (B-1201, Tests).
- **AC-04** `task check:diff` grün.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06, ohne eigene Sessions: AC-01 durch ECO1 (siegel-* Assets, seal_tests), AC-02 durch WL1.4 (walls_tests, wall_height), AC-03 Assets und Texte de/en der Meister-Gebäude und Gegenstände vorhanden (texts_tests), Namen der Truppen-Arten ohne Verbraucher nicht angelegt; AC-04 mit PN1 grün (task check). Optik bleibt bei 🧑 (NW1).
