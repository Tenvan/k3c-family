# B-1285 · Nach Aufhebung der Sperre laufen Simulation und Balancing einmal über alle Welten

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** BAL11
- **Projekt:** BAL
- **Erstellt:** 2026-11-25
- **Spec:** Entwurf
- **Revision:** 2
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit dem 2026-11-11 sind Simulation und Balancing gesperrt. Jeder Sprint der Rust-Umstellung hatte dafür ein eigenes Abnahme-Ticket; sie sind am 2026-12-24 hier zusammengefasst.

## Ziel

Ein Lauf zeigt, ob alle Welten stabil laufen und wo die Werte von den Zielen abweichen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Simulation über alle Welten, allein und zu zweit, zweimal mit gleichem Ergebnis.
- Ein Balancing-Lauf, Bericht mit Abweichungen je Ziel.
- Ein Lauf im sichtbaren Fenster; Schließen beendet ihn ohne Bericht.
- Werte ändert dieses Ticket nicht.

## Nicht-Ziele

Werte ändern, Messung der Bildrate (B-1376).

## Regeln und Einschränkungen

Erst nach ausdrücklicher Aufhebung der Sperre durch Ralf. Läufe über task (B-1404).

- **Bereich:** `reports/**`
- **Abhängig von:** B-1404
- **Braucht 🧑:** Entscheidung
- **Größe:** M
- **Sperre:** –

## Beispiele

Nil zu zweit, zehn Tage: gleicher Prüfwert in beiden Läufen.

## Ausnahme- und Fehlerfälle

Bricht eine Welt ab, bekommt der Fehler ein eigenes Ticket.

## Akzeptanzkriterien

- **AC-01** Alle Welten laufen ohne Abbruch und mit gleichem Ergebnis im zweiten Lauf.
- **AC-02** Ein Bericht unter `reports/` nennt je Ziel den Abstand zum Korridor.
- **AC-03** Der Lauf im Fenster lässt sich schließen, danach läuft kein Prozess weiter.

## Offene Fragen

keine

## Notizen

Ergebnisse RU40.2 bis RU40.4 nennen die Befehle im Einzelnen.

2026-12-24, NAC aufgeräumt: Die Studio-Punkte (Anforderungen 2 und 3) entfallen mit dem Studio (B-1405).

2026-12-24, AB1/BAL11 aufgeräumt: Fasst die gesperrten Läufe aller Abnahme-Tickets der Rust-Umstellung zusammen.

2027-01-01: Hier sind auch die Läufe aus B-1378, B-1379, B-1436, B-1438, B-1441, B-1446, B-1450, B-1466, B-1467 und B-1470 gesammelt. Besonders ansehen: Gold und Bautempo allein und zu zweit, langsameres Wachstum in Ägypten, Sengoku und Britannien, Endbosse mit 1,2 s Vorwarnung, Sonnentempel mit 12 Units, Reitwolf bei Nacht.
