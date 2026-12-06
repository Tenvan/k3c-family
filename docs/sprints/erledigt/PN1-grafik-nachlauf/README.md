# PN1 · PAP · Grafik-Nachlauf aus PAP

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** PAP
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

PAP ist geschlossen; seine offenen Tickets liegen hier. Autonom umsetzbar sind B-1317, B-1321 und B-1323; die übrigen warten auf Abnahmen oder Entscheidungen von 🧑.

## Ziel

Trophäen, Pagode und Bau sehen richtig aus; Bossnamen kommen aus den Daten.

## Beteiligte und Zielgruppen

Spieler am PC; umsetzend der Second Worker (Lane zweit); Sichtprüfungen 🧑.

## Anforderungen

B-1317, B-1321, B-1323 › Akzeptanzkriterien (ohne die Sichtprüfungen 🧑).

## Nicht-Ziele

B-880 (Asset-Pakete, braucht Spec), Sim und Balance.

## Regeln und Einschränkungen

Assets nur über `assets_*` (Entscheidung 005).

- **Bereich:** `public/grafik/objekte/**`, `public/grafik/gebaeude-paper/**`, `data/paper.json`, `data/bosses.json`, `data/worlds/sengoku.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** golden

## Beispiele

Seekarte zeigt jede Trophäe ganz.

## Ausnahme- und Fehlerfälle

Asset fehlt → bisheriger Platzhalter und ein Log.

## Akzeptanzkriterien

- **AC-01** `assets_preview` je Trophäe zeigt keine Schnittkante.
- **AC-02** Pagode mit Plattform auf Zinnenhöhe, Skin in Sengoku gesetzt, `world_check` ohne Fehler.
- **AC-03** Asset „bau“ über `assets_*` angelegt und gezeichnet (Test).
- **AC-04** Englischer Bossname kommt aus den Daten (Test).
- **AC-05** Kamelreiter ist zeichenbar, das Gatter zeigt das Reittier der Welt (Tests, B-1325).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| PN1.1 | `PN1.1-trophaeen-ganz-sichtbar.md` | Umsetzung | autonom | fertig |
| PN1.2 | `PN1.2-pagode-plattform-und-skin.md` | Umsetzung | autonom | fertig |
| PN1.3 | `PN1.3-bau-grafik-und-bossnamen.md` | Umsetzung | autonom | fertig |
| PN1.4 | `PN1.4-review.md` | Review | autonom | fertig |
| PN1.5 | `PN1.5-kamel-rig-und-gatter.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

PN1 umgesetzt (Second-Worker-Lane): Trophäen ganz sichtbar (B-1317), Pagode mit Plattform und Sengoku-Skin (B-1321), Bau-Grafik und englische Bossnamen aus den Daten (B-1323), Kamel-Rig und Gatter mit Reittier (B-1325). task check grün. Offen für Ralf: Sichtprüfung am PC (Trophäen in allen vier Welten, Pagode, Bau im Biom, Kamel am Gatter und beim Reiten) und Texturbudget (+2 Reittier-Sheets je Level).
