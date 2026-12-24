# BAL11 · SIM · Nach Aufhebung der Sperre: alle Welten messen, Startwerte berechnen

- **Status:** geplant
- **Projekt:** BAL
- **Domäne:** SIM
- **Reife:** Entwurf
- **Tickets:** B-1285, B-1174
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Bis 2026-12-24 lagen hier 30 Tickets, fast alle Abnahme-Läufe der Umstellung von Go auf Rust. Go und `check:race` gibt es nicht mehr; die gesperrten Läufe sind in B-1285 zusammengefasst. Simulation und Balancing sind seit 2026-11-11 gesperrt.

## Ziel

Wir wissen, wie stabil und ausgewogen die Welten sind, und finden gute Werte mit weniger Läufen. Am Ende sichtbar: ein Bericht unter `reports/`.

## Beteiligte und Zielgruppen

Ralf entscheidet über die Sperre und die Werte; Umsetzung Claude.

## Anforderungen

- B-1285 › Anforderungen
- B-1174 › Anforderungen

## Nicht-Ziele

Werte ändern; das folgt aus dem Bericht im Gespräch.

## Regeln und Einschränkungen

Startet erst, wenn Ralf die Sperre ausdrücklich aufhebt.

- **Bereich:** `rust/crates/k3c-balance/**`, `data/balance-model.json`, `reports/**`
- **Abhängig von:** NW12
- **Braucht 🧑:** Freigabe, Entscheidung
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Bricht eine Welt ab, bekommt der Fehler ein eigenes Ticket.

## Akzeptanzkriterien

- **AC-01** Alle Welten sind gemessen (B-1285/AC-01, AC-02, AC-03).
- **AC-02** Modell und Tuning sind gebaut (B-1174/AC-01, AC-02).
- **AC-03** Modell und Tuning halten die Ziele im Lauf (B-1174/AC-03, AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Alle Welten messen (AC-01)
- Rechenmodell für Startwerte (AC-02)
- Tuning über die Empfindlichkeit, Abgleich (AC-02, AC-03)
- Review (AC-01 bis AC-03)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
