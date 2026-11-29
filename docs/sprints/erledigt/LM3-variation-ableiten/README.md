# LM3 · DEV · Variationen aus vorhandenen Assets ableiten

- **Status:** erledigt
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 59d89fd17
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (2026-11-29)

## Ausgangslage

Siehe B-1299.

## Ziel

Aus einem Asset lassen sich Variationen ableiten. Am Ende sichtbar: Vorschläge nebeneinander, „anlegen“.

## Beteiligte und Zielgruppen

🧑 als Designer und Abnehmer.

## Anforderungen

B-1299 › Anforderungen.

## Nicht-Ziele

Einbinden ins Spiel; B-1300.

## Regeln und Einschränkungen

Wie in B-1299.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`, `docs/glossar.md`
- **Abhängig von:** LM2
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** –

## Beispiele

Siehe B-1299.

## Ausnahme- und Fehlerfälle

Siehe B-1299.

## Akzeptanzkriterien

- **AC-01** B-1299/AC-01 bis AC-03 und AC-05 (Ableiten, anlegen, übernehmen).

B-1299/AC-04 bleibt manuelle Abnahme 🧑.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM3.1 | `LM3.1-ableiten-anlegen.md` | Umsetzung | autonom | fertig |
| LM3.2 | `LM3.2-review.md` | Review | autonom | fertig |

- LM3.1: Ableiten und anlegen (B-1299/AC-01 bis AC-03)
- LM3.2: Review

## Abnahme

2026-11-29: AC-01 geprüft (Ergebnis LM3.1). Review vor dem Commit: drei Befunde behoben, Nachprüfung ohne schwere Befunde.
Läufe: `check:dev` grün; `task check` 2359/2360, der eine rote Test (`gen.test.ts`) läuft allein grün.
Neues Ticket B-1303 (Figuren-Vorschlag dauert Minuten, Sprint LM5). Abnahme-Ticket B-1304.
Offen: manuelle Abnahme B-1299/AC-04 (🧑).
