# B-1431 · Das Ninja-Dojo macht aus Kriegern Ninjas im Hinterhalt

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI6
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 im Dialog: „Ninja Dojo, baut Katanas und macht aus Kriegern Ninjas, die sich hinter den der Mauer nahen Bäumen und Büschen verstecken und Gegner aus dem Hinterhalt angreifen.“

## Ziel

Sengoku bekommt eine eigene Truppe, die vor der Mauer lauert.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Das Dojo schmiedet Katanas gegen Gold und Holz, wie der Waffenschmied Schwerter.
- Ein freier Krieger holt sich das Katana und wird Ninja.
- Nachts versteckt sich jeder Ninja hinter einem Baum oder Busch kurz vor der äußersten Mauer seiner Seite. Gegner bemerken ihn dort nicht.
- Läuft ein Gegner vorbei, schlägt er von hinten zu; der erste Schlag aus dem Versteck trifft härter.
- Danach kehrt er ins nächste freie Versteck zurück, verletzt hinter die Mauer.
- Der Spieler erkennt seine Ninjas im Versteck.

## Nicht-Ziele

Sprünge und Klettern (nur waagerechte Bewegung), Ninjas in anderen Welten.

## Regeln und Einschränkungen

Nur mit nativen Regeln, Werte vorläufig. Nie zwei Ninjas im selben Versteck (B-1396). Eigenes Aussehen, keine Anlehnung an andere Spiele.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,building,combat}/**`, `data/{hub,troops,buildings}.json`, `data/worlds/sengoku.json`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Drei Goblins laufen zur Mauer. Aus dem Busch dahinter huscht ein Ninja und fällt den letzten, bevor die anderen sich umdrehen.

## Ausnahme- und Fehlerfälle

Kein Baum und kein Busch in der Nähe: Der Ninja steht wie ein Krieger hinter der Mauer. Der Baum wird gefällt: Er sucht sich ein neues Versteck. Flächenschläge treffen ihn auch im Versteck.

## Akzeptanzkriterien

- **AC-01** Test: Das Dojo gibt es nur in Sengoku, ein Krieger mit Katana wird Ninja.
- **AC-02** Test: Im Versteck bemerken ihn Gegner nicht, der erste Schlag trifft härter, danach geht er zurück.
- **AC-03** Test: Ohne Versteck steht er hinter der Mauer, nie zwei an derselben Stelle.
- **AC-04** 🧑 Ralf gefallen Dojo, Ninja und Hinterhalt.

## Offene Fragen

keine

## Notizen

Skizzen vom 2026-12-25 (Fassung 2): B650 Dojo, B651 Ninja, B652 Hinterhalt. Malquellen `.work/dojo/quelle/{dojo,ninja,umgebung,malen}.ts` (nicht eingecheckt).

- Dojo samt Bambus und Schmiede rund 11,7 × 4,8 Units, eine Stufe; Baustelle und Schadensbild fehlen.
- Ninja: sechs Standbilder, Bewegungen für Lauf, Schlag, Treffer und Tod fehlen. Das Glimmen der Augen geht mit der Tageszeit.
- Für das Versteck hinter dem Baum zeichnet das Spiel den Stamm als eigenes Teil nach der Figur.
- Der Goblin braucht eine Trefferbewegung, seine Keule reicht sonst bis an den Ninja.
