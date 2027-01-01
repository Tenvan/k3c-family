# B-1585 · Siedler und Soldaten sammeln Münzen und legen sie im Dorf ab

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf beim Spielen (2026-12-31): „Siedler und Soldaten und alle, wenn die Geld unterwegs finden, sollen die das aufsammeln.“ Nach zwei Zwischenständen entschieden: „Ich will ein bisschen den Flair vom Original beibehalten. Da muss ich zu den Leuten gehen und das einsammeln. Jeder Dorfbewohner kann 20 Gold maximal sammeln, und sobald ich vor ihm stehe, schmeißt er es mir hin.“ Bisher blieb Gold aus gefällten Bäumen und besiegten Gegnern liegen, bis der König vorbeikam.

## Ziel

Gold bleibt nicht draußen liegen: Die Leute sammeln es ein, und der König holt es sich bei ihnen ab, wie im Original.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Bürger im Dienst, Handwerker und Kämpfer heben Münzen auf, an denen sie vorbeikommen; für eine Münze in der Nähe machen sie einen kleinen Umweg.
- Jeder behält bis zu 20 Münzen bei sich, nichts kommt von selbst an die Burg.
- Steht ein Monarch vor ihnen, werfen sie ihm die Münzen zu.
- Münzen für Landstreicher bleiben liegen, und der König ist zuerst dran.

## Nicht-Ziele

Landstreicher und Gäste der Taverne; Truhen und Skill-Punkte; die Leute bezahlen nichts von selbst; ein Goldhaufen im Dorf; ein Zeichen über dem Kopf.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-sim/src/unit`, `rust/crates/k3c-sim/src/cargo`, `rust/crates/k3c-sim/src/state`, `docs/rules/buerger.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme im Spiel (AC-05)
- **Größe:** S
- **Sperre:** –

## Beispiele

Ein Handwerker fällt einen Baum, zwei Münzen fallen heraus. Er hebt sie auf und bringt das Holz ins Lager. Der König bleibt vor ihm stehen, die zwei Münzen fliegen ihm zu.

## Ausnahme- und Fehlerfälle

- Beutel des Königs voll: Die Figur behält den Rest.
- König reitet vorbei: Sie wirft nichts.
- Gefahr, Flucht oder ein Gegner neben der Münze: Sie bleibt liegen.
- Umgehauen, Treppe, Schiff, Speichern: Der Beutel bleibt. Burgfall: Das Gold liegt am Boden.

## Akzeptanzkriterien

- **AC-01** Bürger im Dienst und Kämpfer heben herumliegende Münzen auf und behalten sie, höchstens 20 je Kopf.
- **AC-02** Steht ein Monarch vor jemandem, bekommt er dessen Münzen zugeworfen, so viele in seinen Beutel passen; das gilt für beide Spieler.
- **AC-03** Münzen neben einem Monarchen oder Gegner und Münzen für Landstreicher bleiben liegen; bei Gefahr und vor der Gründung sammelt niemand; Turmschützen, Gruppen und Gefolge bleiben auf ihrem Platz.
- **AC-04** Kein Gold geht verloren: umgehauen, Treppe, Schiff, Burgfall, Speichern und Laden.
- **AC-05** Ralf sieht im Spiel, dass die Leute sammeln und ihm das Gold zuwerfen.

## Offene Fragen

Keine. Umweg (8 Units), Abstand zum Zuwerfen (2 Units, nur im Stehen) und die Regel für Lager sind Claudes Vorgaben.

## Notizen

**AC-01 bis AC-04** umgesetzt, geprüft mit `coin_pickup_tests`, `cargo::load_tests`, `cargo::save_tests` (31.12.). **AC-05** offen bei 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: leute-muenzen). Befunde daraus werden neue Tickets.
