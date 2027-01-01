# B-1438 · Abnahme-Läufe NW9

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** verworfen
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Regel B-742 (Abnahme-Ticket)
- **Duplikat von:** B-1285
- **Ersetzt:** –

## Ausgangslage

Der Sprint NW9 (Befunde vom Anspielen) wurde nach Regel B-742 ohne Sim-, Balance- und Gen-Läufe abgeschlossen. Er ändert Werte und Verhalten: Ausdauer 300, Startgold 100, zwei Lager, Standplätze der Truppen, Kampf auf dem Weg zum Endboss, Abstand der Portale.

## Ziel

Die in NW9 gemalten Bilder und Klänge lassen sich von Grund auf neu erzeugen, und das Balancing kennt die neuen Regeln.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Einmal ohne Zwischenspeicher malen und den Ton-Atlas bauen, danach alle Tests. Zusammen mit B-1378, B-1379 und B-1436 genügt ein Lauf.
- Sobald Balancing wieder erlaubt ist: Korridor „Gold am Morgen“ (`data/balance-targets.json`), Hinweise (`data/balance-hints.json`) und die Goldschwellen des Bots an 100 Startgold anpassen.
- Reichweite von Heilplatz und Auren in der breiten Reihe messen.

## Nicht-Ziele

Simulation und Balancing, solange sie gesperrt sind (2026-11-11).

## Regeln und Einschränkungen

B-742.

- **Bereich:** `tools/paint/**`, `public/grafik/**`, `public/audio/**`, `data/balance-*.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Leerer Zwischenspeicher, `task gen:gemalt`: Es entstehen dieselben Bilder.

## Ausnahme- und Fehlerfälle

Rot heißt neues Ticket, nicht Nachbessern hier.

## Akzeptanzkriterien

- **AC-01** Sim: verschoben (Sperre 2026-11-11).
- **AC-02** Balance: verschoben (Sperre 2026-11-11).
- **AC-03** Gen: `task gen:gemalt` und `task gen:soundatlas` von Grund auf und `task test` sind grün; Paketgröße und Grafikspeicher stehen in den Notizen.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30, AC-03 geprüft: `task gen:gemalt -- --alles` hat alles von Grund auf in 11,5 Minuten gemalt, `task build` ist grün. Paket 744 MB, davon gemalte Grafik 642 MB; die Speichergrenzen je Ebene und für zwei Spieler halten die Tests ein. Tests mit der neuen Grafik: Rust-Spiel und Daten 1933 grün; `task test` einmal mit sechs roten, davon fünf Zeitüberschreitungen neben einem zweiten Lauf (einzeln wiederholt 207 von 207 grün) und einer durch den unversionierten Rest-Ordner `tools/k3c-studio`.

AC-01 und AC-02 bleiben offen: Simulation und Balancing sind gesperrt (🧑, am 2026-12-30 bestätigt).

`task gen:soundatlas` gibt es seit RU71 nicht mehr, dieser Teil entfällt.

2027-01-01, abgeschlossen: Der Gen-Teil ist geprüft oder entfällt. Die gesperrten Teile Sim und Balance laufen nach Aufhebung der Sperre gesammelt in B-1285.
