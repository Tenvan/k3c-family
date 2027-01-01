# B-1441 · Abnahme-Läufe NW14

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** verworfen
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** B-1285
- **Ersetzt:** –

## Ausgangslage

Der Sprint NW14 (alte Grafik abbauen) wurde nach Regel B-742 ohne Sim-, Balance- und Gen-Läufe abgeschlossen. Er entfernt Papier und Rig aus dem Spiel und kürzt Grafikdaten; Regeln und Spielwerte sind unverändert.

## Ziel

Belegt ist, dass das Spiel ohne alte Grafik von Grund auf baut und die Simulation gleich rechnet.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Einmal ohne Zwischenspeicher malen und bauen, danach alle Tests. Zusammen mit B-1378, B-1379, B-1436 und B-1438 genügt ein Lauf.
- Sobald Simulation wieder erlaubt ist: ein Kurzlauf je Welt.

## Nicht-Ziele

Simulation und Balancing, solange sie gesperrt sind (2026-11-11).

## Regeln und Einschränkungen

B-742.

- **Bereich:** `public/grafik/gemalt/**`, `reports/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Leerer Zwischenspeicher, `task gen:gemalt`, `task build`: Das Paket enthält unter `public/grafik` nur `gemalt`.

## Ausnahme- und Fehlerfälle

Rot heißt neues Ticket, nicht Nachbessern hier.

## Akzeptanzkriterien

- **AC-01** Sim: verschoben (Sperre 2026-11-11).
- **AC-02** Balance: verschoben (Sperre 2026-11-11).
- **AC-03** Gen: `task gen:gemalt` von Grund auf, `task build` und `task test` sind grün; Paketgröße steht in den Notizen.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30, AC-03 geprüft: `task gen:gemalt -- --alles` hat alles von Grund auf in 11,5 Minuten gemalt, `task build` ist grün. Paket 744 MB, davon gemalte Grafik 642 MB; die Speichergrenzen je Ebene und für zwei Spieler halten die Tests ein. Tests mit der neuen Grafik: Rust-Spiel und Daten 1933 grün; `task test` einmal mit sechs roten, davon fünf Zeitüberschreitungen neben einem zweiten Lauf (einzeln wiederholt 207 von 207 grün) und einer durch den unversionierten Rest-Ordner `tools/k3c-studio`.

AC-01 und AC-02 bleiben offen: Simulation und Balancing sind gesperrt (🧑, am 2026-12-30 bestätigt).

2027-01-01, abgeschlossen: Der Gen-Teil ist geprüft oder entfällt. Die gesperrten Teile Sim und Balance laufen nach Aufhebung der Sperre gesammelt in B-1285.
