# B-1383 · Ladebilder und Spielauswahl sind gemalt, alte Grafik ist weg

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ladebilder und Weltauswahl zeigen noch Papierschnitt. Weitere Stellen sind nicht erfasst.

## Ziel

Nirgends im Spiel ist noch alte Grafik zu sehen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Alle Stellen mit alter Grafik sind aufgelistet.
- Ladebilder und Weltbilder aller vier Welten sind gemalt. Leitmotive im Hintergrund kommen mit B-1417.
- In der gemalten Welt ist keine alte Grafik mehr zu sehen; der Abbau dahinter ist B-1427.

## Nicht-Ziele

Gemalte Reittiere der eigenen Welten (B-1372).

## Regeln und Einschränkungen

Entscheidung 015. `testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `tools/paint/**`, `tools/paper/**`, `public/grafik/**`, `data/paper.json`, `data/painted/**`, `rust/crates/k3c-game/src/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

–

## Ausnahme- und Fehlerfälle

Braucht eine Stelle die alte Grafik noch, bleibt nur diese und bekommt ein eigenes Ticket.

## Akzeptanzkriterien

- **AC-01** Test: Jedes Ladebild und jedes Weltbild löst auf ein gemaltes Blatt auf.
- **AC-02** Test: Das Spiel fragt in einer gemalten Welt kein Papierblatt an, außer den ausdrücklich genannten Ausnahmen.
- **AC-03** Beobachtung: Ralf sieht vom Start bis in die Partie keine alte Grafik mehr.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
