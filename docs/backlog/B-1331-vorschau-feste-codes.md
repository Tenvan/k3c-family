# B-1331 · Vorschau zeigt jedes Bild, jeden Film und jeden Klang mit festem Code und allen Fassungen

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM1
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf hat am 2026-12-23 den gemalten Look gewählt und verfolgt Entwürfe über eine Wegwerf-Vorschau in `.work/vorschau/`. Er spricht seine Rückmeldungen oft und braucht dafür kurze, dauerhafte Codes. Das Studio zeigt nur Papierschnitt-Assets und kennt weder Filme noch Fassungen.

## Ziel

Ralf sieht alle Entwürfe und fertigen Stücke des gemalten Looks an einer Stelle und kann jedes mit einem Code wie F14 ansprechen.

## Beteiligte und Zielgruppen

Ralf schaut, vergleicht und entscheidet; Claude und seine Maler stellen Stücke ein.

## Anforderungen

- Werkzeug in `tools/preview/` (bun, ohne Framework), Start mit `task vorschau`, nur auf 127.0.0.1:5198.
- Jedes Stück bekommt beim ersten Einstellen einen Code: Buchstabe der Art (S Szene, F Figur, Z Zauber, B Bau, L Landschaft, M Menü, K Klang, E Skizze) und eine Nummer, die es über alle Arten nur einmal gibt und die sich nie ändert.
- Code, Name, Titel, Teil und Gruppe stehen eingecheckt in `tools/preview/codes.json`; Fassungen und Medien liegen uneingecheckt in `.preview/`.
- Gleicher Name mit neuem Inhalt ergibt eine neue Fassung, gleicher Inhalt keine; alte Fassungen bleiben ansehbar.
- Seite: Übersicht nach Teilen und Gruppen, Großansicht mit Pfeiltasten (links und rechts Stück, hoch und runter Fassung), Zahlenraster, Zeitlupe und Pause für Filme, Sprung zu einem Code, Neues erscheint von selbst.
- Befehle `task vorschau:zeig` (einstellen) und `task vorschau:ablegen` (nicht gewählte Stücke nach „Abgelegt“).

## Nicht-Ziele

Welten-Editor und Balancing; Entfernen der Asset-Seiten des Studios (erst wenn kein Papierschnitt mehr gebraucht wird, eigenes Ticket im späteren Sprint); Bearbeiten von Bildern in der Seite.

## Regeln und Einschränkungen

Entscheidung 015. Server nur auf Loopback, kein Zugriff außerhalb von `.preview/`. Datei höchstens 400, Funktion höchstens 60 Zeilen. Keine neue Abhängigkeit; ffmpeg ist für die kleinen Ausgaben optional.

- **Bereich:** `tools/preview/**`, `Taskfile.yml`, `tsconfig.json`, `tools/checkdiff/**`, `.gitignore`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** taskfile

## Beispiele

Der Wolf-Lauf wird zum dritten Mal eingestellt: Er heißt weiter F21, die Karte zeigt Fassung 3, Pfeil runter zeigt Fassung 2.

## Ausnahme- und Fehlerfälle

Zwei Maler stellen gleichzeitig ein: beide bekommen verschiedene Nummern. Datei fehlt oder hat ein falsches Format: Meldung mit 🚫, keine Nummer vergeben. ffmpeg fehlt: Karte zeigt das große Bild.

## Akzeptanzkriterien

- **AC-01** Test: Zehn gleichzeitige Einstellungen ergeben zehn verschiedene Nummern, ein zweites Einstellen desselben Namens behält den Code.
- **AC-02** Test: Gleicher Inhalt erzeugt keine Fassung, geänderter Inhalt genau eine, ältere Dateien bleiben unverändert.
- **AC-03** Test: Der Server liefert nur Medien aus `.preview/`, Pfade nach außen und fremde Hosts ergeben 403.
- **AC-04** Beobachtung im Browser: Übersicht, Großansicht, Fassungen, Raster und Sprung zum Code funktionieren mit der Tastatur.
- **AC-05** Der Bestand aus `.work/vorschau/` ist mit denselben Codes übernommen.

## Offene Fragen

keine

## Notizen

Freigabe und Umfang: Ralf, Sprachnachrichten und Dialog vom 2026-12-23 („Nur Grafik und Klang“).
