# B-1298 · Assets lassen sich im Katalog mit einem lokalen Modell neu zeichnen

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM2
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** autonom, Claude (2026-11-29, Ziel „Projekt LOK abarbeiten“)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Assets entstehen und ändern sich nur im Chat mit einem Agenten über `assets_*` (Entscheidung 005). Im Katalog lässt sich ein Asset nur ansehen.

## Ziel

Im Katalog lässt sich ein Asset ohne Cloud neu rendern und mit einem lokalen Textmodell überarbeiten: Das Modell ändert die JSON-Spec, der vorhandene Renderer zeichnet, gespeichert wird erst nach der Vorschau.

## Beteiligte und Zielgruppen

🧑 als Game- und Grafik-Designer; Agenten behalten ihren Weg über `assets_*`.

## Anforderungen

1. Alle Einzelteile mit Bild, Elternteil, Lagenzahl und Materialien sehen.
2. Ein Teil in Liste oder Vorschau wählen und den Auftrag darauf begrenzen.
3. Die Auswahl wieder aufheben.
4. Ein Asset ohne Modell aus der gespeicherten Spec neu rendern.
5. Das lokale Modell aus einer Liste wählen.
6. In einem deutlich sichtbaren Prompt-Feld beschreiben, was sich ändern soll, in jedem Zustand.
7. Satzvorlagen (Material, Proportion, Detail, Animation) ins Feld übernehmen.
8. Sehen, dass das Modell arbeitet und wie lange, und abbrechen.
9. „Jetzt“ und „Vorschlag“ nebeneinander sehen, in gewählter Animation und Zoomstufe.
10. Geänderte Felder je Teil mit vorher und nachher sehen.
11. Vorschlag übernehmen, verwerfen oder neu erzeugen.
12. Bei ungültigem Vorschlag Feld und Regel sehen und mit diesem Hinweis neu versuchen.
13. Ohne Modell oder Laufzeit eine Anleitung sehen; „Nur neu rendern“ geht trotzdem.
14. Nach dem Übernehmen die Änderung auf der Review-Seite gegen Git sehen.
15. Im Prompt auf andere Assets verweisen (`@id`, mit Vorschlagsliste beim Tippen, oder über die Auswahl „Vorbild“, die auch den deutschen Namen zeigt) und deren Farben und Materialien übernehmen (🧑 2026-11-29). Vorbilder sind mit Bild sichtbar und entfernbar.

Qualität: Gleiche Spec ergibt gleiche PNGs; das Studio bleibt bedienbar.

## Nicht-Ziele

Variationen ableiten (B-1299), Vorlagen aus einem Bildmodell (B-1300), Bildmodelle, die Spielgrafik malen, neue Assets ohne Ausgangs-Asset, Styleguide ändern, Assets löschen, Cloud-Modelle, Chat-Verlauf, eigener Zurücknehmen-Knopf (geht über Git).

## Regeln und Einschränkungen

- Design: `docs/decisions/005/mockup-katalog-neuzeichnen.html` (🧑 abgenommen 2026-11-29), Teil „Überarbeiten“.
- Nachtrag zu Entscheidung 005: Die Oberfläche darf schreiben. Spec-Änderungen nur nach sichtbarer Vorschau und über den geprüften Schreibweg; „Nur neu rendern“ ohne Vorschau, es ändert keine Spec, nur Ausgabe, Index und `golden.json` (`paperassets/job.rs`). `assets/readonly.test.tsx` erlaubt genau diese Aufrufe und die Eingabefelder. Schreibende Controls nur im Bereich Assets, nicht in der Katalog-Ansicht des Welten-Editors (`world/CatalogTab.tsx` nutzt dieselbe `AssetDetail`).
- Vorschlag ohne Schreiben: Der Schreibweg (`paperassets/set.rs`) prüft und rendert schon in einen Temp-Ordner und wird geteilt. Der Vorschlag liefert alle Frames als Daten (`assetsFrame` rendert keinen ungespeicherten Stand), Feld-Diff und Pixel-Anteil und ändert nur Temp-Dateien unter `.cache/paper/`. „Übernehmen“ nutzt den Schreibweg von `assets_set` und lehnt ab, wenn sich die Spec seither geändert hat.
- Modellantwort ist nicht vertrauenswürdig: nur kleine Änderungen an benannten Teilen, nie Pfade oder die ganze Datei; das Backend baut den Patch (`teile` nach Teil-ID, `paperassets/teile.rs`; `lagen` ersetzt ein Merge-Patch als Ganzes). Änderungen außerhalb des gewählten Teils werden abgelehnt.
- Laufzeit llama.cpp als Argumentliste ohne Shell, mit Zeitlimit und Abbruch, höchstens ein Lauf. Modellverwaltung aus B-1297.
- Neue Begriffe (Vorschlag) zuerst ins Glossar. Keine neue Abhängigkeit im Build. Review vor dem Commit.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `tools/k3c-studio/frontend/**`, `tools/paper/fixtures/ui/**`, `docs/decisions/005-papierschnitt-assets-mcp.md`, `docs/standards/paper-mcp.md`, `docs/glossar.md`
- **Abhängig von:** B-1297
- **Braucht 🧑:** Freigabe, Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

- `priesterin`, „Die Hakama blau statt rot, der Gürtel bleibt rot.“ → `material` `koenigsrot` → `koenigsblau` in den vier Bein-Teilen, `rumpf` unverändert.
- Teil `zopf` gewählt, „Haare schwarz“ → nur `zopf` ändert sich.
- `bauer`, „Passe die Farben an @krieger an“ → Materialien des Bauern werden denen des Kriegers angeglichen, Formen bleiben; `krieger` bleibt unverändert.

## Ausnahme- und Fehlerfälle

- Keine Laufzeit oder kein Modell → Anleitung, Prompt gesperrt, „Nur neu rendern“ aktiv.
- Kein gültiges JSON, unbekanntes Teil oder Material, Render-Fehler, nicht mögliche Änderung → abgelehnt mit Grund, nichts geschrieben, Antwort ansehbar.
- Antwort ändert nichts → Meldung, kein „Übernehmen“.
- Zeitlimit oder Abbruch → Prozess beendet, Prompt bleibt.
- Spec inzwischen geändert → „Übernehmen“ abgelehnt.
- Asset-Wechsel im Lauf → Ergebnis erscheint nicht beim neuen Asset.
- Asset zu groß fürs Kontextfenster (bis rund 50 KB) → nur gewählte Teile senden oder ablehnen.
- Unbekanntes `@id` → Hinweis vor dem Lauf, nichts wird geraten.
- Vorbild verlangt Formen oder Details → mit Hinweis abgelehnt, bis B-1299 sie übernehmen kann.

## Akzeptanzkriterien

- **AC-01** Alle Teile mit Bild, Elternteil, Lagenzahl, Materialien; Wahl in Liste und Vorschau ist dieselbe und aufhebbar; Satzvorlagen füllen das Feld; Welten-Editor ohne schreibende Controls (Frontend-Tests).
- **AC-02** „Nur neu rendern“ erzeugt die PNGs ohne Modell (Backend-Test).
- **AC-03** Ein Vorschlag verändert keine Spec, Ausgabe oder Index-Datei (Backend-Test mit Attrappen-Modell).
- **AC-04** „Übernehmen“ schreibt genau den gezeigten Vorschlag; bei geänderter Spec abgelehnt (Backend-Test).
- **AC-05** Ungültige Antwort und Änderung außerhalb des gewählten Teils mit Feld und Regel abgelehnt (Backend-Test).
- **AC-06** Zustände Bereit, Läuft, Vorschlag, Abgelehnt, Kein Modell wie im Design; „Noch einmal mit diesem Hinweis“ gibt Feld und Regel ans Modell; Übernommenes steht auf der Review-Seite (Tests).
- **AC-07** Abbruch und Zeitlimit beenden den Prozess; ein zweiter Lauf wird abgelehnt (Backend-Test).
- **AC-08** Probe vor dem Bau der Modellanbindung: mindestens 8 echte Prompts je vorhandenem Modell, davon mindestens 3 mit Vorbild, Ergebnis (gültig, richtig, Dauer) im Session-Ergebnis; Zielwert legt 🧑 danach fest.
- **AC-09** 🧑 überarbeitet im Studio ein Asset mit echtem Modell (manuelle Abnahme).
- **AC-10** `@id` und die Auswahl „Vorbild“ führen zum selben Verweis; unbekannte IDs werden gemeldet; das Modell bekommt vom Vorbild nur Teile und Materialien, geändert wird nur das offene Asset (Frontend- und Backend-Test).

## Offene Fragen

- Welches Textmodell reicht? Default: die vorhandenen testen (AC-08), sonst schlägt Claude ein größeres vor.
- Schränkt llama.cpp die Ausgabe zuverlässig auf ein JSON-Schema ein? Vermutet; in der Probe prüfen.
- Proportionen: Pfaddaten kann das Modell vermutlich nicht. Default: erst nur Material, Ton und Pivot, Weiteres nach der Probe.

## Notizen

Reihenfolge: Einzelteile und neu rendern, Probe AC-08, Vorschlag und Übernehmen, Modellanbindung. Tests an Backend-Methoden (Modelllauf und Render-CLI als Attrappe) und Katalog-Seite mit Mock-Backend; keine Tests mit echtem Modell in CI. Design samt Vorbild-Verweisen 🧑 abgenommen 2026-11-29 (keine Spec-Freigabe).
