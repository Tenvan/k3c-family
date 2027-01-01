# TI3 · CLI · Abwechslung der Landschaften: Hintergründe und Wahrzeichen

- **Status:** erledigt
- **Projekt:** TIE
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1393, B-1394
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (Auftrag 🧑 2027-01-01)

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

2027-01-01: AC-01 und AC-02 erfüllt, Nachweise stehen in B-1393 und B-1394 (archiviert). Umgesetzt ohne eigene Session-Dateien im Dauerauftrag ab 2026-12-30 (PR 1006). Die Abnahme durch 🧑 läuft über die Abnahmeliste. Sim und Balance: B-1285 nach Aufhebung der Sperre.
