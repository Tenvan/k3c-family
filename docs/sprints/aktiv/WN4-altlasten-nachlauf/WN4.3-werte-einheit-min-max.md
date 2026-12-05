# WN4.3 · Welt-Werte mit Einheit und Bereich; erledigte Tickets schließen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn4/3-werte-einheit-min-max
- **Abhängig von:** –
- **Tickets:** B-1177, B-975, B-1168, B-1169, B-1170, B-1171, B-1172, B-1173, B-1256, B-882
- **Kriterien:** AC-03, AC-04

## Ziel

Die Werte-Tabelle zeigt Einheit und Bereich je Welt-Wert; erledigte und überholte Tickets sind geschlossen.

## Kontext

Studio-Backend `world/values.rs`, `tools/webkit`, Ticket B-1177.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/**`
- `tools/webkit/**`
- `docs/rules/welten.md`

## Nicht-Ziele

Neue Prüfregeln in der Engine.

## Schritte

1. Metadaten, Tabelle, Tests.
2. Tickets schließen.

## Fertig, wenn

- [x] AC-03, AC-04.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-03 umgesetzt, geprüft (`value_meta_tests.rs`, `ValueField.test.tsx`, `valueEdit.test.ts`, `WorldValuesMeta.test.tsx`). Grenzen gibt es nur, wo die Engine prüft; Regler nur bei Hub-Plätzen. Review (k3c-workbench): Hub-Stufen aus Overrides jetzt mitgezählt.
- AC-04: B-975, B-1168 bis B-1173, B-1256 erledigt; B-882 verworfen; übrige warten auf Ralf.
- Nicht geprüft: kein Browser-Durchlauf im Studio, Regler nicht mit der Maus.
