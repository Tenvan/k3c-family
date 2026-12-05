# B-1317 · Die vier Trophäen-Assets sind unten abgeschnitten und wirken zu klein

- **Domäne:** PAP
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** PN1
- **Projekt:** NAC
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Review WN2.2: Die Specs `public/grafik/objekte/trophaee-{standard,nil,britannien,sengoku}.paper.json` zeichnen unter y=0 hinaus (Rahmen [-16,-32,32,32]); sichtbar bleiben nil 14/32, sengoku 20/32, britannien 22/32, standard 26/32. Sichtbar erst, seit Seekarte und Spielstand-Vorschau die Assets zeichnen (B-1262).

## Ziel

Die Trophäen sind ganz zu sehen und am TV erkennbar.

## Beteiligte und Zielgruppen

Spieler; Asset-Arbeit über `assets_*` (Lane zweit).

## Anforderungen

Formen liegen ganz im Rahmen.

## Nicht-Ziele

Code-Änderungen im Spiel.

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`, Entscheidungen (`docs/decisions/`), Domäne, Komplexitäts-Budget, Verträge (Protokoll, Spielstand).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `pfad/**`, `pfad/datei.go` (alle Dateien, die das Ticket anfasst; Sammeldateien wie `docs/backlog/README.md` nicht nennen)
- **Abhängig von:** – (nur IDs: B-000, SP00, SP00.1; der andere Stand muss erledigt und gemergt sein)
- **Braucht 🧑:** – (oder Freigabe | Entscheidung | Abnahme | Gerät; `–` heißt vollständig autonom)
- **Größe:** S (S = eine Session, M = zwei bis drei, L = vor der Freigabe in Tickets je Teil zerlegen)
- **Sperre:** – (oder golden | protokoll | spielstand | deps | taskfile | exe)

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** `assets_preview` je Trophäe zeigt keine Schnittkante; Sichtprüfung 🧑 am PC.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
