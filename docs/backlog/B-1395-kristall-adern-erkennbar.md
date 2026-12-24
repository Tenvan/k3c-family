# B-1395 · Man sieht auf den ersten Blick, wo man abbauen kann

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 in der Kristallhöhle: „Ich kann noch nicht erkennen, wo ich Kristall abbaue, wie die Kristallminen aussehen.“ Und: „Die Kristallader soll natürlich auch beeindruckend dastehen, dass man sieht, dass es eine Ader ist.“ Je Ebene gibt es zwei Adern; das Bild ist rund drei Units breit und so blau wie die Zierkristalle ringsum.

## Ziel

Eine Ader ist ein Blickfang, den man sofort als Abbauort erkennt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede Ader ist ein eigener, großer Abbauort mit klarer Form, der Farbe ihres Materials und Spuren von Arbeit (Gerüst, Hacke, Lore).
- Die Kristall-Ader ist das Prunkstück: eine aufgebrochene Felswand, aus der große leuchtende Kristalle wachsen, mit Schein auf Boden und Leuten und einem Funkeln, das sich bewegt. Ihre Farbe haben die Zierkristalle dort nicht.
- Im Radar hat sie ein eigenes Zeichen.
- Unmarkiert und markiert sind unterscheidbar.

## Nicht-Ziele

Andere Zahl oder Lage der Adern.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/{props,hud}/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Beim Reiten durch die Kristallhöhle fällt die Ader schon vom Bildrand aus auf.

## Ausnahme- und Fehlerfälle

Bei Nacht und im Dunkeln der Mine leuchtet sie schwach.

## Akzeptanzkriterien

- **AC-01** Test: Jede Aderart jeder Ebene hat ein gemaltes Blatt für unmarkiert und markiert.
- **AC-02** Test: Die Ader ist größer als jeder Zierkristall auf der Spielebene in ihrer Nähe.
- **AC-03** Beobachtung: Ralf findet die Adern ohne Suchen.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
