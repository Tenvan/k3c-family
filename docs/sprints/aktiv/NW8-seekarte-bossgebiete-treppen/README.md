# NW8 · SIM, CLI, PAP · Seekarte, Endboss-Gebiete, Abstieg über Treppen, letzte alte Grafik

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** SIM, CLI, PAP
- **Reife:** bereit
- **Tickets:** B-1381, B-1382, B-1383, B-1384, B-1385, B-1411, B-1413, B-1419, B-1420, B-1425, B-1426
- **Start-Commit:** 453fd209a
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung

## Ausgangslage

Ralf hat beim Anspielen am 2026-12-24 fünf Punkte gemeldet: Die Seekarte hängt und sieht alt aus, Ladebilder und Spielauswahl zeigen alte Grafik, die Endbosse stehen im leeren Gelände, das Portal in die Tiefe ergibt keinen Sinn.

## Ziel

Eine Partie vom Start bis zur zweiten Insel ohne Hänger und ohne alte Grafik. Am Ende sichtbar: Lager des Häuptlings mit Tipi und Lagerfeuer, gemalte Seekarte, Abstieg über die Treppe.

## Beteiligte und Zielgruppen

Spieler am PC und Fernseher; 🧑 nimmt Aussehen und Bedienung ab.

## Anforderungen

- B-1381 › Anforderungen
- B-1382 › Anforderungen
- B-1383 › Anforderungen
- B-1384 › Anforderungen
- B-1385 › Anforderungen
- B-1411 › Anforderungen
- B-1413 › Anforderungen
- B-1419 › Anforderungen
- B-1420 › Anforderungen
- B-1425 › Anforderungen
- B-1426 › Anforderungen

## Nicht-Ziele

Balancing-Läufe, neue Boss-Fähigkeiten, gemalte Reittiere der eigenen Welten (B-1372).

## Regeln und Einschränkungen

Entscheidung 015. Neue Regeln gelten nur mit `native_rules`; `testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `rust/crates/**`, `tools/paint/**`, `tools/paper/**`, `public/grafik/**`, `data/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** NW7
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Die Seekarte öffnet nur auf Tastendruck am Schiff und schließt mit Esc und B ohne Pause (B-1381/AC-01, AC-02).
- **AC-02** Das Schiff legt nur nach bestätigter Wahl ab, bei einem und mehreren Zielen, mit Tastatur und Gamepad (B-1381/AC-03, AC-04).
- **AC-03** Die Karte scrollt waagerecht und bringt jede Insel ganz ins Bild, bei beliebig vielen Inseln (B-1382/AC-01, AC-03, AC-04).
- **AC-04** Ladebilder und Weltbilder sind gemalt, in gemalten Welten wird kein Papierblatt mehr angefragt außer genannten Ausnahmen (B-1383/AC-01, AC-02).
- **AC-05** Jede Ebene hat ein eigenes Gebiet für ihren Endboss mit freiem Kampfplatz (B-1384/AC-01).
- **AC-06** Der Tiefen-Eingang ist mit nativen Regeln weg, in Regel, Bild, Radar und Ton (B-1385/AC-01, AC-04).
- **AC-07** Die Treppe im Wald ist ab Hub-Stufe 1 baubar und geht in beide Richtungen (B-1385/AC-02, AC-03); gewechselt wird nur mit der Aktionstaste (B-1385/AC-06). Nach einem Burgfall unten bleibt die Treppe nach oben stehen (B-1385/AC-07).
- **AC-08** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün (B-1385/AC-05).
- **AC-09** Beobachtung: Ralf gefallen Seekarte, Endboss-Gebiete und Ladebilder (B-1382/AC-02, B-1383/AC-03, B-1384/AC-02).
- **AC-10** Beide Treppen zeigen dasselbe Tor (B-1411/AC-01, AC-02).
- **AC-11** Jede Tiefe hat ihren eigenen Fluss, ohne messbar mehr Bildzeit (B-1413/AC-01, AC-02, AC-03).
- **AC-12** Jede Ebene hat ihren Endboss im eigenen Gebiet, nur der tiefste zählt für die Insel (B-1419/AC-01, AC-02, AC-03).
- **AC-13** Bürger und Truppen gehen langsam und laufen schnell, ohne zu rutschen (B-1420/AC-01, AC-02, AC-03).
- **AC-14** Freiwillige Endbosse schlafen wieder ein, Fliehende sind ein Viertel schneller, die Treppe nach oben ist unzerstörbar (B-1419/AC-04, B-1420/AC-05, B-1385/AC-08).
- **AC-15** Kronenraub zählt nur am Portal, der Ablauf-Test passt zum neuen Wald (B-1425/AC-01, AC-02, AC-03, B-1426/AC-01).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW8.1 | `NW8.1-abstieg-ueber-treppen.md` | Umsetzung | autonom | fertig |
| NW8.2 | `NW8.2-seekarte-bedienen.md` | Umsetzung | autonom | fertig |
| NW8.3 | `NW8.3-seekarte-gemalt.md` | Umsetzung | autonom | fertig |
| NW8.4 | `NW8.4-gebiete-der-endbosse.md` | Umsetzung | autonom | fertig |
| NW8.5 | `NW8.5-ladebilder-und-auswahl.md` | Umsetzung | autonom | fertig |
| NW8.6 | `NW8.6-alte-grafik-entfernen.md` | Umsetzung | autonom | fertig |
| NW8.7 | `NW8.7-review.md` | Review | autonom | blockiert |
| NW8.8 | `NW8.8-eigener-fluss-je-tiefe.md` | Umsetzung | autonom | fertig |
| NW8.9 | `NW8.9-endboss-in-jeder-ebene.md` | Umsetzung | autonom | fertig |
| NW8.10 | `NW8.10-natuerlicher-gang.md` | Umsetzung | autonom | fertig |
| NW8.11 | `NW8.11-boss-schlaeft-flucht-treppe.md` | Umsetzung | autonom | fertig |
| NW8.12 | `NW8.12-krone-und-ablauf-referenz.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
