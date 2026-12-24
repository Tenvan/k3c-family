# B-1174 · Balancing rechnet Startwerte vor und wählt die Schrittweite aus der Empfindlichkeit

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** BAL11
- **Projekt:** BAL
- **Erstellt:** 2026-11-20
- **Spec:** Entwurf
- **Revision:** 2
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Frage von 🧑 (2026-11-20): Das Balancing geht heute von den gegebenen Werten der Welten aus, simuliert sie durch und justiert danach nach. Ablauf: Zielkorridore in `data/balance-targets.json` → Bots spielen bis zu 100 Seeds (`engine/balance`, in Rust `k3c-balance`, RU25 bis RU31) → Bewertung gegen die Korridore → Hebel mit fester Schrittweite aus `data/balance-hints.json` → Tuning als Sweep oder Suche über ein bis zwei Werte (`tune.go`). Startwerte werden nicht vorab berechnet; die Empfindlichkeit je Hebel (`sensitivity.go`) wird gemessen, aber nicht für die Schrittweite genutzt. Das kostet viele Simulationsläufe.

## Ziel

Gute Werte sind mit weniger Simulationsläufen gefunden.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

1. **Rechenmodell** (`k3c-balance`, Modul `model`): sagt aus den Dateien in `data/` ohne Simulation Einkommen je Tag und Zeitpunkte für Mauer, Turm und Hub-Stufe voraus und schlägt Startwerte vor.
2. **Abgleich:** Ein Lauf misst dieselben Kennzahlen, der Bericht nennt die Abweichung.
3. **Tuning:** Die Schrittweite folgt aus der gemessenen Empfindlichkeit je Hebel; fehlt sie, gilt die feste.
4. Aufruf über task, Ergebnis als Bericht.

## Nicht-Ziele

Anzeige und Knopf im Welten-Editor (Studio entfällt, B-1405), Kampf im Rechenmodell.

## Regeln und Einschränkungen

Punkte 1 und 3 sind reine Rechnung mit festen Testdaten; Punkt 2 braucht die Aufhebung der Balancing-Sperre. Keine neue Abhängigkeit.

- **Bereich:** `rust/crates/k3c-balance/**`, `data/balance-model.json`
- **Abhängig von:** B-1285
- **Braucht 🧑:** Entscheidung
- **Größe:** M
- **Sperre:** –

## Beispiele

Ziel „Hub-Stufe 2 vor Tag 5 in 60 bis 85 % der Läufe“: Das Modell rechnet aus Einkommen und Kosten den Tag des Erreichens (z. B. Tag 4,3) und den Spielraum zum Korridor; die Simulation misst Tag 4,9. Die Kalibrierung speichert den Faktor 1,14. Das Tuning sieht Empfindlichkeit 0,8 Tage je 10 % Baukosten und wählt den Schritt, statt 0,1 fest zu probieren.

Welten-Editor: Ein Agent legt per `world_create` eine Welt „Nordmeer 2“ mit drei Inseln an. Die Welt bekommt sofort eine berechnete Grundbasis (Skalierung je Tiefe, Boss-HP, Wellenstärke); `world_check` meldet alle Kennzahlen als gesund. Setzt er per `world_override_set` die Boss-HP auf das Dreifache, meldet die Prüfung „Endboss-Tag über dem Korridor“ und schlägt vor, den Wert auf etwa das 1,6-fache zu senken.

## Ausnahme- und Fehlerfälle

Liegt die Abweichung Modell zu Simulation über der Schwelle, bleibt die Kennzahl vom Modell ausgenommen und das Tuning arbeitet wie bisher. Fehlt `data/balance-model.json`, rechnet das Modell mit Faktor 1. Zwei Hebel mit gegenläufiger Wirkung auf zwei Ziele werden gemeldet wie heute in `insights_levers`. Eine Welt mit Elementen, die das Modell nicht kennt (neue Biome, Events ohne Rechenregel), bekommt die Grundbasis für den bekannten Teil und den Hinweis „nicht abgedeckt“ für den Rest, nie eine falsche Zahl. Läuft die Spiel-EXE nicht, melden die `world_*`-Tools den Fehler und legen die Welt ohne Grundbasis an, mit Warnung.

## Akzeptanzkriterien

- **AC-01** Test: Für die Standard-Welt liefert das Modell feste Zeitpunkte und Einkommen, jeder Startwert trifft rechnerisch sein Ziel.
- **AC-02** Test: Mit Empfindlichkeit wählt das Tuning den passenden Schritt, ohne sie den festen.
- **AC-03** Modell und Simulation weichen im Median über 100 Läufe höchstens 15 % ab.
- **AC-04** Das Tuning braucht höchstens halb so viele Läufe wie mit fester Schrittweite.

## Offene Fragen

keine

## Notizen

Einordnung in die Planung: Kette RU25 (Bots), RU28 (Messungen), RU31 (Einsichten, Berichte, Tuning) portiert den Go-Stand ohne neue Funktion. Dieses Ticket setzt darauf auf: Stufe 1 und die Rechnung der Stufe 3 können direkt nach RU31.5 folgen (reine Rechnung), Punkt 4 (Welten-Editor und MCP) nach RU34 und WZ62, Stufe 2 nach RU40 (Balancing-Läufe im Client) und dem Widerruf der Sperre. Betroffene MCP-Tools: `world_create`, `world_check`, `world_set`, `world_override_set`, `world_chunks_set`, `world_story_set`. Quelle der Diskussion: Frage zum Balancing, 2026-11-20; Ralf: „eine berechnete gesunde Grundbasis wäre hier Pflicht“.

2026-12-24, AB1/BAL11 aufgeräumt: Entschieden durch Ralf (Dialog): verkleinert behalten, ohne Editor-Anbindung, wartet auf die Aufhebung der Sperre.
