# B-1445 · Ein Startfehler ist auch ohne Konsolenfenster zu sehen

- **Domäne:** INF
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW5
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit NW5.7 startet das Spiel ohne Konsolenfenster. Scheitert der Start, bevor das Spielfenster offen ist, sieht man beim Doppelklick nichts; die Meldung steht nur in `saves/k3c-game.log`, und bei schreibgeschütztem Ordner nicht einmal dort.

## Ziel

Wer das Spiel per Doppelklick startet, erfährt immer, warum es nicht aufgeht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Endet der Start mit einem Fehler und ist keine Konsole da, zeigt Windows ein Meldungsfenster mit Ursache und Pfad der Logdatei.
- Mit Konsole, bei Umleitung, Aufnahme, Messung und `sim` erscheint nie ein Fenster.

## Nicht-Ziele

Absturzberichte verschicken.

## Regeln und Einschränkungen

`k3c-game` bleibt ohne `unsafe`, keine neue Abhängigkeit.

- **Bereich:** `rust/crates/k3c-winconsole/**`, `rust/crates/k3c-game/src/{main.rs,game/**}`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

`public/grafik/gemalt` fehlt: Ein Fenster nennt das fehlende Stück und die Logdatei.

## Ausnahme- und Fehlerfälle

Lässt sich die Logdatei nicht schreiben, steht das im Meldungsfenster.

## Akzeptanzkriterien

- **AC-01** Test: Die Entscheidung „Meldungsfenster ja oder nein“ stimmt für Doppelklick, Konsole, Umleitung, Aufnahme, Messung und `sim`.
- **AC-02** Beobachtung am echten Start mit fehlender Grafik: Das Meldungsfenster nennt Ursache und Logdatei.

## Offene Fragen

keine

## Notizen

Gefunden in NW5.7 (2026-12-26), dort umgesetzt: Entscheidung in `game/alert.rs`, Fenster über `k3c-winconsole`. AC-02 an einer Paketkopie ohne Grafik beobachtet. Das Meldungsfenster lässt sich nicht mit dem Controller schließen.
