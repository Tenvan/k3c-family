# NW1 · CLI, DEV, INF, PAP · Abnahmen und Rest aus WZN

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** CLI, DEV, INF, PAP
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

WZN wurde am 2026-12-05 auf Beschluss 🧑 („Rest verschieben“) geschlossen. Seine offenen Abnahmen und Tickets aus WN1 bis WN5 liegen hier. Die automatischen Läufe sind nachgeholt (B-1316).

## Ziel

Die übernommenen Punkte sind abgenommen, erledigt oder mit Grund verworfen. Keine Abnahme gilt durch die Verschiebung als erteilt.

## Beteiligte und Zielgruppen

🧑 nimmt am PC und am TV ab; Claude bereitet die Abnahmen vor und schließt Tickets nach der Rückmeldung von 🧑.

## Anforderungen

Alle Tickets des Sprints (`plan_list sprint NW1`) › Akzeptanzkriterien, darunter die verschobenen Abnahmen B-1202 (ECO1), B-1203 (FG1), B-1231 (WL1), B-1288 (SND), B-1290 (WIR) sowie die Sichtprüfungen B-1289 und B-1320.

**Abnahme-Liste (NW1.1, Stand 2026-12-06, Claude; 🧑 prüft, Claude schließt erst nach Rückmeldung).** Start: `dist/k3c-game/k3c-game.exe` (gebaut am 2026-12-06 mit PN1), Standard-Welt neuer Spielstand, Sengoku und Nil je ein Lauf bis in die Dämmerung.
- Am PC im Spiel: B-1202 (Siegel, Werkzeuggürtel, tiefe Ebenen: Erwartung Siegel je Grad lesbar, kein Stau am Gürtel), B-1203 (Bürger, Meister-Gebäude, Ausrüstung sichtbar und bezahlbar), B-1289 und B-1290 (Sichtprüfungen KMP und WIR), B-1320 (Sengoku: Gegner-Namen lesbar, Banner stört nicht), B-1262 (Seekarte zeigt Trophäen), B-993, B-994, B-995, B-960, B-976, B-979, B-988, B-990, B-996 (Bau und Endboss je Biom, Skins, Welt-Events, Geschäften, Sengoku Etappen 1-2-2), B-980 (Flaschenpost), B-966 und B-978 (Andenken, Seekarte in der Spielstand-Auswahl), B-1190, B-1251, B-1263, B-1267, B-1010 (14 Welten-Assets im Studio sichten).
- Neu aus PN1 (gleiche Sichtprüfung): vier Trophäen ganz sichtbar, Pagode mit Plattform (Sengoku-Turm), Bau-Grafik im Biom, englische Bossnamen (Sprache en), Kamel (Nil) am Gatter und beim Reiten.
- Am PC in Studio und Workbench: B-1178, B-1226 (Studio startet allein), B-879, B-987, B-895 (Speicher nach 1 h), Spieltest-Tools B-1220, B-1222, B-1224, B-1225, B-1233 bis B-1242 (Aufnahme, Marker, Statistik, kein Claude-Knopf).
- Hörprobe: B-1288, B-935, B-936 (ruhigere Stücke, Entscheidung 🧑).
- Nur nach Widerruf der Sperre (Sim, Balance, Race): B-1231, B-1286, B-1266, B-1202/AC-01-02, B-1203/AC-01-02.
- Entscheidungen 🧑: B-1257, B-1259 (zwölf Fragen mit Default), B-1258 (e2e-Referenz neu aufnehmen).
Negativer Befund → neues Ticket im passenden Sprint, das alte bleibt offen.

## Nicht-Ziele

Abnahmen ohne 🧑, Sim und Balance vor dem Widerruf der Sperre, neue Funktionen.

## Regeln und Einschränkungen

Abnahmen und Freigaben gelten nur durch 🧑; die Verschiebung ersetzt keine Abnahme. Sim und Balance bleiben bis zum Widerruf gesperrt.

- **Bereich:** `docs/backlog/**`, `docs/sprints/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (alle Tickets), Entscheidung (Sperre Sim und Balance)
- **Sperre:** –

## Beispiele

🧑 startet das Spiel aus `dist/k3c-game`, spielt Sengoku bis in die Dämmerung und meldet: „Namen lesbar, Banner stört nicht“ → B-1320 wird geschlossen.

## Ausnahme- und Fehlerfälle

Eine Abnahme fällt negativ aus → neues Ticket mit dem Befund im passenden Sprint, das alte Ticket bleibt bis zur Behebung offen.

## Akzeptanzkriterien

- **AC-01** Jedes übernommene Ticket ist von 🧑 abgenommen und erledigt oder mit Grund verworfen.
- **AC-02** Die Abnahme-Liste (NW1.1) nennt je Ticket Prüfweg und Erwartung.

## Offene Fragen

Wann wird die Sperre für Sim und Balance widerrufen? Entscheidet 🧑; bis dahin bleiben B-1231, B-1288 und B-1290 offen.

NW1.3 (2026-12-06, Claude): Der erlaubte Gen-Teil ist gelaufen, `check_run task:test` (mit gen:paper und Golden) grün nach PN1. Sim, Balance und Race bleiben gesperrt. NW1.2 und NW1.4 warten auf die Rückmeldung von 🧑.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW1.1 | `NW1.1-spieltest-spiel.md` | Umsetzung | autonom | fertig |
| NW1.2 | `NW1.2-spieltest-workbench.md` | Umsetzung | autonom | fertig |
| NW1.3 | `NW1.3-hud-siegel.md` | Umsetzung | autonom | fertig |
| NW1.4 | `NW1.4-gegner-namen-hud.md` | Umsetzung | autonom | fertig |
| NW1.5 | `NW1.5-e2e-referenz.md` | Umsetzung | autonom | fertig |
| NW1.6 | `NW1.6-webview-speicher.md` | Umsetzung | autonom | fertig |
| NW1.7 | `NW1.7-klangbild.md` | Umsetzung | autonom | fertig |
| NW1.8 | `NW1.8-assets-sengoku.md` | Umsetzung | autonom | fertig |
| NW1.9 | `NW1.9-assets-britannien.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
