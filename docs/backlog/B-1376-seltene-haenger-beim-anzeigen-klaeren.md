# B-1376 · Seltene Hänger beim Anzeigen des Bilds sind geklärt

- **Domäne:** PLAT
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** live
- **Status:** eingeplant
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Messung am 2026-12-24 (Intel Arc, Vollbild, 60 Hz, je 240 Sekunden): Das Spiel hatte 29 Hänger, der längste 552 ms, eine fast leere Szene mit 200 Bildern 30 Hänger, der längste 1332 ms. Die Zeit liegt fast immer im Anzeigen (`present`), nicht im Rechnen oder Malen. Ob Treiber, Rechner oder die gemeinsame Fensterschicht der Grund ist, ist offen.

## Ziel

Die Ursache ist bekannt; liegt sie bei uns, ist sie behoben.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Gegenprobe auf einem zweiten Rechner oder mit anderer Grafikschnittstelle.
- Nur mit demselben Messablauf vergleichen.

## Nicht-Ziele

Weitere Optimierung der gemalten Welt.

## Regeln und Einschränkungen

Messen statt raten; Messläufe kurz halten.

- **Bereich:** `rust/crates/k3c-platform/src/backend/**`
- **Abhängig von:** –
- **Braucht 🧑:** Gerät
- **Größe:** S
- **Sperre:** –

## Beispiele

Dieselbe leere Szene läuft auf dem zweiten Rechner ohne Hänger: Der Grund ist der Treiber.

## Ausnahme- und Fehlerfälle

Tritt der Hänger überall auf, wird die Fensterschicht untersucht.

## Akzeptanzkriterien

- **AC-01** Die Notizen nennen Messwerte zweier Umgebungen und die daraus folgende Ursache.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
