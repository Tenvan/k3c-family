# WN2 · SIM, CLI, DEV · Welten-Nachlauf aus WE3, WE7, WE8 und GS3

- **Status:** aktiv
- **Projekt:** WZN
- **Domäne:** SIM, CLI, DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 938e48dcd
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05

## Ausgangslage

WE3, WE7, WE8 und GS3 sind geschlossen. Bestandsaufnahme 2026-12-05: Assets, Event-Code, Andenken und Chronik sind im Code; offen sind die Filterung der Ankündigungen, fehlende Tests, die Trophäen-Assets im Spiel und die Zuordnung in den Welten.

## Ziel

Welt-Events werden nur angekündigt, wo sie wirken; die drei Welten nutzen Skins, Namen und Events; Trophäen erscheinen als Assets. Am Ende sichtbar: Welten mit eigenen Varianten und Events am PC.

## Beteiligte und Zielgruppen

Spieler (2 Spieler); Ralf (🧑) für Sichtungen und Abnahmen.

## Anforderungen

`B-1268 › Anforderungen`, `B-995 › Anforderungen`, `B-1262 › Anforderungen`, `B-996 › Anforderungen`.

## Nicht-Ziele

Sim-, Balance- und Gen-Läufe (B-1316). Asset-Änderungen (B-989 → PN1, Lane zweit), damit auch der Barken-Skin.

## Regeln und Einschränkungen

`testdata/golden` und `testdata/rust` bleiben unverändert. Weltdateien nur über `world_*`.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-game/**`, `rust/crates/k3c-data/**`, `rust/tools/crates/k3c-studio/**`, `data/paper.json`, `data/worlds/**`, `docs/rules/bosse.md`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Frieden-Welt → kein Event-Banner.

## Ausnahme- und Fehlerfälle

Asset fehlt → Skin weglassen bzw. gezeichnete Form.

## Akzeptanzkriterien

- **AC-01** `B-1268/AC-01`.
- **AC-02** Überfall, Sandsturm und Nebel sind getestet: Lohn, ohne Portale, Vollmond-Überlagerung, gleicher Seed (`B-991/AC-02`, `B-991/AC-03`, `B-992/AC-03`).
- **AC-03** Ankündigung in der Dämmerung, Banner nur wo das Event wirkt (`B-995/AC-01`, `B-995/AC-02`).
- **AC-04** `B-1262/AC-01`, `B-1262/AC-02`.
- **AC-05** `B-1260/AC-01`.
- **AC-06** Sengoku, Nil und Britannien haben Namen ohne wörtliche Anführungszeichen und ihr Event, Welt-Overrides `welt-events` laden (`B-1318/AC-01`); `world_check` ohne Fehler.
- **AC-07** Jedes übernommene Ticket ist erledigt, verworfen (mit Grund) oder wartet nur noch auf eine Abnahme von Ralf.
- **AC-08** Das Spiel lädt und zeichnet die Skins der Welt für Gegner, Naturknoten, Ausgang, Portal, Turm und Farm mit Rückfall auf das Basis-Asset, und die drei Welten nutzen sie (`B-994/AC-01`, `B-994/AC-02`, `B-996/AC-01`); Gegner-Namen anzeigen liegt in B-1320, der Pagoden-Skin in B-1321.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WN2.1 | `WN2.1-welt-events-sim.md` | Umsetzung | autonom | fertig |
| WN2.2 | `WN2.2-ankuendigung-und-trophaeen.md` | Umsetzung | autonom | fertig |
| WN2.3 | `WN2.3-welten-zuordnen.md` | Umsetzung | autonom | fertig |
| WN2.4 | `WN2.4-review.md` | Review | autonom | verworfen |
| WN2.5 | `WN2.5-skins-im-spiel.md` | Umsetzung | autonom | fertig |
| WN2.6 | `WN2.6-abnahme.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
