# NW9.5 · Lager hinter der äußersten Mauer, Landstreicher nur oben

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.1
- **Tickets:** B-1391, B-1392, B-1424, B-1428
- **Kriterien:** AC-06, AC-08, AC-09, AC-14, AC-15

## Ziel

Kurze Wege für Handwerker, neue Leute nur von der Oberfläche.

## Kontext

`island/storage.rs` › `deposit_point` wählt schon das nächste Lager, `state/common.rs` › `outer_wall` kennt die äußerste Mauer. Camps entstehen in `world/mod.rs` aus der Level-Entität `recruitCamp`; `island/errand.rs` schickt Bürger schon über die Treppe.

## Erlaubte Dateien

- `data/hub.json`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-balance/src/**`
- `rust/crates/k3c-game/src/props/**`
- `docs/rules/**`
- `docs/glossar.md`
- `rust/crates/k3c-level/src/**`
- `testdata/rust/e2e/flow.json`

## Nicht-Ziele

Andere Preise.

## Schritte

1. Lager an die äußerste Mauer binden, Tests zuerst.
2. Landstreicher-Lager unten weglassen, oben hinter Mauern auflösen.
3. Bürger verteilen sich über die Treppe auf markierte Arbeit.
4. Regeltexte und Glossar nachziehen.
5. `island/errand.rs › surface_gear`: Schmiede und Bogner mitzählen (B-1424); den Test auf den echten Ort der Waffen umstellen.
6. Mindestabstand zwischen Bau und Portal (B-1428), Tests zuerst.
7. Ablauf-Test über den Schreibweg neu aufnehmen, Abweichungen begründen.

## Fertig, wenn

- [ ] AC-08, AC-09: Tests.
- [ ] AC-06: Goldens unverändert grün.
- [ ] AC-14: Tests.
- [ ] AC-15: Tests.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
