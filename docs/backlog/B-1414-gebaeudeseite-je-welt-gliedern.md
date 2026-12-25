# B-1414 · Die Gebäudeseite der Vorschau ist je Welt gegliedert

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Wir haben sicherlich später Gebäude mit der gleichen Funktion, die aber anders aussehen. Aber vielleicht haben wir auch exklusive Gebäude pro Welt.“ Im Dialog wählte er „Vorschau-Seite je Welt“. Heute stehen alle Gebäude in einer Liste.

## Ziel

Auf einen Blick ist klar, was alle Welten teilen und was es nur in einer gibt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Die Reiter stehen wie bei den Gegnern in Zeilen: Überblick, in allen Welten, in der Tiefe, nur in der gewählten Welt.
- Der Bauplan trennt bei einer eigenen Welt drei Gruppen: nur hier, gleiche Funktion mit eigenem Aussehen, in allen Welten gleich.
- In der Standard-Welt nennt jedes Gebäude die Welten, in denen es anders aussieht; exklusive Gebäude stehen mit ihrer Welt darunter.

## Nicht-Ziele

Neue Gebäude, Bearbeiten der Werte.

## Regeln und Einschränkungen

Entscheidung 015. Die Vorschau bleibt ohne Framework und ohne Build.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** B-1410
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Sengoku: Der Turm steht unter „eigenes Aussehen“ als Pagode, die Mauer unter „in allen Welten gleich“.

## Ausnahme- und Fehlerfälle

Hat eine Welt keine eigenen Gebäude, sagt die Seite das in einem Satz.

## Akzeptanzkriterien

- **AC-01** Test: Ein getauschtes Bild und ein nur dort vorhandenes Gebäude landen je in ihrer Gruppe, der Rest ist gemeinsam.
- **AC-02** Test: In der Standard-Welt nennt ein Gebäude die Welten mit eigenem Aussehen.
- **AC-03** 🧑 Ralf findet sich auf der Seite zurecht.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
