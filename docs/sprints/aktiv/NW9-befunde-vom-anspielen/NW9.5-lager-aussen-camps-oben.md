# NW9.5 · Lager hinter der äußersten Mauer, Landstreicher nur oben

- **Status:** fertig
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

- [x] AC-08, AC-09: Tests.
- [x] AC-06: Goldens unverändert grün.
- [x] AC-14: Tests.
- [x] AC-15: Tests.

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

2026-12-25, Stand vor dem Commit.

- **AC-08 Lager:** Je Seite ein eigenes Lager burgseitig der äußersten gebauten Mauer, ohne Mauer hinter dem Platz der innersten; es zieht mit der Mauer um und behält Stufe und HP (`island/storage_place.rs`). Tests u. a. `auf_beiden_seiten_hinter_der_aeussersten_mauer`, `neue_und_verlorene_mauer_ziehen_das_lager_nach`, `speichern_und_laden_mitten_im_umzug`, `handwerker_liefern_im_lager_ihrer_seite`. Bilder S669.
- **AC-09 Leute:** Landstreicher-Lager und Nachwuchs nur oben; innerhalb einer fertigen Mauer fällt das Lager, dort ist eine Taverne baubar. Handwerker und Bergleute verteilen sich über die Treppen auf wartende Arbeit (`island/crew.rs`, zehn Tests).
- **AC-14 Waffen:** Werkstatt, Schmiede und Bogner zählen als Vorrat oben, nie mehr Läufer als Stücke (`errand_takt_tests.rs`).
- **AC-15 Portale:** mindestens 60 Units Abstand zum Bau, auf kleinen Inseln so weit wie möglich (`k3c-level/src/lair_gap.rs`).
- **AC-06:** Eingefrorene Daten unverändert, alle `golden_*` grün. Takt mit 200 Leuten im Mittel 0,10 ms wie vorher.
- **Abweichungen:** Heilplatz −40 → −24 und Rüstkammer +40 → +32 machen dem Lager Platz. In 6 von 2156 Fällen steht doch ein Gebäude zwischen Lager und Mauer.
- **Offen:** Neue Kämpfer in der Tiefe entstehen nur aus Bürgern, die schon unten sind, bis NW10 die Wachen bringt. `flow.json` wird am Ende von NW9 einmal neu aufgenommen. Ralfs Blick steht aus.
- **Nachtrag aus dem Review:** Das Reittier-Gatter hält jetzt Abstand zu jedem Zahlziel und lässt hinter jeder Mauer Platz fürs Lager; sonst hätte die Zahltaste dort das Reittier gekauft (`mounts/mod.rs` › `clear_of_sites`). Der letzte Handwerker einer Ebene bleibt bewusst dort, damit Schäden repariert werden (`docs/rules/stufen.md`).
