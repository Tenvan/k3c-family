# B-1251 · Mauer- und Turmausbau hängen vom Ausbau des Hubs ab und sind je Turm erkennbar

- **Domäne:** SIM
- **Typ:** Frage
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** AB1
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f15 (Zeitpunkt 1795365218831 ms Unix).

> was im gesamten Spielkonzept jetzt noch fehlt: Mauern und Turmausbau. Das geht ja nur, wenn ich den Hub ausbaue, korrekt? Das müsste man natürlich bei jedem Turm sagen können.

- **Spielkontext:** Insel 1 Stufe 0, Welt standard, Nacht, Tag 1

## Ziel

Mauer- und Turmausbau hängen vom Ausbau des Hubs ab, und jeder Turm kann zeigen, welche Hub-Stufe sein nächster Ausbau braucht (Spielerfrage: „das geht nur, wenn ich den Hub ausbaue, korrekt? Das müsste man bei jedem Turm sagen können“).

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Je Mauer- und Turmstufe steht in `data/hub.json` oder `data/buildings.json`, welche Hub-Stufe nötig ist (`needsHub`); die Sim lehnt den Ausbau darunter ab.
- Die Anzeige am Turm und an der Mauer nennt beim Ausbau-Hinweis die nötige Hub-Stufe („braucht Hub Stufe n“), de und en.
- Wo die Bindung schon besteht (Bestand prüfen), wird nur die Anzeige ergänzt.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Entscheidung 013 (Logik in `k3c-sim`, das Spiel zeichnet nur). Werte in `data/`. Autonom entschieden: Die Bindung gilt je Stufe und Gebäudeart, nicht je einzelnem Turm.

- **Bereich:** `rust/crates/k3c-sim/src/hub/**`, `rust/crates/k3c-sim/src/building/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/hud/**`, `data/hub.json`, `data/buildings.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** golden

## Beispiele

Turm Stufe 2 braucht Hub Stufe 2: bei Hub Stufe 1 ist der Ausbau gesperrt, der Hinweis am Turm sagt „braucht Hub Stufe 2“.

## Ausnahme- und Fehlerfälle

Alter Spielstand mit höherem Turm als erlaubt → bleibt bestehen, nur weiterer Ausbau gesperrt.

## Akzeptanzkriterien

- **AC-01** Der Ausbau von Mauer und Turm prüft die Hub-Stufe aus den Daten (Test in `k3c-sim`).
- **AC-02** Der Hinweis am Turm nennt die nötige Hub-Stufe, de und en (Test).
- **AC-03** `task check:diff` grün.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
