# B-1422 · Die neun fehlenden Reittiere sind gemalt

- **Domäne:** PAP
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

Definiert sind zwölf Tiere (`data/paper.json › reittiere`). Gemalt sind Pferd, Rappe und Kamel; es fehlen Schimmel, Einhorn, Pegasus, Hirsch, Elefant, Wolf, weißer Wolf, Höllenhund und Albtraum. Im Spiel stehen nur Rappe (Sengoku) und Kamel (Ägypten), je Welt ein Tier an einem Gatter.

## Ziel

Jedes definierte Reittier sieht aus wie das Pferd des Königs: gleicher Stil, gleiches Licht, eigener Charakter.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Je Tier zuerst ein Entwurf mit König in der Vorschau, Ralf gibt Rückmeldung über den Code.
- Danach alle Bewegungen wie beim Pferd (Stand, Schritt, Trab, Galopp, Gesten) und das Tier allein im Gatter.
- Geladen wird nur, was jemand reitet oder gleich reiten kann.

## Nicht-Ziele

Fliegen, eigene Klänge.

## Regeln und Einschränkungen

Die Obergrenzen des Grafikspeichers bleiben. Nichts aus dem Vorbild kopieren.

- **Bereich:** `tools/paint/assets/mounts-*/**`, `rust/crates/k3c-game/src/{art,actors}/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Der Elefant ist deutlich größer als das Pferd, der König sitzt in einem Tragsitz.

## Ausnahme- und Fehlerfälle

Fehlt ein Blatt, reitet der König auf dem Pferd.

## Akzeptanzkriterien

- **AC-01** Beobachtung: Ralf gefallen die neun Entwürfe (erfüllt 2026-12-24, Dialog „Alle so übernehmen“).
- **AC-02** Test: Alle Bewegungen liegen mit der vereinbarten Bildzahl vor, stehende Füße rutschen nicht.
- **AC-03** Test: Der Grafikspeicher bleibt unter den Obergrenzen.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Neun Reittiere gemalt und im Spiel. Reittiere laden bei Bedarf, der Elefant als größtes in 0,33 bis 0,53 s (Release, ohne echte Grafikkarte gemessen). Review abgearbeitet. Offen: Abnahme durch 🧑, dabei auf Ruckler beim Umsteigen achten.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: reittiere, tier-tiefe, nil-tiere, bri-tiere). Befunde daraus werden neue Tickets.
