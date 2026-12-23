# GM1 · DEV · Vorschau mit festen Codes: Bilder, Filme und Klänge ansehen, vergleichen, Änderungen wünschen

- **Status:** erledigt
- **Projekt:** GML
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** B-1331, B-1332
- **Start-Commit:** 41ec4e963
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23

## Ausgangslage

Entwürfe des gemalten Looks liegen in einer Wegwerf-Vorschau unter `.work/`. Das Studio zeigt nur Papierschnitt-Assets.

## Ziel

Ralf öffnet mit `task vorschau` eine Seite mit allen Bildern, Filmen und Klängen des gemalten Looks, jedes mit festem Code und Fassungen, und hinterlässt Änderungswünsche direkt an der Bildstelle. Am Ende sichtbar: die Seite auf 127.0.0.1:5198 mit dem übernommenen Bestand.

## Beteiligte und Zielgruppen

Ralf schaut und wünscht; Claude und seine Maler stellen ein und antworten.

## Anforderungen

B-1331 › Anforderungen, B-1332 › Anforderungen. Dazu Entscheidung 015 (gemalter Look statt Papierschnitt, Vorschau ersetzt den Grafik- und Klangteil des Studios) und die Glossar-Einträge „Gemalter Look“, „Vorschau“ und „Fassung“.

## Nicht-Ziele

Gemalte Grafik im Spiel (folgt in den nächsten Sprints von GML); Abbau der Studio-Seiten.

## Regeln und Einschränkungen

Klein bleiben: bun, HTML, CSS und JavaScript ohne Framework und ohne neue Abhängigkeit. Keine Rust-Änderung.

- **Bereich:** `tools/preview/**`, `docs/decisions/015-gemalter-look.md`, `Taskfile.yml`, `tsconfig.json`, `tools/checkdiff/**`, `.gitignore`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** taskfile

## Beispiele

„S1, Feld 45: Umhang länger“ ist ohne Rückfrage eindeutig.

## Ausnahme- und Fehlerfälle

Port 5198 belegt: Meldung mit ❌ und Hinweis auf den laufenden Prozess, kein zweiter Server.

## Akzeptanzkriterien

- **AC-01** Codes sind eindeutig und dauerhaft, auch bei gleichzeitigem Einstellen (B-1331/AC-01).
- **AC-02** Fassungen entstehen nur bei geändertem Inhalt und bleiben erhalten (B-1331/AC-02).
- **AC-03** Der Server gibt nur Medien der Vorschau heraus und nimmt Wünsche nur von der eigenen Seite an (B-1331/AC-03, B-1332/AC-02).
- **AC-04** Übersicht, Großansicht, Fassungen, Raster, Zeitlupe und Sprung zum Code gehen mit der Tastatur (B-1331/AC-04).
- **AC-05** Bestand mit denselben Codes übernommen (B-1331/AC-05).
- **AC-06** Wünsche werden gespeichert, angezeigt, beantwortet (B-1332/AC-01, B-1332/AC-03).
- **AC-07** Entscheidung 015 und Glossar beschreiben gemalten Look und Vorschau.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| GM1.1 | `GM1.1-werkzeug-und-seite.md` | Umsetzung | autonom | fertig |
| GM1.2 | `GM1.2-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

- 2026-12-23: AC-01 bis AC-07 erfüllt, Nachweise in GM1.1 und GM1.2; sechs Review-Befunde behoben.
- Neu: B-1333 (Projekt KOP, Sprint KO1), Idee 🧑 zum dritten Spieler.
- Abnahme-Ticket: keins, der Sprint berührt weder Sim noch Balance noch Gen; das Projekt bekommt am Ende genau eins.
- Version: v0.25.0 vorgeschlagen (Minor, neues Werkzeug Vorschau); gesetzt erst nach Bestätigung durch 🧑.
