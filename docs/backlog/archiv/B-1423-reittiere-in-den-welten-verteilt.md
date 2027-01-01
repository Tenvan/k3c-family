# B-1423 · Alle Reittiere sind in den Welten zu finden

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI5
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „In der Vorschau fehlt noch eine Kategorie ‚Mounts‘ oder ‚Reittiere‘, am besten unter König und Volk. Da waren ja auch schon einige definiert, die noch neu gemalt werden und in der Welt verteilt werden müssen.“

Definiert sind zwölf Tiere (`data/paper.json › reittiere`). Gemalt sind Pferd, Rappe und Kamel; es fehlen Schimmel, Einhorn, Pegasus, Hirsch, Elefant, Wolf, weißer Wolf, Höllenhund und Albtraum. Im Spiel stehen nur Rappe (Sengoku) und Kamel (Ägypten), je Welt ein Tier an einem Gatter. Königswald und Britannien haben kein eigenes Tier.

## Ziel

Neue Reittiere zu finden ist ein Grund, Inseln und Ebenen zu erkunden.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

Entscheidung 🧑 2026-12-24 (Dialog): Welten und Tiefen, eigene Fähigkeit je Tier, Gold und tiefer teurer.

- Oberfläche, je Welt zwei Tiere, je Insel ein Gatter im Wechsel (Insel 1 das erste, Insel 2 das zweite und so weiter): Königswald Hirsch und Schimmel, Britannien Einhorn und Pegasus, Ägypten Kamel und Elefant, Sengoku Rappe und Weißer Wolf.
- Tiefen in allen Welten, je Insel ein Gatter: Reitwolf in der Höhle, Höllenhund im Eisenstollen, Albtraum in der Kristallhöhle.
- Preis: 40 Gold an der Oberfläche, 80 Gold in den Tiefen (vorläufig), auch für Rappe und Kamel.
- Jedes Tier hat genau eine Fähigkeit. Von Ralf bestätigt: Elefant rennt Gegner um, Einhorn heilt Leute in der Nähe, Höllenhund zieht eine Glutspur, Albtraum ermüdet nachts nicht, Schimmel hat doppelte Ausdauer. Default Claude, im Nachgang gemeldet: Hirsch erholt sich im Wald doppelt so schnell, Pegasus hat den schnellsten Galopp, Reitwolf zeigt Gegner der ganzen Ebene im Radar, Weißer Wolf bremst Gegner mit kaltem Atem. Rappe und Kamel behalten ihren schnelleren Galopp.
- Eine Welt kann mehrere Gatter mit verschiedenen Tieren haben. Jeder Monarch kauft und wechselt für sich.
- Kein Gatter steht im Weckbereich des Endbosses (17,5 Units um den Bau) oder dahinter. Heute trifft das 36 von 900 geprüften Welten.

## Nicht-Ziele

Reittiere für Truppen, Balancing-Läufe.

## Regeln und Einschränkungen

Regeln in `docs/rules/monarch.md` § 7; neue Regeln nur mit `native_rules`; Zufall nur über `k3c-rng`.

- **Bereich:** `rust/crates/k3c-sim/src/mounts/**`, `data/mounts.json`, `docs/rules/monarch.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Wer im Eisenstollen das Gatter des Höllenhundes findet und 80 Gold zahlt, reitet danach den Höllenhund. Mitspieler 2 reitet weiter sein Pferd.

## Ausnahme- und Fehlerfälle

Kein Platz für ein Gatter: Es steht am Rand der Ebene, nie doppelt.

## Akzeptanzkriterien

- **AC-01** Beobachtung: Ralf hat Verteilung, Stärken und Preise ausgewählt (erfüllt 2026-12-24).
- **AC-02** Test: Jedes Tier steht an seinem Ort und ist zu zweit getrennt kaufbar.
- **AC-03** Test: Gekaufte Tiere überstehen Ebenen- und Inselwechsel, Speichern und Laden.
- **AC-04** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.
- **AC-05** Test: Jede Fähigkeit wirkt nur beim Reiter dieses Tieres und nur mit nativen Regeln.
- **AC-06** Test: Kein Gatter steht im Weckbereich eines Endbosses oder dahinter.

## Offene Fragen

keine

## Notizen

2027-01-01: Entscheidung 🧑 2026-12-31: Der Reitwolf läuft nachts schneller (1,25-mal), statt Gegner zu wittern; die Witterung hatte im Spiel keine sichtbare Wirkung.

Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: gatter, tier-tiefe). Befunde daraus werden neue Tickets.
