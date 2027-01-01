# B-1394 · Mehr Wahrzeichen auf der Spielebene, in allen Ebenen und Welten

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI3
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

In der Höhle steht ein bewachsener Felsbogen fest in der Landschaft. Ralf am 2026-12-24: „Das finde ich gut. Das sollte man öfter machen mit verschiedenen Varianten. Vielleicht große Felsen, irgendwas anderes noch. In allen Welten, in allen Ebenen.“

## Ziel

Unterwegs gibt es immer wieder etwas zu entdecken.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede Ebene hat mehrere verschiedene große Stücke auf der Spielebene, in mehreren Fassungen.
- Dasselbe Stück steht nie zweimal kurz hintereinander.
- Sie verdecken nichts, was der Spieler braucht (Abstand wie bisher, `world/painted/places.rs`).

## Nicht-Ziele

Stücke mit Funktion.

## Regeln und Einschränkungen

Entscheidung 015, Speichergrenzen der Pakete je Ebene.

- **Bereich:** `tools/paint/assets/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Wald: umgestürzter Riesenbaum, Findlinge, alte Steinsäule. Höhle: Felsbogen, Riesenpilze, Skelett eines Ungetüms.

## Ausnahme- und Fehlerfälle

Kein freier Platz: Das Stück entfällt.

## Akzeptanzkriterien

- **AC-01** Test: Jede Ebene hat mindestens vier verschiedene Stücke, benachbarte sind verschieden.
- **AC-02** Test: Kein Stück steht an einem Bauplatz, Portal oder einer Ader.
- **AC-03** Beobachtung: Ralf findet die Strecke abwechslungsreich.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Jede Ebene und jede Welt hat vier Wahrzeichen in mindestens zwei Fassungen, Nachbarn sind verschieden, keines steht auf Bauplatz, Portal oder Ader (AC-01, AC-02, Tests). Offen: Review, danach AC-03 durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: wahrzeichen, tiefen-gegenden). Befunde daraus werden neue Tickets.
