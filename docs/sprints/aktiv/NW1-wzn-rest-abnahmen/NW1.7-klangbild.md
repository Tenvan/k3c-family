# NW1.7 · Klangbild festlegen, konsolige Slots ersetzen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/7-klangbild
- **Abhängig von:** –
- **Tickets:** B-935
- **Kriterien:** AC-01

## Ziel

Ein schriftliches Klangbild (warm, akustisch, gedämpft, langsam) steht, und Slots mit Synth-Piepen oder 8-Bit sind ersetzt (B-935).

## Kontext

Live-Test 2026-11-15: Klang zu konsolig. Slots in `data/sounds.json` nutzen Kenney-Kandidaten (`digital-audio`, `interface-sounds`, z. B. `sfx:warn`); Truhen-Fontaene ebenfalls zu ändern. Lizenz je Ersatz prüfen (Agent `k3c-sound`).

## Erlaubte Dateien

- `data/sounds.json`
- `public/audio/**`
- `tools/soundatlas/**`
- `docs/rules/**`

## Nicht-Ziele

Musik (B-936).

## Schritte

1. Klangbild mit Ausschlüssen in `docs/rules/` schreiben.
2. Verstößige Slots listen, je Ersatz-Kandidat mit Lizenz.
3. Lautstärke und Ducking gedämpfter.
4. Test über `data/sounds.json`.

## Fertig, wenn

- [ ] AC-01: Klangbild steht.
- [ ] AC-02: Test: kein Slot aus ausgeschlossenen Kategorien.
- [ ] AC-03 Abhören am TV bleibt bei 🧑.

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

AC-01 und AC-02 bereits mit SR1 (#628) und SN1 (#939) umgesetzt, hier gegengeprüft: `docs/rules/klang.md` beschreibt das Klangbild samt Ausschüssen und Mischpegel, `audio/klang_tests.rs` prüft die erste Wahl jedes Effekt-Slots gegen die Ausschüsse (`cargo test -p k3c-game --lib klang`, 3 grün). Kein neuer Code. Offen: AC-03 (Abhören am TV, 🧑); die Musik-Slots stehen weiter als Ausnahme (`PENDING_MUSIC`) bis B-936. Ungeprüft: der Befund zur Truhen-Fontaene (Notiz im Ticket) – in `data/sounds.json` fand ich keinen Slot mit chest, treasure oder loot; beim Abhören prüfen.
