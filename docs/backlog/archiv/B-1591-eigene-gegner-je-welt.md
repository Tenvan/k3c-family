# B-1591 · Eigene Gegner je Welt

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI7
- **Projekt:** TIE
- **Erstellt:** 2027-01-01
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (Auftrag 🧑 2027-01-01)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ägypten hat zwei eigene Gegner (Skorpion, Mumie), Britannien zwei (Römischer Späher, Moorgeist), Sengoku keinen: dort heißen Wolf und Höhlentroll nur anders. Alle übrigen Gegner sehen überall aus wie im Königswald. Ralf am 2027-01-01: „die weltabhängigen Gegner kannst du noch erstellen, das könnten ein paar mehr sein pro Welt.“

## Ziel

Jede der drei Welten hat ihre eigenen Gegner, man sieht an jedem Angriff, wo man ist.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am Fernseher; Abnahme durch 🧑.

## Anforderungen

- Ägypten: Grabräuber, Schakalkrieger, Krokodilschütze, Königsskorpion, Grabwächter, Seelenvogel, Steinwächter, Skarabäen.
- Sengoku: Kappa, Ronin, Tengu, Schattenkrieger, Schattenmeister, Knochensamurai, Laternengeist, Oni, Yurei.
- Britannien: Wegelagerer, Sachsenkrieger, Wildeber, Schwarzer Hund, Hügelgrabkrieger, Schlachtenrabe, Grüner Ritter.
- Jeder ersetzt genau eine Art aus dem Königswald und hat alle Bewegungen, die das Spiel von ihr verlangt.
- Die Figuren bleiben auf Fernseh-Abstand unterscheidbar; die Art (stark, schnell, Schütze, fliegend) erkennt man am Umriss.
- Kaum mehr Grafikspeicher: Es lädt immer nur der Gegner der gewählten Welt.

## Nicht-Ziele

Neue Werte, Fähigkeiten oder Wellen: Das Balancing ist gesperrt, die Ersatzfigur kämpft wie das Vorbild. Eigene Endbosse je Welt.

## Regeln und Einschränkungen

- **Bereich:** `tools/paint/assets/foes-nil/**`, `tools/paint/assets/foes-sengoku/**`, `tools/paint/assets/foes-britannien/**`, `data/worlds/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/actors/**`, `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

In Ägypten greift nachts statt des Goblins ein Schakalkrieger mit Sichelschwert an, er hält gleich viel aus und läuft gleich schnell.

## Ausnahme- und Fehlerfälle

Fehlt einer Ersatzfigur eine Bewegung oder das Bild, erscheint das Vorbild aus dem Königswald.

## Akzeptanzkriterien

- **AC-01** Alle 24 Figuren sind gemalt und haben jede Bewegung ihres Vorbilds (Test).
- **AC-02** Jede Welt zeigt ihre eigenen Gegner mit eigenem Namen, der Königswald bleibt unverändert (Test).
- **AC-03** Kein Wert eines Gegners ändert sich (Test).
- **AC-04** Die Ebenen der drei Welten bleiben unter der Speichergrenze (Test).
- **AC-05** Jeder Gegner steht in der Vorschau auf seinem Platz.
- **AC-06** 🧑 Ralf gefallen die Gegner.

## Offene Fragen

keine

## Notizen

2027-01-01: Alle 24 Figuren sind gemalt und im Spiel. AC-01, AC-04: Tests `foes-nil`, `foes-sengoku`, `foes-britannien` und `levels_painted_tests`. AC-02, AC-03: `skins_worlds_tests`, `hud/foes_tests.rs`; geändert sind nur `skins` und `name`. AC-05: Vorschau F966 bis F995. Die Abenddämmerung nennt jetzt alle Gegner der Nacht mit ihrem Namen aus der Welt.

Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: nil-gegner, sen-gegner, bri-gegner). Befunde daraus werden neue Tickets.
