# B-1348 · Die Höhle hat gemalte Schichten im Stil der Oberwelt

- **Domäne:** PAP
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

Für die Höhle gibt es nur Papierschnitt; die Stilproben unter `.work/stilproben/tiefen/` sind erst angefangen.

## Ziel

Eine Kalksteinhalle mit Lichtloch, Tropfsteinsäulen, Wasserfall im Dunst, Leuchtpilzen und eigenem Ufer, neben S1 und S2 gleichwertig.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Fern: Kalkwand fern und nah, Wasserfall (4 Bilder), Lochkante, Decke. Säulen in drei Tiefen, Zapfen, Wurzelvorhang.
- Boden, Ufer und Rahmen vorn; Deko liegt hinter der Gehlinie.
- Vor dem Malen: König, Bürger und ein Gegner mit den Farbtafeln aller vier Ebenen auf leerer Bühne.
- Quellen unter `tools/paint/assets/cave/`, Bilder nur aus eigenem Code.

## Nicht-Ziele

Gegner und Bosse (TI3), Rohstoffe und Orte (TI2).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/**`, `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Als Daumennagel ist die Höhle (Blaugrau, Moos, warme Lichtbahn) sofort vom Wald zu unterscheiden.

## Ausnahme- und Fehlerfälle

Eine Farbtafel lässt Figuren im Dunkeln versinken: Sie wird vor dem Malen der Landschaft geändert.

## Akzeptanzkriterien

- **AC-01** Test: Die Landschaft der Höhle braucht höchstens 80 MiB.
- **AC-02** Test: Mindestens drei Schichten liegen hinter dem Weg.
- **AC-03** Beobachtung: Ein Bild je Schicht steht in der Vorschau.
- **AC-04** Beobachtung: König, Bürger und Gegner heben sich vor den Farbtafeln aller vier Ebenen ab; das Bild steht in der Vorschau.

## Offene Fragen

keine

## Notizen

–
