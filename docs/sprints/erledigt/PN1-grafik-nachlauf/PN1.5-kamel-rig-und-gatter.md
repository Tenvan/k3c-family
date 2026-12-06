# PN1.5 · Kamel ist reitbar sichtbar und steht am Gatter

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** pn1/5-kamel-rig-und-gatter
- **Abhängig von:** –
- **Tickets:** B-1325
- **Kriterien:** AC-05

## Ziel

Wer das Kamel kauft, reitet sichtbar ein Kamel; am Gatter steht das Reittier der Welt.

## Kontext

B-1325: `public/rig/reittiere/kamel/` fehlt, Spec `public/grafik/reittiere/kamel.paper.json` ist da; Rig-Export `tools/rigexport/` (`task gen:rig`, bekannter Drift B-1152). Gatter zeichnet nur ein Rechteck (`rust/crates/k3c-game/src/props/plan_sites_gate.rs`). Reittier-Zuordnung `data/mounts.json`, `data/paper.json` › reittiere.

## Erlaubte Dateien

- `public/rig/reittiere/kamel/**`
- `tools/rigexport/**`
- `rust/crates/k3c-game/src/actors/**`
- `rust/crates/k3c-game/src/props/**`

## Nicht-Ziele

Drift anderer Rigs (B-1152), neue Reittiere.

## Schritte

1. Test: Monarch mit `camel` bekommt einen zeichenbaren Akteur.
2. Rig des Kamels exportieren (nur Kamel).
3. Gatter zeichnet das Reittier der Welt (Test zuerst).
4. `task check:diff`.

## Fertig, wenn

- [ ] AC-05: B-1325 AC-01 und AC-02 sind durch Tests belegt.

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

AC-05 geprüft: B-1325 AC-01 Test kamel_hat_ein_rig_und_einen_akteur (war rot: Rig fehlte; public/rig/reittiere/kamel und soll/ nur für das Kamel exportiert, Drift anderer Rigs B-1152 zurückgesetzt). AC-02 Test das_gatter_zeichnet_das_reittier_der_welt: Gatter zeichnet Sheet 'schritt' des Welt-Reittiers, Sheets der Welt-Reittiere (kamel, rappe) stehen in level_assets. Offen: Sichtprüfung am PC (B-1325 AC-03, 🧑); Texturbudget +2 Sheets je Level prüfen.
