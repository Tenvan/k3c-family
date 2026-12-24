# B-1379 · Abnahme-Läufe TIE

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** eingeplant
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Projekt TIE wurde nach Regel B-742 ohne Gen-Läufe abgeschlossen.

## Ziel

Die gemalte Grafik der vier Tiefen lässt sich von Grund auf neu erzeugen und ist vollständig.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Einmal ohne Zwischenspeicher malen, danach alle Tests.

## Nicht-Ziele

Simulation und Balancing (Sperre 2026-11-11).

## Regeln und Einschränkungen

B-742.

- **Bereich:** `tools/paint/**`, `public/grafik/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Leerer Zwischenspeicher, `task gen:gemalt`: Es entstehen dieselben Bilder.

## Ausnahme- und Fehlerfälle

Rot heißt neues Ticket, nicht Nachbessern hier.

## Akzeptanzkriterien

- **AC-01** Sim: verschoben (Sperre 2026-11-11).
- **AC-02** Balance: verschoben (Sperre 2026-11-11).
- **AC-03** Gen: `task gen:gemalt` von Grund auf und `task test` sind grün; Paketgröße und Grafikspeicher stehen in den Notizen.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
