# B-1462 · Das Intro läuft als Szene in Spielgrafik und startet aus dem Hauptmenü

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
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

Eine feste, live gerechnete Spielszene: als Intro, danach hinter dem Hauptmenü passend weiterlaufend mit immer wieder kleinen witzigen Szenen (Ralf am 26.12.). Aus dem Hauptmenü neu startbar.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Die Szene läuft mit der Grafik des Spiels, ohne gerenderten Film, und startet aus der obersten Menüebene (abbrechbar mit B und Esc).
- Hinter dem Hauptmenü läuft sie passend weiter und spielt immer wieder kleine witzige Szenen ein.
- Ralf (26.12.): „lass dir dazu was wirklich Originelles, Spaß Machendes einfallen, das sieht man später bei jedem Review bei Twitch oder YouTube“.
- Ideen: „König für einen Augenblick“ (wer die verlorene Krone findet, dem laufen alle nach, bis der Nächste sie schnappt); Münz-Wettrennen der Landstreicher; ein Monarch wirft daneben.
- Die Szene taugt als Schau und Geschwindigkeitstest.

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
- **AC-03** Test: Hinter dem Menü spielt die Szene weiter und bringt in Abständen kleine Einlagen.
- **AC-04** 🧑 Ralf gefallen Intro und Einlagen.

## Offene Fragen

Ob eine durchlaufende Szene ohne sichtbare Grafikwechsel ins Texturbudget passt; vor der Freigabe prüfen.

## Notizen

Aufnahme 2026-12-26-3: 00:00:27–00:01:20.

2026-12-27: umgesetzt (PR 983, NW22.1): Menüpunkt „Intro“ und drei Einlagen hinter dem Menü. Abnahme durch Ralf offen (AC-04).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Von 🧑 abgenommen (31.12.2026, Abnahmeliste).
