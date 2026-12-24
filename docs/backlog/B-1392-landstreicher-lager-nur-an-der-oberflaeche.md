# B-1392 · Leute gibt es nur oben, in die Tiefe gehen sie von selbst

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Leute werden nur oben in Lager und in Taverne angeheuert. Lager innerhalb von den Mauern werden zerstört, oder sobald man die Bäume drumherum abgebaut hat, dann gibt es sie nicht mehr, da muss man eine Taverne bauen. Nach unten kommen die Leute einfach von oben, verteilen sich in den Minen, wo abgebaut werden soll.“ Heute hat jede Ebene mindestens ein `recruitCamp`; ein Lager verschwindet nur, wenn seine Wächter-Bäume gefällt sind (`unit/camp_guard.rs`).

## Ziel

Neue Leute kommen von oben, wie im Vorbild, und die Minen füllen sich von selbst.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Höhle, Mine, Eisenstollen und Kristallhöhle haben kein Landstreicher-Lager, weder als Bild noch als Nachwuchs.
- Ein Lager an der Oberfläche ist weg, sobald es innerhalb einer fertigen Mauer liegt oder seine Bäume gefällt sind; an der Stelle ist die Taverne baubar.
- Freie Bürger der Oberfläche gehen über die gebaute Treppe nach unten, wo markierte Arbeit wartet, und verteilen sich auf die Ebenen mit Bedarf. Oben bleibt genug für die eigene Arbeit.
- Gibt es unten nichts mehr zu tun, arbeiten sie dort, wo Bedarf ist, auch wieder oben.

## Nicht-Ziele

Andere Zahlen für den Nachwuchs an der Oberfläche.

## Regeln und Einschränkungen

Regeländerung, von Ralf angesagt. Gilt nur mit `native_rules`; Level und eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/src/props/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** B-1385
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf markiert in der Höhle zwei Adern: Zwei freie Bürger laufen oben zur Treppe, kommen unten heraus und bauen ab.

## Ausnahme- und Fehlerfälle

Keine Treppe oder Treppe zerstört: Niemand geht nach unten, wer unten ist, bleibt. Bei Gefahr an der Treppe wartet der Bürger. Fällt eine tiefe Ebene, kommen nach dem Wiederaufbau wieder Leute von oben.

## Akzeptanzkriterien

- **AC-01** Test: In keiner tieferen Ebene gibt es ein Landstreicher-Lager oder Nachwuchs daraus.
- **AC-02** Test: Mit Treppe und markierter Arbeit in zwei Ebenen verteilen sich freie Bürger auf beide und beginnen dort zu arbeiten.
- **AC-03** Test: Ein Lager innerhalb einer fertigen Mauer verschwindet, danach ist dort die Taverne baubar.
- **AC-04** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
