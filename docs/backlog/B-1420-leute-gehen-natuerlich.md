# B-1420 · Bürger und Truppen gehen und laufen natürlich

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Befund nach dem Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 nach dem Anspielen: „Was mir aufgefallen ist, der komische Laufstil der Bevölkerung. Das ist eher Moonwalk wie normales Gehen.“ Ursache: Schlendernde Leute bewegen sich mit halbem Tempo (`unit/mod.rs › wander`), zeigen aber die Bilder eines Sprints. Die Bewegung folgt dem zurückgelegten Weg, darum wirkt der Sprint wie Zeitlupe: tiefe Hüfte, hohes Knie, ein Bein schwebt lange. Beim Anhalten springt die Figur aus dem Sprint in den Stand. Eine eigene Gangart hat nur der Landstreicher.

## Ziel

Man sieht jedem an, ob er wartet, bummelt, etwas vorhat oder flieht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

Vorgabe 🧑 2026-12-24, vier Bewegungen für die Bevölkerung:

- **Stehen:** wartet (vorhanden, Übergänge neu).
- **Gehen:** bummelt ohne Aufgabe. Neu.
- **Schnell gehen:** hat ein Ziel oder eine Aufgabe, auch mit Last. Neu.
- **Laufen:** Feinde sind in der Nähe oder jemand flieht nach einem Treffer. Vorhanden, wird aufrechter und leichter.

Gilt für Bürger, Handwerker, Bogenschützen, Krieger und beide Eliten. Landstreicher gehen und stehen, sie haben keine Aufgabe. Der Fuß am Boden rutscht nicht, kein Wechsel springt.

Entscheidung 🧑 2026-12-24 (Dialog „Ja, ein Viertel schneller“): Wer vor Feinden davonläuft, ist ein Viertel schneller als beim schnellen Gehen. Der Weg zum Schutzplatz ohne Feind in der Nähe bleibt schnelles Gehen.

## Nicht-Ziele

Tempo, Wege oder Regeln der Leute ändern. Gegner und Pferde.

## Regeln und Einschränkungen

Entscheidung 015. Nur Bild, die Simulation bleibt unverändert. Speicherbudget gilt.

- **Bereich:** `tools/paint/assets/folk/**`, `rust/crates/k3c-game/src/{actors,art}/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Am Lagerfeuer bummeln zwei Bauern. Fällt ein Baum, geht einer zügig los und trägt das Holz zurück. Taucht ein Wolf auf, rennt er in die Burg.

## Ausnahme- und Fehlerfälle

Fehlt einer Figur eine Bewegung, zeigt sie die nächste vorhandene.

## Akzeptanzkriterien

- **AC-01** Test: Ohne Aufgabe gehen, mit Ziel oder Aufgabe schnell gehen, bei Feinden in der Nähe laufen, sonst stehen; an den Grenzen wechselt es nicht hin und her.
- **AC-02** Test: Der stehende Fuß bleibt über die Standphase auf der Stelle, höchstens zwei Bildpunkte Abweichung.
- **AC-03** Film aus dem Spiel in der Vorschau, vorher und nachher.
- **AC-04** 🧑 Ralf gefallen die vier Bewegungen.
- **AC-05** Test: Fliehende Bürger laufen mit 1,25-fachem Tempo, mit Wetterbremse, die Bewegung im Bild passt dazu; alle anderen behalten ihr Tempo.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
