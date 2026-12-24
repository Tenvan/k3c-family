# B-1346 · Jede gemalte Ebene kommt aus einer eigenen Datendatei

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die gemalte Welt ist auf den Wald verdrahtet: `data/painted.json` und `rust/crates/k3c-game/src/world/painted/{vista,heaven,woods,ground,pieces}.rs` kennen nur seine Schichten, Lichtbahnen und Stücke, ein Zustand gilt für alle Ebenen.

## Ziel

Schichten, Licht, Lampen, Verschattung und Orte jeder Ebene stehen in `data/painted/<ebene>.json`; der Wald ist die erste Datei und sieht unverändert aus.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Eine Datei je Ebene (`forest`, `cave`, `mine`, `ironhold`, `crystal`), auch in der eingebetteten Liste.
- Lichtarten `himmel`, `loch`, `keine`, `fern` (mit `pulse`); die 16 Farbreihen bleiben als Plätze.
- Zustand „kaputt“ und gefällte Bäume je Ebene, Bäume je Spieler und Ebene.
- Ereignistönung fragt, ob die Ebene einen Himmel hat.

## Nicht-Ziele

Neue Shader; Landschaften der Tiefen.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `data/painted.json`, `data/painted/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/world/**`, `rust/crates/k3c-game/src/art/**`
- **Abhängig von:** GM4
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Die Höhle bekommt eine neue Säulenreihe: Nur `data/painted/cave.json` ändert sich.

## Ausnahme- und Fehlerfälle

Eine Datei nennt eine unbekannte Reihe: Der Fehler nennt Datei und Feld, diese Ebene bleibt Papier, die anderen bleiben gemalt.

## Akzeptanzkriterien

- **AC-01** Test: Die Farbtafeln des Walds sind vor und nach der Teilung gleich.
- **AC-02** Test: Unbekannte Reihe, unbekannte Lichtart oder leere Schichtliste nennt Datei und Feld.
- **AC-03** Test: Die Prüfsumme der Zeichenbefehle des Walds für vier Stunden an zwei Orten ist vor und nach dem Umbau gleich.
- **AC-04** Test: Eine kaputte Höhlendatei lässt den Wald gemalt.
- **AC-05** Test: Die Lichtquelle wechselt nur bei einer Stärke unter 0,02.
- **AC-06** Test: Ebenen ohne Himmel tönt ein Ereignis nicht wie den Himmel, in der Höhle nur das Lichtloch.

## Offene Fragen

keine

## Notizen

–
