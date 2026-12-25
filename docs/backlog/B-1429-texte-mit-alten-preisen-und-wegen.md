# B-1429 · Regeltexte nennen heutige Preise, Werkstätten und Wege

- **Domäne:** INF
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Gefunden beim Gesamtreview von NW8: `docs/rules/buerger.md` lässt Elite-Truppen in der Schmiede und Schwerter in der Werkstatt entstehen und nennt den Händler bei +8. `docs/release/itch-io.md` nennt die alten Tiefen-Eingänge. `docs/rules/zielkorridore.md` und `materialien-gebaeude.md` § 3 rechnen mit der alten Gold-Skala. Die Notizen zu `smithy` und `armory` in `data/buildings.json` beschreiben die alten Go-Regeln.

## Ziel

Wer die Regeln liest, findet das heutige Spiel.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Alle genannten Stellen stimmen mit `data/` und den nativen Regeln überein.
- Preise stehen, wo möglich, in erzeugten Tabellen statt von Hand im Text.

## Nicht-Ziele

Änderung von Werten oder Regeln.

## Regeln und Einschränkungen

Nur Texte und Notizfelder. Glossar gilt.

- **Bereich:** `docs/rules/**`, `docs/release/itch-io.md`, `data/buildings.json` (nur `note`), `tools/ruletable/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Schwerter kommen aus der Schmiede, Bögen vom Bogner.

## Ausnahme- und Fehlerfälle

Text und Daten widersprechen sich und die Absicht ist unklar: Daten gelten, der Fall kommt ins Ergebnis.

## Akzeptanzkriterien

- **AC-01** Test: Erzeugte Tabellen sind aktuell; kein Regeltext nennt Tiefen-Eingänge als heutigen Weg.
- **AC-02** Beobachtung: Die genannten Stellen sind gegen `data/` geprüft, das Ergebnis nennt jede.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
