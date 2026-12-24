# B-1352 · Jede Tiefe hat ein eigenes Musikstück in derselben Klangwelt

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Alle Tiefen teilen den Zustand `Depth` (`rust/crates/k3c-game/src/audio/music.rs`); `music:tiefe` steht als offene Ausnahme in `klang_tests.rs`.

## Ziel

Höhle, Mine, Eisenstollen und Kristallhöhle haben je ein eigenes Stück, das hörbar zur gemalten Oberwelt gehört (E7).

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Vier Stücke aus dem Klangerzeuger mit den Instrumenten der Oberwelt.
- Zwei Spieler in verschiedenen Ebenen hören weiter eine Musik (bestehende Regel in `audio/mix.rs`).
- Alle vier Stücke kommen jetzt, weil Atlas und `data/sounds.json` Sammeldateien sind.

## Nicht-Ziele

Neue Mischregeln; Bossmusik (GM4).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`
- **Abhängig von:** TI1
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Beim Wechsel von der Mine in den Eisenstollen blendet das Stück der Mine in das des Stollens.

## Ausnahme- und Fehlerfälle

Stück fehlt: das bisherige Verhalten, kein Absturz.

## Akzeptanzkriterien

- **AC-01** Test: Jede der vier Tiefen spielt ihr eigenes Stück.
- **AC-02** Test: `music:tiefe` steht nicht mehr in `PENDING_MUSIC`.
- **AC-03** Beobachtung: Die vier Stücke stehen zum Anhören in der Vorschau.

## Offene Fragen

keine

## Notizen

–
