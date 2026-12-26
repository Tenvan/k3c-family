# B-1462 · Das Intro läuft als Szene in Spielgrafik und startet aus dem Hauptmenü

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Intro ist ein vorgerenderter Film mit teils veralteter Grafik und ist nicht aus der obersten Menüebene aufrufbar. Ralf im Abnahmetest am 26.12. (Aufnahme 00:00:39 bis 00:01:20): „eine durchlaufende Szene wäre mir eigentlich ganz lieb … die dient auch gleich der Show als Benchmark und Test von der Geschwindigkeit“, und das Intro soll vom Startmenü aus gestartet werden können.

## Ziel

Eine durchlaufende Szene mit der Grafik des Spiels; sie dient zugleich als Schau und Geschwindigkeitstest.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Das Intro läuft als durchgehende Szene mit der Grafik des Spiels, ohne gerenderten Film.
- Start aus der obersten Ebene des Hauptmenüs, abbrechbar mit B und Esc.
- Die Szene taugt als Schau und Geschwindigkeitstest.
- Offen: ob die Grafikwechsel zwischen den Welten eine durchgehende Szene zulassen (Ralfs Frage).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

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

- **AC-01** Das Intro wird aus den Spielgrafiken live gezeichnet, ohne Filmdatei, als durchlaufende Szene.
- **AC-02** Das Hauptmenü hat auf oberster Ebene einen Eintrag, der es startet.

## Offene Fragen

Ob eine durchlaufende Szene ohne sichtbare Grafikwechsel ins Texturbudget passt; vor der Freigabe prüfen.

## Notizen

Aufnahme 2026-12-26-3: 00:00:27–00:01:20.
