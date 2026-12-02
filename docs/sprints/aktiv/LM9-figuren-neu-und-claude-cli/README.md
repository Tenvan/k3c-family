# LM9 · DEV · Neue Figuren und Komplett-Umbau im Katalog, Claude CLI als Modell

- **Status:** aktiv
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** B-1313
- **Start-Commit:** a03639a40
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-11-30 Chat-Auftrag

## Ausgangslage

Im Katalog des Studios darf das Modell bisher nur Material, Ton und Übernahmen ändern (`revise/change.rs`) oder Kopie, Farbvariante und Stufe ableiten (`revise/derive.rs`). Neue Figuren und ein Komplett-Umbau sind nicht möglich, als Modell steht nur llama.cpp zur Wahl (B-1313).

## Ziel

Der Katalog erzeugt eine neue Figur als ganze Spec oder baut ein Asset komplett um, mit lokalem llama.cpp oder dem Claude CLI.

Am Ende sichtbar: Im Studio unter Assets › Katalog › Umbau gibt es die Arten „neu“ und „komplett“ sowie „Claude CLI“ in der Modellwahl; während der Verarbeitung zeigt ein Modal den Fortschritt.

## Beteiligte und Zielgruppen

Ralf als Game- und Level-Designer im Studio (🧑, bewertet Qualität und Dauer selbst); Claude setzt um.

## Anforderungen

B-1313 › Akzeptanzkriterien. Sprint-eigen: keine.

## Nicht-Ziele

Messung von Qualität oder Dauer der Modelle (bewertet Ralf selbst); weitere Asset-Gruppen außer Figuren über die bestehende Umbau-Logik hinaus.

## Regeln und Einschränkungen

Claude CLI ohne Shell als Argumentliste, nur Tool `Read` auf `.cache/paper/revise`; geschrieben wird erst bei „anlegen“/„ersetzen“ nach Prüfung und Render. Dateien ≤ 400 Zeilen, Funktionen ≤ 60 Zeilen.

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, nur IDs und Pfade:

- **Bereich:** `rust/tools/crates/k3c-studio/src/revise/**`, `rust/tools/crates/k3c-studio/src/app/revise.rs`, `rust/tools/crates/k3c-kit/src/llm/mod.rs`, `tools/k3c-studio/frontend/src/api/**`, `tools/k3c-studio/frontend/src/assets/redraw/**`
- **Abhängig von:** LM8
- **Braucht 🧑:** Abnahme AC-02
- **Sperre:** –

## Beispiele

Ralf wählt „neu“, beschreibt einen Steingolem und „Claude CLI“ → das Modell liefert eine ganze Spec, das Studio prüft und rendert sie, „anlegen“ schreibt das neue Asset.

## Ausnahme- und Fehlerfälle

Claude CLI fehlt → der Fehler nennt das. Modell liefert keine Teile oder kein JSON → Ablehnung ohne Schreiben. JSON hinter freiem Text → wird gefunden.

## Akzeptanzkriterien

- **AC-01** B-1313/AC-01 bis AC-05.
- **AC-02** B-1313/AC-06 (🧑).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM9.1 | `LM9.1-ganze-spec-und-claude-cli.md` | Umsetzung | autonom | fertig |
| LM9.2 | `LM9.2-review.md` | Review | autonom | in Arbeit |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
