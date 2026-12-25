# B-1401 · Reste der Dungeon-Master-Seite sind entfernt

- **Domäne:** SRV
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW15
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Dungeon Master kann raus.“ Die Seite `/dm` lief auf dem Spielserver und ist mit ihm entfallen. Übrig sind `Room::dev_page` und `SlotMap::Page` in `rust/crates/k3c-room/src/room/dev.rs` mit Tests, das Kapitel in `docs/protocol.md` und der Eintrag im Glossar.

## Ziel

Nichts verweist mehr auf eine Seite, die es nicht gibt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- `dev_page`, `SlotMap::Page` und ihre Tests entfallen; prüft ein Test darüber eine Dev-Aktion, läuft er danach über das Gerät.
- Kapitel in `docs/protocol.md` und Eintrag im Glossar entfallen.

## Nicht-Ziele

Dev-Aktionen, die das Cheat-Menü nutzt.

## Regeln und Einschränkungen

`testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `rust/crates/k3c-room/src/room/**`, `docs/protocol.md`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Gold +100 im Cheat-Menü wirkt wie vorher.

## Ausnahme- und Fehlerfälle

Nutzt noch Code außerhalb der Tests `dev_page`, wird er auf den Weg über das Gerät umgestellt.

## Akzeptanzkriterien

- **AC-01** Suche nach `/dm`, `dev_page` und „Dungeon-Master“ außerhalb von Archiv und erledigten Sprints ohne Treffer.
- **AC-02** Die Tests von `k3c-room` sind grün, jede Dev-Aktion bleibt geprüft.

## Offene Fragen

keine

## Notizen

–
