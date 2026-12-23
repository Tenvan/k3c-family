# B-1342 · Gemalte Effekte, Fackellicht und ruhige Glanzstriche im Wasser

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM5
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Treffer, Zauber und Marken sind einfache Kreise und Linien. Nachts sind Figuren vor der Mauer kaum zu lesen, das Wasser flimmert in feinen Punkten.

## Ziel

Effekte sind gemalt und leuchten in die Szene, Fackeln machen Figuren lesbar, Glanz im Wasser besteht aus ruhigen Pinselstrichen wie im Vorbild S2.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Gemalte Blätter für Treffer, Funken, Rauch, Heilung, Schild und die vorhandenen Zauber; ihr Licht fällt auf Umgebung und Wasser.
- Fackeln reichen weiter, Figuren behalten nachts mehr Farbe.
- Glanz unter Sonne, Mond und Feuer als einzelne Striche.

## Nicht-Ziele

Neue Zauber, andere Wirkung oder Werte.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung.

- **Bereich:** `rust/crates/k3c-game/src/{fx,world}/**`, `rust/crates/k3c-platform/src/backend/scene/**`, `data/painted.json`, `tools/paint/assets/effects/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Nachtkampf: Unter jeder Fackel liegt eine schmale orange Bahn im Wasser.

## Ausnahme- und Fehlerfälle

Ein Blatt fehlt: der bisherige Effekt.

## Akzeptanzkriterien

- **AC-01** Test: Jede Effektart hat ein gemaltes Blatt oder fällt auf den alten Effekt zurück.
- **AC-02** Test auf der Grafikkarte: Wasser und Lampen wirken.
- **AC-03** Test: Blitze bleiben abschaltbar.
- **AC-04** Beobachtung: Nachtkampf und Zauber stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
