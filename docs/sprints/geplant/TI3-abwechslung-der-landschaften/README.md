# TI3 · CLI · Abwechslung der Landschaften: Hintergründe und Wahrzeichen

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1393, B-1394
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Ralf hat beim Anspielen am 2026-12-24 die Landschaften als zu gleichförmig empfunden, der Felsbogen der Höhle gefiel ihm.

## Ziel

Jede Ebene ist unterwegs abwechslungsreich. Am Ende sichtbar: mehrere Gegenden und Wahrzeichen je Ebene.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- B-1393 › Anforderungen
- B-1394 › Anforderungen

## Nicht-Ziele

Spielregeln, Balancing.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** TI2
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Mindestens drei Gegenden je Ebene (B-1393/AC-01).
- **AC-02** Mindestens vier Wahrzeichen je Ebene, frei von Bauplätzen (B-1394/AC-01, AC-02).
- **AC-03** 🧑 Ralf nimmt die Abwechslung ab.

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
