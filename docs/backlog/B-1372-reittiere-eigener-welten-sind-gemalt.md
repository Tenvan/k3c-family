# B-1372 · Die Reittiere der eigenen Welten sind gemalt

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung (alte Grafik komplett ersetzen)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Kamel (Ägypten) und Rappe (Sengoku) sind noch Papierschnitt (`data/paper.json`) und fallen neben dem gemalten Pferd stark auf. Im Wald, der Höhle und den tieferen Ebenen der Standardwelt kommen sie nicht vor.

## Ziel

Kein Papierbild mehr neben gemalten Figuren.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Kamel und Rappe mit allen Gangarten des Pferdes malen (`tools/paint`).
- Grafikspeicher des gemeinsamen Pakets bleibt bei höchstens 600 MiB.

## Nicht-Ziele

Neue Reittiere, andere Werte.

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look), zwei Spieler gleichzeitig.

- **Bereich:** `tools/paint/assets/**`, `rust/crates/k3c-game/src/actors/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein König reitet in Ägypten auf einem gemalten Kamel.

## Ausnahme- und Fehlerfälle

Fehlt ein Blatt, zeigt das Spiel wie bisher das Papierbild.

## Akzeptanzkriterien

- **AC-01** Test: Alle Bewegungen beider Reittiere liegen mit der vereinbarten Bildzahl vor.
- **AC-02** Je ein Film steht mit Code in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
