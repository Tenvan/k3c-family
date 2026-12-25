# TI6 · SIM · Besondere Bauten: jede Welt spielt sich anders

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** SIM
- **Reife:** Entwurf
- **Tickets:** B-1418, B-1431
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)

## Ausgangslage

Ralf hat am 2026-12-24 aus den Skizzen acht Bauten gewählt und das Ninja-Dojo ergänzt.

## Ziel

Ägypten, Sengoku und Britannien spielen sich spürbar anders.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1418 › Anforderungen
- B-1431 › Anforderungen

## Nicht-Ziele

Besondere Bauten im Königswald, großes Torii.

## Regeln und Einschränkungen

Neue Regeln nur mit `native_rules`, Werte vorläufig, jeder Bau wirkt für beide Monarchen.

- **Bereich:** `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-game/src/{props,actors,hud,audio}/**`, `tools/paint/assets/**`, `data/**`, `docs/rules/**`
- **Abhängig von:** TI4
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Die acht gewählten Bauten wirken in ihrer Welt (B-1418/AC-01, AC-02).
- **AC-02** Ninjas lauern vor der Mauer (B-1431/AC-01, AC-02, AC-03).
- **AC-03** 🧑 Ralf gefallen die Bauten (B-1418/AC-03, B-1431/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
