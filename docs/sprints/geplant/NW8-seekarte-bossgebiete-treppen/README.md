# NW8 · SIM, CLI · Seekarte, Endboss-Gebiete, Abstieg über Treppen, letzte alte Grafik

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** SIM, CLI
- **Reife:** bereit
- **Tickets:** B-1372, B-1381, B-1382, B-1383, B-1384, B-1385
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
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
- **AC-07** Die Treppe im Wald ist ab Hub-Stufe 1 baubar und geht in beide Richtungen (B-1385/AC-02, AC-03).
- **AC-08** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün (B-1385/AC-05).
- **AC-09** Beobachtung: Ralf gefallen Seekarte, Endboss-Gebiete und Ladebilder (B-1382/AC-02, B-1383/AC-03, B-1384/AC-02).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW8.1 | `NW8.1-abstieg-ueber-treppen.md` | Umsetzung | autonom | offen |
| NW8.2 | `NW8.2-seekarte-bedienen.md` | Umsetzung | autonom | offen |
| NW8.3 | `NW8.3-seekarte-gemalt.md` | Umsetzung | autonom | offen |
| NW8.4 | `NW8.4-gebiete-der-endbosse.md` | Umsetzung | autonom | offen |
| NW8.5 | `NW8.5-ladebilder-und-auswahl.md` | Umsetzung | autonom | offen |
| NW8.6 | `NW8.6-alte-grafik-entfernen.md` | Umsetzung | autonom | offen |
| NW8.7 | `NW8.7-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
