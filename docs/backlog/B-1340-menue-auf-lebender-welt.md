# B-1340 · Menü auf lebender Welt mit eigener Federschrift

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM4
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Menüseiten sind Karten auf Papier und passen nicht zur gemalten Welt. Ralf hat das Hauptmenü der Vorschau (S3) als Vorbild gewählt.

## Ziel

Alle Menüseiten stehen als Schrift über der lebenden Landschaft bzw. über dem angehaltenen Spiel, in einer eigenen Schrift.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Zeichen des Spiels mit drei Kronen, Auswahl in Gold mit Krone und Strich, dunkler Verlauf statt Kästen.
- Hauptmenü nur mit Weiter, Neues Spiel, Laden, Optionen, Beenden; Testing und Lizenzen liegen in den Optionen (nicht in der Pause).
- Pause über dem stehenden Spiel; Tasten und Lizenzen als Tafel über abgedunkelter Welt.
- Eigene Schriften „K3C Feder“ und „K3C Feder Titel“, aus Code erzeugt (`task gen:lettering`).
- Bildrate über der gemalten Welt nur mit F2.

## Nicht-Ziele

Neue Menüfunktionen, andere Sprachen.

## Regeln und Einschränkungen

Entscheidung 015. Das Bild des alten Hauptmenüs aus Go (`main.go.png`) bleibt unverändert liegen, wird aber nicht mehr verglichen: Die Einträge haben sich absichtlich geändert. Auf Papier (Profil `go`, ohne gemalte Grafik) gilt das alte Aussehen weiter.

- **Bereich:** `rust/crates/k3c-game/src/{menu,art,local,view}/**`, `public/schrift/**`, `tools/lettering/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Optionen: links die Zeilen, rechts reitet der König vor seiner Burg.

## Ausnahme- und Fehlerfälle

Schrift fehlt: klare Meldung beim Start. Mehr Zeilen als Platz: Liste rollt, ein kleiner Pfeil zeigt es an.

## Akzeptanzkriterien

- **AC-01** Test: Keine Seite deckt die Welt ganz zu, die längste Seite endet über dem Hinweis in allen Fenstergrößen.
- **AC-02** Test: Hauptmenü mit fünf Einträgen, Testing und Lizenzen in den Optionen, beides nicht in der Pause.
- **AC-03** Test: Die Schriften sind byte-genau aus dem Code erzeugt.
- **AC-04** Test: Halb durchsichtige Schrift behält ihre Farbe.
- **AC-05** Beobachtung: Alle Seiten stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
