# B-1578 · Mauer- und Turmschilder erst nach dem Roden

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-31, Ralf: „Eine Mauer von einem Baum. Das darf eigentlich gar nicht sein.“ Mauer- und Turmplätze zeigen ihr Schild schon im dichten Wald, obwohl man dort erst nach dem Roden bauen kann.

## Ziel

Im Wald stehen keine Bauschilder; sie erscheinen, wo gebaut werden kann.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Leere Mauer- und Turmplätze sind unsichtbar, solange im Freiraum Bäume oder Felsen stehen.
- Danach erscheinen Schild und Preis.
- Ruinen und angezahlte Plätze bleiben sichtbar.

## Nicht-Ziele

Spielregeln, Lage der Plätze, Baumschule (ihr Schild sagt weiter „erst roden“).

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/view/simview.rs`, `rust/crates/k3c-game/src/game/boards_stand_tests.rs`, `docs/rules/materialien-gebaeude.md`
- **Abhängig von:** B-652, B-1432
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Der König reitet durch den Wald und sieht nur Wald. Nach dem Roden steht dort das Schild der Mauer.

## Ausnahme- und Fehlerfälle

Ein zerstörter Turm bleibt als Ruine sichtbar.

## Akzeptanzkriterien

- **AC-01** Test: Mit Bäumen im Freiraum ist kein leerer Mauer- oder Turmplatz sichtbar, danach schon, in allen Welten.
- **AC-02** 🧑 Ralf reitet durch den Wald und sieht kein Mauerschild.

## Offene Fragen

keine

## Notizen

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: wald-schilder). Befunde daraus werden neue Tickets.
