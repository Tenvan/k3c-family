# B-1418 · Jede eigene Welt hat besondere Bauten mit eigener Wirkung

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI6
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Vielleicht haben wir auch exklusive Gebäude pro Welt.“ Zu jeder Welt gibt es drei Skizzen (B529 bis B531, B557, B559, B560, B565 bis B567).

## Ziel

Jede Welt spielt sich durch eigene Bauten anders.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

Entscheidung 🧑 2026-12-24 (Dialog). Ägypten und Britannien bekommen alle drei Bauten, Sengoku Trommelturm und Teehaus, dazu das Ninja-Dojo (B-1431). Das große Torii kommt nicht.

- Ägypten: Sphinx jagt einmal je Nacht die vorderste Welle zurück. Nilpegel sagt die Flut voraus und bringt am Tag danach doppelte Ernte der Baumschule. Sonnentempel speichert Tageslicht und verbrennt nachts den ersten starken Gegner.
- Sengoku: Trommelturm ruft alle Truppen an die bedrohte Seite und macht sie eine Weile schneller. Teehaus heilt Rastende schneller und lockt wandernde Meister als Helden an.
- Britannien: Schwert im Stein, ein Versuch je Monarch und Blutmond, gelingt er, führt er bis zum Morgen das Königsschwert. Tafelrunde: Jeder Held mit eigenem Platz stärkt alle anderen, solange er lebt. Zauberturm zeigt am Abend die Richtung der stärksten Welle.

## Nicht-Ziele

Besondere Bauten im Königswald.

## Regeln und Einschränkungen

Neue Regeln nur nach Auswahl und Freigabe durch 🧑, nur mit `native_rules`.

- **Bereich:** `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-game/src/props/**`, `data/**`, `docs/rules/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

In Britannien zieht ein König beim Blutmond das Schwert und führt es bis zum Morgen.

## Ausnahme- und Fehlerfälle

Zu zweit wirkt jeder Bau für beide Spieler.

## Akzeptanzkriterien

- **AC-01** 🧑 Auswahl der Bauten getroffen (erfüllt 2026-12-24) und als Regel in `docs/rules/` festgehalten.
- **AC-02** Test: Jeder gewählte Bau wirkt mit zwei Spielern wie beschrieben und steht nur in seiner Welt.
- **AC-03** 🧑 Ralf gefallen Bilder und Wirkung im Spiel.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Alle acht Bauten haben Regeln, Bild, Zustände, Wirkungen und Tafeln im Spiel, beide Reviews abgearbeitet. Der misslungene Schwertzug ist deutlich zu sehen, das Schwert fehlt oben auch, wenn ein König es unter Tage führt. Auf zwei Mauern je Seite fehlen von 50 Inseln: Nilpegel 3, Sonnentempel 5, Teehaus 4, Tafelrunde 7, alle anderen nie. Frage an 🧑: Der Sonnentempel trifft nur bis 8 Units vor dem Tor, Goblin-Schützen (der übliche Elite-Gegner im Wald) bleiben aber bei gut 10 Units stehen, er trifft darum meist nur Bosse. Vorschlag: Reichweite 12. Offen: Abnahme durch 🧑.

2027-01-01: Entscheidungen 🧑 2026-12-31: Der Sonnentempel reicht 12 statt 8 Units vor das Tor, das Schwert im Stein geht im Blutmond einem näheren Bauplatz vor.

Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: nilpegel, sphinx, sonnentempel, trommel, teehaus, schwert, zauberturm, tafelrunde, schwert-zwei). Befunde daraus werden neue Tickets.
