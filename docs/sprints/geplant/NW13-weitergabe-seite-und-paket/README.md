# NW13 · PLAT · Weitergabe: Präsentationsseite und Paket

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** PLAT
- **Reife:** Entwurf
- **Tickets:** B-908, B-1141
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Die öffentliche Seite beschreibt noch das Go-Spiel mit Papierschnitt-Grafik und Studio. Das Paket lief zuletzt am 2026-11-19 auf einem anderen Rechner, ohne Doppelklick- und Tonprobe.

## Ziel

Ralf kann das Spiel zeigen und weitergeben. Am Ende sichtbar: neue Seite im Netz, Doppelklick-Start auf dem zweiten PC.

## Beteiligte und Zielgruppen

Besucher der Seite, Mitspieler ohne Entwicklungswerkzeuge; Umsetzung Claude, Freigabe und Abnahme Ralf.

## Anforderungen

- B-908 › Anforderungen
- B-1141 › Anforderungen

## Nicht-Ziele

Installationsprogramm, Download-Angebot.

## Regeln und Einschränkungen

Die Seite bleibt rein statisch. Veröffentlicht wird erst nach Ralfs Freigabe.

- **Bereich:** `site/**`, `tests/pagesSite.test.ts`, `tools/rustpaket/**`, `rust/crates/k3c-game/src/main.rs`, `rust/Taskfile.yml`
- **Abhängig von:** NW5, NW12
- **Braucht 🧑:** Freigabe, Abnahme, Gerät
- **Sperre:** taskfile

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Die Seite beschreibt den heutigen Stand (B-908/AC-01, AC-02).
- **AC-02** Das Paket hat volle Lizenztexte und kein Konsolenfenster (B-1141/AC-01, AC-02).
- **AC-03** 🧑 Ralf gibt die Seite frei und startet das Paket auf dem zweiten PC (B-908/AC-03, B-1141/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Paket: Lizenztexte, kein Konsolenfenster (AC-02)
- Seite: neue Bilder, Texte, Anleitung (AC-01)
- Review (AC-01 bis AC-03)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
