# B-1408 · Der Flächenschlag der Elite-Gegner ist im Blutmond stärker

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW15
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude (Aufteilung First/Second Worker 🧑 2026-12-25)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Gefunden am 2026-12-24 beim Bau von B-1370: `docs/rules/bosse.md` § 2 gibt allen Gegnern im Blutmond 30 % mehr Schaden, auch beim Flächenangriff. Höhlentroll und Kristallwächter (`land_blow` in `enemies/traits.rs`) rechnen den Zuschlag nicht ein, die Bosse schon.

## Ziel

Regeltext und Spiel stimmen überein.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Der Flächenschlag von Höhlentroll und Kristallwächter rechnet den Zuschlag des Blutmonds ein, nur mit den nativen Regeln.

## Nicht-Ziele

Andere Werte des Blutmonds.

## Regeln und Einschränkungen

Vergleichsläufe mit Go bleiben, wie sie sind.

- **Bereich:** `rust/crates/k3c-sim/src/enemies/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

In der 13. Nacht trifft der Höhlentroll statt mit 30 mit 39 Schaden in der Fläche.

## Ausnahme- und Fehlerfälle

Außerhalb des Blutmonds ändert sich nichts.

## Akzeptanzkriterien

- **AC-01** Test: Im Blutmond trifft der Flächenschlag beider Elite-Gegner mit dem Zuschlag aus `data/events.json`.
- **AC-02** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
