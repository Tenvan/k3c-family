# B-1403 · Die Vorschau zeigt alle Gebäude je Hub-Stufe mit Werten und Codes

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
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: Der Gebäude-Planer kommt „nur als Präsentation mit ausführlichen Infos und Kennzeichen-Codes“ in die Vorschau. Die gemalten Gebäude stehen dort schon als Bilder (Teil „Gebäude und Objekte“), ohne Werte und ohne Platz im Hub.

## Ziel

Ralf sieht auf einen Blick, was wann wo gebaut werden kann, was es kostet und was es bewirkt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Eigener Teil „Gebäude“: je Hub-Stufe eine Ansicht der Bauplätze an ihrer Stelle, dazu die Tiefe, ab der ein Platz gilt.
- Je Gebäude eine Karte mit Bild jeder Ausbaustufe, Preis, Bauzeit, HP, Lager, Angeboten, Voraussetzungen und Wirkung in einfachen Sätzen.
- Jedes Gebäude, jede Ausbaustufe und jeder Bauplatz trägt einen festen Code; vorhandene Bild-Codes bleiben und sind verlinkt.
- Quelle sind `data/buildings.json`, `data/hub.json` und die Abweichungen je Welt; abweichende Werte sind gekennzeichnet.
- Nur Ansicht, Wünsche wie im Teil „Welten“.

## Nicht-Ziele

Bearbeiten in der Oberfläche, neue Werte, Balancing.

## Regeln und Einschränkungen

Entscheidung 015. Die Vorschau bleibt ohne Framework und ohne Bau, nur auf 127.0.0.1:5198. Codes ändern sich nie und sind über alle Teile einmalig.

- **Bereich:** `tools/preview/**`, `docs/glossar.md`
- **Abhängig von:** B-1402
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf: „G7 erst ab Hub-Stufe 3.“ Claude löst G7 zu „Schmiede“ auf und ändert `data/hub.json`.

## Ausnahme- und Fehlerfälle

Ohne gemaltes Bild steht dort der Name mit dem Hinweis „noch nicht gemalt“. Ein Feld, das die Seite nicht kennt, erscheint mit seinem technischen Namen statt zu fehlen.

## Akzeptanzkriterien

- **AC-01** Test: Jedes Gebäude aus `data/buildings.json` und jeder Platz aus `data/hub.json` erscheint, jedes Feld ist sichtbar.
- **AC-02** Test: Codes sind fest und über alle Teile einmalig.
- **AC-03** Test: Weicht eine Welt ab, zeigt die Karte beide Werte.
- **AC-04** 🧑 Ralf findet jede Angabe, die er im Gebäude-Planer genutzt hat.

## Offene Fragen

keine

## Notizen

–
