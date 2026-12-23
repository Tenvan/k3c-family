# B-1341 · Knappe Anzeige, die Spaß macht: Münzbeutel, Tageszeile, Balken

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

Die Anzeige besteht aus Kästen mit vielen Werten. Ralf hat „Aufs Nötigste kürzen“ gewählt und wünscht sich am 2026-12-23 dazu: „Das muss auch begeistern und Spaß machen, drauf zu sehen.“

## Ziel

Im Bild steht dauerhaft nur der Münzbeutel. Alles andere kommt, wenn man es braucht, sieht wertvoll aus und bewegt sich lebendig.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Münzen fliegen in den Beutel und beim Bezahlen heraus, der Füllstand ist am Beutel zu sehen.
- Tageswechsel als große Zeile mit Zierlinien: Gold am Tag, Glut in der Dämmerung, Silber in der Nacht.
- Vorrat, Abklingzeiten, Boss, Reise und Hinweise blenden weich ein und aus.
- Was wegfällt, zeigt die Pause auf der Seite „Lage der Insel“.

## Nicht-Ziele

Neue Werte oder Regeln.

## Regeln und Einschränkungen

Entscheidung 015. Gilt nur in gemalten Welten; ohne sie bleibt die volle Anzeige. Kein Zuwachs an Speicher je Bild.

- **Bereich:** `rust/crates/k3c-game/src/{hud,menu}/**`, `tools/paint/assets/hud/**`
- **Abhängig von:** B-1340
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Truhe geöffnet: Acht Münzen springen in den Beutel, er federt, die Zahl zählt hoch.

## Ausnahme- und Fehlerfälle

Sehr viele Münzen auf einmal: höchstens zwölf fliegen, jede steht für mehrere. Zwei Spieler: jede Hälfte hat ihre eigene Anzeige.

## Akzeptanzkriterien

- **AC-01** Test: Dauerhaft sichtbar ist nur der Beutel; Vorrat, Abklingzeit und Hinweise erscheinen und verschwinden nach den festgelegten Zeiten.
- **AC-02** Test: Elemente überlappen bei einem und zwei Spielern in keiner Fenstergröße.
- **AC-03** Test: Die Seite „Lage der Insel“ enthält jeden entfallenen Wert.
- **AC-04** Test: Speicher je Bild bleibt unter der Obergrenze.
- **AC-05** Beobachtung: Bilder für Tag, Nacht und zwei Spieler und ein kurzer Film mit Münzen stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
