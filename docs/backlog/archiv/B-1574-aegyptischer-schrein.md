# B-1574 · Das Haus der Priesterin sieht in Ägypten ägyptisch aus

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI6
- **Projekt:** TIE
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

In Ägypten bietet die Priesterin ihre Dienste an. Ihr Haus zeigt im Spiel denselben Schrein mit rotem Torbogen wie Sengoku. Aufgefallen am 2026-12-30 beim Ordnen der Vorschau (B-1573).

## Ziel

Jedes Haus passt zu seiner Welt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Ein gemalter ägyptischer Schrein im Stil der anderen Bauten am Nil, für Tag, Nacht und Bauzustand.
- Das Spiel nimmt ihn in Ägypten, in Sengoku bleibt das bisherige Bild.

## Nicht-Ziele

Andere Preise oder Wirkungen der Priesterin.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/**`, `rust/crates/k3c-game/src/props/**`, `data/paper.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Am Nil steht ein kleiner Tempel mit Säulen und Opferschale statt des roten Torbogens.

## Ausnahme- und Fehlerfälle

Fehlt das Blatt, erscheint der bisherige Schrein.

## Akzeptanzkriterien

- **AC-01** Test: Ägypten nimmt das eigene Bild, Sengoku das bisherige.
- **AC-02** 🧑 Der Schrein passt zu den Bauten am Nil.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Der ägyptische Schrein ist gemalt (Tag, Nacht, Baustelle) und nur in Ägypten im Spiel, Sengoku behält seinen (AC-01 grün). Offen: Abnahme durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: schrein). Befunde daraus werden neue Tickets.
