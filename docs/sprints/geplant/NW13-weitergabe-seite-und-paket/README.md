# NW13 · PLAT · Weitergabe: Präsentationsseite und Paket

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** PLAT
- **Reife:** Entwurf
- **Tickets:** B-908, B-1118
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Die öffentliche Seite beschreibt noch das Go-Spiel mit Papierschnitt-Grafik und Studio. Die EXE hat kein Symbol.

## Ziel

Ralf kann das Spiel zeigen. Am Ende sichtbar: neue Seite im Netz, Symbol auf dem Desktop.

## Beteiligte und Zielgruppen

Besucher der Seite, Mitspieler ohne Entwicklungswerkzeuge; Umsetzung Claude, Freigabe und Abnahme Ralf.

## Anforderungen

- B-908 › Anforderungen
- B-1118 › Anforderungen

## Nicht-Ziele

Installationsprogramm, Download-Angebot.

## Regeln und Einschränkungen

Läuft nur auf dem Hauptrechner, Ralf entscheidet dort über Grafik und Klang. Entscheidung 015. Die Seite bleibt rein statisch und geht erst nach Ralfs Freigabe online.

- **Bereich:** `site/**`, `tests/pagesSite.test.ts`, `rust/crates/k3c-game/build.rs`, `rust/crates/k3c-game/assets/**`, `rust/crates/k3c-game/Cargo.toml`, `rust/Cargo.lock`, `tools/rustpaket/**`
- **Abhängig von:** NW5, NW12
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** deps

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Die Seite beschreibt den heutigen Stand (B-908/AC-01, AC-02).
- **AC-02** EXE mit Symbol und Manifest (B-1118/AC-01, AC-02).
- **AC-03** 🧑 Ralf gibt Seite und Symbol frei (B-908/AC-03, B-1118/AC-03).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Symbol und Manifest, Vorschlag in der Vorschau (AC-02)
- Seite: neue Bilder, Texte, Anleitung (AC-01)
- Review (AC-01 bis AC-03)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
