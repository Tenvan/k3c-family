# Regelwerk: Monarch, Klassen, Skills

Beschlossen von 🧑 im Workshop R3.2 am 2026-10-02 (Grundlage: [`archiv/ist-monarch-buerger.md`](archiv/ist-monarch-buerger.md); Rahmen: [`wirtschaft.md`](wirtschaft.md), [`stufen.md`](stufen.md), [`materialien-gebaeude.md`](materialien-gebaeude.md)).
Abschnitt 7 (Reittier) **bestätigt von 🧑 am 2026-10-03** im Workshop F1.4; Welt-Reittiere ergänzt mit B-970 (🧑 2026-11-15, Zahlen vorläufig).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. Werte sind **Startwerte**, Feintuning mit dem Balancing-Tester (B-099).
**Kampf (B-926, 🧑 2026-11-15):** Der Monarch hat **keine HP** mehr und stirbt nicht: Treffer kosten Gold, ohne Gold fällt die Krone (Kronenraub = Niederlage); HP, Verteidigung, Grabstein, Wiederbeleben und Respawn entfallen. Verbindlich: [`kampf.md`](kampf.md); wo diese Datei widerspricht, gilt `kampf.md`.
Zielkorridore gelten im Standardszenario **Normal, Wald-Start, 2 Spieler, Bot „sparsam“, je 100 Seeds**. Jede Regel gilt für 2+ Spieler. Die Bürger beschließt R3.3 (`buerger.md`).

## 1. Basiswerte, Schlag und Level

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Kein Level, keine Erfahrung.** Die Stats je Level (`perLevel`, `maxLevel`) entfallen; der Monarch wächst nur über Skills (§ 3). | Weniger Mechanik, Fortschritt ist Entdecken und Verteilen. | `data/monarch.json` (SIM entfernt `perLevel`, `maxLevel`) | – |
| Basiswerte: Tempo 5 Units/s (Sprint ×1,8, Beschleunigung 8). **HP, Verteidigung und Respawn entfallen** (`kampf.md` § 5): Ein Treffer kostet 1 Münze, ohne Gold fällt die Krone. Heute noch im Code: HP 100, Verteidigung 5, Respawn 5 s (Umbau B-930, B-931). | Kampfsystem nach K2C (B-926). | `data/monarch.json` › `base`, `hitCoins` | – |
| **Einfacher Schlag:** Der Monarch kann zusätzlich zu den Skills **zuschlagen** (Taste X), Nahkampf, Schaden 10, Reichweite 1,5 Units, Abklingzeit 0,7 s (Startwerte). Der Hauptschaden bleibt bei Bogenschützen und Kriegern. | Der Monarch ist von Anfang an im Kampf nützlich, ohne ihn zum Hauptkämpfer zu machen. | `data/monarch.json` › `attack` (SIM legt an) | Anteil am Gesamtschaden einer Welle (Monarch) höchstens 20 % (Kennzahl fehlt, B-099) |

## 2. Klassen und Presets

- **Freie Skillung**, keine feste Klasse (B-017 entschieden). Die Presets Tank, Zauberer, Heiler, Dieb sind **nur Startverteilungen** beim Beitritt (Basiswerte aus `monarch.json` › `presets`); danach Respec nach § 3.
- Die Presets sind **auswählbar beim Beitritt** (Standard: Tank für Spieler 1, Zauberer für Spieler 2, wechselbar), kein Zwang zur Ergänzung der Rollen.
- Begründung: Rollen entstehen durch Absprache der Familie, hybride Builds sind erlaubt.
- Daten: `data/monarch.json` › `presets`.

## 3. Skill-Punkte, Baum, Tiers, Respec

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Fund-Pool je Insel, gemeinsam gezählt, persönlich verteilt:** Ein gefundener Skill-Punkt zählt für **jeden** Spieler des Raums; jeder verteilt die Punkte **für sich** in seinem eigenen Baum (drei gefunden = jeder darf drei vergeben). Späte Beitretende bekommen alle bisher gefundenen Punkte. | Keine Konkurrenz um Punkte im Koop, jeder baut seinen Monarchen selbst. | `World.SkillPoints` bleibt der Zähler, Verteilung je Spieler (SIM) | – |
| **Quellen:** versteckt in der Welt 3–5 je Stufe (heute Mittel 3,9), **Miniboss** je Stufe 1, **Endboss** der Insel 3, **Meilenstein** Hub-Stufe 2, 3, 4, 5 erreicht (im ersten Hub, einmalig je Insel) je 1, **jede 3. gefundene Truhe** der Insel 1 Punkt. Etwa 30–35 Punkte je Insel. | Mehr Quellen als nur Verstecke: Erkunden, Kämpfen, Aufbauen. | `data/biomes/*.json` › `skillPoints`, `data/monarch.json` › `skillPointSources` (SIM legt an) | Punkte im Pool nach Tag 10: ≥ 10 in ≥ 70 % |
| **Tier-Gating:** Tier 2 ab 2, Tier 3 ab 4, Tier 4 (Ultimate) ab 6 gelernten Skills der Linie; ein Punkt kauft einen Skill, jeden höchstens einmal (Beschluss 🧑 2026-10-04, B-216). | Spezialisierung wird belohnt; mit dem Katalog ist jeder Tier jeder Linie erreichbar (die früheren GDD-Werte waren unerreichbar). | `data/monarch.json` › `tierPoints` | – |
| **Respec kostenlos, an der Burg jedes Hubs, nur am Tag** (nicht in Dämmerung und Nacht des globalen Zyklus). | Umskillen zwischen den Nächten, nicht mitten in der Welle. | `monarch.json` | – |
| **Linien: Tank, Zauberer, Heiler** (HP-Skills auf Gold umgedeutet: `kampf.md` § 5) (je Tier 1 bis 4, Skill-Tabelle in `game-design.md`) und **Dieb** mit Tier 1: **Backstab** (40 Schaden am nächsten Gegner in 2 Units, **80 im Rücken** des Gegners, Abklingzeit 12 s) und **Smoke Bomb** (5 s unsichtbar, Abklingzeit 25 s); Tier 2 bis 4 des Diebs folgen (B-577). | Gruppenrollen zuerst; der Dieb bringt Einzelkampf und Ausweichen. | `data/monarch.json` › `lines`, `skills` (Wirkungen `backstab`, `stealth`) | – |
| **Rücken und Unsichtbarkeit (Annahme, ungeprüft, B-577):** Ein Gegner blickt zur Burg, fliehend zu seinem Portal; „im Rücken“ heißt auf der anderen Seite. Unsichtbare wählt kein Gegner (auch keine Wache, kein Verspotten) als Ziel, ein bestehendes Ziel geht verloren, sie nehmen keinen Schaden. Ein eigener Schlag oder ein anderer eigener Skill beendet die Unsichtbarkeit sofort. | Default im Modus „autonom“; bestätigt 🧑 vor der Freigabe. | `engine/sim/skills_thief.go`, `shielded` | – |

Der Skill-Punkte-Pool ist **Teil des Spielstands** (`SAVE_VERSION`), die Verteilung je Spieler auch.

## 4. Slots, Tasten, Menü

Vier Skill-Slots. **Controller:** Schlag = **X**; Skill-Slots 1 bis 4 = **LB, RB, LT, D-Pad hoch**; Skill-Menü = **D-Pad runter**. **Tastatur:** Schlag = **E**; Slots **Q, R, T, Z**; Skill-Menü = **K**. **Touch:** eigene Skill-Tasten im Touch-Overlay (CLI-Ticket). B bleibt unbelegt, View + Menu gemeinsam sind reserviert, LS-Klick bleibt das Debug-Overlay (nur Dev).
**Aktionen-Overlay (überall):** Gültige Aktionen werden **in der Welt als Overlay am Ort angezeigt**, wie bei den Gebäuden die Preis-Münz-Slots: neben dem Spieler bzw. am Ziel erscheint die mögliche Aktion mit der passenden Taste (z. B. „A halten: Bauen“, „X: Schlag“, „A: Hinab“ an der Treppe). Es zeigt immer nur, was gerade gültig ist, passend zum zuletzt benutzten Gerät (Controller, Tastatur, Touch). Gilt für alle Aktionen des Spiels (Bauen, Zahlen, Treppen, Skills, Truhen; das Wiederbeleben entfällt, `kampf.md` § 5).

**Ein Element je Weltposition (beschlossen von 🧑 am 2026-10-06, Abnahme S3.4):** An einer Weltposition steht im ganzen Spiel höchstens ein Anzeige-Element. Das Aktionen-Overlay zeigt je Spieler nur **einen** Hinweis, den des nächsten Ziels, nie mehrere gleichzeitig; steht der Spieler an einem Bauplatz, trägt dessen Preisschild die Aktion und kein zweiter Text kommt dazu. Größe des Hinweises: Nebeninfo nach `bedienung.md` § 2 (24 px bei 1–2 Spielern, 20 px im Viertel). Begründung: Überlappende und mehrfache Hinweise waren am PC unlesbar und zu groß. Umsetzung B-319.

Begründung: Alle Skills ohne Menü erreichbar, X bleibt die Hauptaktion im Kampf; das Overlay ersetzt Erklärtexte und macht die Steuerung auf dem TV ohne Handbuch verständlich. Dies ersetzt die R1-Aussage „X bleibt für Skills frei“ (`wirtschaft.md` § 6, `stufen.md` § 6).

## 5. Tod und Wiederbeleben (entfällt, ersetzt durch `kampf.md` § 5)

**Beschluss 🧑 2026-11-15 (B-926, B-930, B-931):** Der Monarch stirbt nicht. Es gibt **keinen Grabstein, kein Wiederbeleben (A halten, 3 s), keinen Respawn** und keine Ereignisse `revive` und `revived`. Stattdessen: Jeder Treffer kostet 1 Münze, ohne Gold fällt die **Krone** nach hinten; ohne Krone kann der Monarch nur laufen und eine Krone aufheben; ein Mitspieler darf eine fremde Krone zurücktragen; trägt ein Gegner eine Krone ins Portal, ist das Spiel verloren (`kampf.md` §§ 5, 6). Der Code kennt bis zur Umsetzung (KS3) noch HP, Grabstein und Respawn (`engine/sim/monarch_revive.go`).

## 6. Offen und Annahmen

- Annahme: Die Presets sind beim Beitritt wählbar (Standard Tank für Spieler 1, Zauberer für Spieler 2); 🧑 hat „Freie Skillung, Presets als Start“ beschlossen, die Auswahl beim Beitritt ist nicht gesondert bestätigt.
- Startwerte für Schlag (Schaden 10, Reichweite 1,5, Abklingzeit 0,7 s), Meilenstein- und Truhen-Punkte und die Zielkorridore sind **Vorschläge des Agenten** ohne gesonderte Bestätigung; Feintuning mit B-099.
- Die Skill-Zahlen und Passive stehen in `game-design.md` (Skill-Tabelle); Heiler-Skill „Resurrection“ (Q66) ist **umgedeutet** (kein Tod des Monarchen mehr), die Heilung gilt nur noch Truppen (`kampf.md` § 5); Schild und Last Stand sind umgedeutet. Umdeutung (🧑 2026-11-15, `kampf.md` § 5): Thick Skin = jeder n-te Treffer kostet nichts, Regeneration = Gold-Rinnsal tagsüber, die Heiler-Linie heilt Truppen statt den Monarchen, Resurrection bringt eine gefallene Krone zurück, Divine Shield fängt Treffer ab; Werte KS3 (B-930).
- Die Schwierigkeitsgrade (`wirtschaft.md` § 4) ändern den Monarchen nicht.
- Das Aktionen-Overlay ist eine Anforderung an den Client (CLI-Ticket in R3.4, mit Protokoll: gültige Aktionen je Spieler); Gestaltung und Reichweite legt das Ticket fest.
- Offen: Skill-Zahlen und Passive in Daten (SIM-Ticket), Verhalten bei Niederlage-Modus „Stufenverlust“ (Skills und Pool bleiben; Spielstand).

## 7. Reittier

Beschlossen von 🧑 am 2026-10-03 im Chat (Fragenkatalog Q23, Korrektur): Reittiere **von Anfang an**, jeder Monarch reitet ein Standard-Reittier wie im Vorbild. Tierart und Faktoren hat der Agent in F1.3 vorgeschlagen; **bestätigt von 🧑 am 2026-10-03** im Workshop F1.4 (unverändert). Umsetzung: B-152 (SIM, S1), Darstellung: B-173 (CLI, S7).

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| Jeder Monarch reitet von Beginn an ein **Standard-Reittier**; es ist für alle Monarchen gleich. | Wie im Vorbild Kingdom Two Crowns (beschlossen, Q23). | `data/monarch.json` › `mount` (SIM legt an) | – |
| **Tierart: Pferd**, Sprite-Schlüssel `horse` („Braunes Pferd (Galopp)“) (bestätigt F1.4; heute Papierschnitt `reittiere/pferd`, `data/paper.json`). | Das Pferd ist das Reittier des Vorbilds; der Schlüssel ist eines der 13 vorhandenen Tiere. | `monarch.json` › `mount.sprite`; Reittiere in `data/paper.json` | – |
| **Geschwindigkeitsfaktor 1,0** (bestätigt F1.4): Geschwindigkeit = Basis × Faktor, heute 5 Units/s (`base.speed`; Presets Tank, Zauberer, Heiler 5,0, Dieb 5,5) bleibt unverändert. | Das Reittier soll das Balancing nicht verschieben, nur die Bewegung an einen Datenwert hängen. | `monarch.json` › `mount.speedFactor` | Keine Verschiebung der Kennzahlen aus [`zielkorridore.md`](zielkorridore.md) durch Faktor 1,0 |
| **Sprintfaktor 1,0** (bestätigt F1.4): Sprint wie heute `sprintMultiplier` 1,8 auf das Reittier, Beschleunigung 8 bleibt. | Wie oben: gleiche Bewegung wie heute. | `monarch.json` › `mount.sprintFactor`, `sprintMultiplier`, `acceleration` | wie oben |
| **Immer beritten:** kein Auf- und Absteigen; der Monarch ist nie ohne Reittier. Das **Standard-Pferd** wird nicht gekauft und nicht verloren; ein **Welt-Reittier** (unten) wird gekauft und danach nicht mehr verloren. Beitritt (auch spät), Wiederverbinden und Stufenwechsel behalten das Reittier; es bleibt auch nach dem Verlust der Krone (kein Respawn, `kampf.md` § 5). | Reittier ohne eigene Taste; der Kauf ist die einzige neue Handlung. | – | – |

**Ausdauer des Galopps (AU1, B-1228; Startwerte autonom entschieden, Balancing später):** Jeder Monarch hat Ausdauer von 0 bis `staminaMax` (Vorgabe 300, Sengoku-Pferd 390; 🧑 2026-12-24, B-1388: dreimal so viel wie zuvor). Der Galopp (Sprint bei gehaltener Richtung) verbraucht 25 je Sekunde (12 s, Sengoku-Pferd 15,6 s), ohne Galopp lädt sie 15 je Sekunde auf. Ist sie leer, endet der Galopp und ist erst wieder möglich, wenn 30 aufgeladen sind (Sperre, kein Flackern; die Leiste ist dann rot). Je Monarch getrennt, Wechsel von Stufe oder Insel und Speichern erhalten den Wert, alte Stände laden mit voller Ausdauer. Nur mit den nativen Regeln. Die kleine Leiste über dem Monarchen erscheint, solange die Ausdauer nicht voll ist. Daten: `data/mounts.json` › `stamina` (`max`, `drainPerSec`, `regenPerSec`, `resumeAt`) und `staminaMax` je Reittier; Prüfung beim Laden.

**Welt-Reittiere (B-970, 🧑 2026-11-15; Zahlen vorläufig, Balancing später):**

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Katalog:** Weitere Reittiere stehen in einem Katalog, je Eintrag `id`, `sprite`, `speedFactor`, `sprintFactor`, `price`. `mount` bleibt das Standard-Pferd. | Neue Reittiere und Welten ohne Codeänderung, wie beim Wetter. | `data/mounts.json` › `mounts` (RU62.8; `monarch.json` bleibt unverändert) | – |
| **Eine Welt wählt ein Reittier oder keins** (Katalog-ID, vorerst in `data/mounts.json` › `worlds`; das Feld `mount` der Welt-Datei folgt nach RU41). Ohne Eintrag hat die Welt kein eigenes Reittier und kein Gatter; die Monarchen reiten das Standard-Pferd. Eine unbekannte ID lässt das Laden mit klarer Meldung fehlschlagen; `standard` kennt keinen Eintrag. Heute: Sengoku `sengokuHorse`, Nil `camel`; Standard und Britannien ohne. | Jede Welt bekommt eine eigene Eigenheit, ohne dass alle Welten eine brauchen. | `mounts.json` › `worlds`; `docs/rules/welten.md` | – |
| **Gatter:** Auf jeder Insel einer Welt mit Reittier steht genau ein Gatter an der Oberfläche (Tiefe 0), mindestens 40 Units (`mountGate.minHubDistanceUnits`, vorläufig) vom Hub und 10 Units vom Rand entfernt; reicht der Platz nicht, steht es am weiter entfernten Rand. Es hält **Abstand zu jedem Zahlziel** (Reichweite des Gatters plus Zahlweite, zusammen 4,5 Units) und lässt hinter jeder Mauer 14 Units frei, wo später das Lager steht: Sonst kaufte die Zahltaste dort das Reittier (B-1391, nur native Regeln). Die Position berechnet die Simulation deterministisch aus Insel-Seed und Tiefe (`k3c-rng`); der Level-Generator bleibt unverändert. Die Reichweite des Gatters ist `mountGate.rangeUnits` (vorläufig 2,5). | Das Tier muss auf der Insel gefunden werden; gleicher Seed, gleiche Stelle. | `mounts.json` › `mountGate` | – |
| **Kauf je Monarch:** Wer am Gatter mit der Zahlen-Taste `price` Münzen einwirft (vorläufig 30, auf einmal), reitet danach das Welt-Reittier; am Gatter fällt dabei keine Münze auf den Boden. Das Gatter bleibt für den anderen Monarchen offen; wer das Tier schon hat, kann nicht noch einmal zahlen. Werfen beide im selben Tick ein, kaufen beide, Reihenfolge nach Spieler-Index. Zu wenig Münzen oder schon gekauft: kein Kauf, nichts wird abgezogen, ein Ereignis `mountRejected` je Tastendruck (`reason` `coins` oder `owned`); Kauf: Ereignis `mountBought`. Ohne Krone kein Kauf. | Wie ein Bau: Münzen einwerfen, keine neue Taste; jeder Monarch entscheidet für sich. | `mounts.json` › `mounts[].price` | – |
| **Mitfahren:** Das gekaufte Reittier gilt je Spieler bis zum Ende der Welt, bleibt bei Stufen- und Inselwechsel, Verlust der Krone, Speichern und Laden und belegt **keinen Frachtplatz** (Fracht auf dem Schiff, B-967; Regeltext in [`stufen.md`](stufen.md)). Ein neues Spiel in einer anderen Welt beginnt wieder mit dem Standard-Pferd. Später Beitritt: Standard-Pferd, das Gatter der aktuellen Insel steht offen. | Das Tier ist kein Gegenstand, sondern Teil des Monarchen. | Zustand und Spielstand je Spieler; `MountOf` (`engine/sim/monarch_mount.go`) | – |
| **Stärken, genau eine je Tier, kein Nachteil:** Sengoku-Pferd schneller im Sprint (`sprintFactor` vorläufig 1,3), Kamel noch schneller im Sprint (`sprintFactor` vorläufig 1,5, `speedFactor` 1,0). Die Faktoren gelten absolut und ersetzen die des Standard-Pferdes. Die Stärke wirkt nur beim Käufer; zwei Monarchen können verschiedene Reittiere haben. Das Kamel „sprintet länger“ nicht: Es hat die Ausdauer der Vorgabe (oben) und sprintet darum schneller (Default RU62.8). | Die Stärke soll in dieser Welt spürbar sein, ohne das Standard-Pferd abzuwerten. | `mounts.json` › `mounts[].speedFactor`, `sprintFactor` (Faktoren ≥ 1) | Faktoren ≥ 1,0; Kennzahlen aus [`zielkorridore.md`](zielkorridore.md) nur im Standard-Pferd-Szenario |
| **Geplant:** Rentier (Welt Polar, nicht im Spiel), Stärke: wird im Schnee nicht gebremst; kommt mit der Polar-Welt. Weitere Reittiere in `data/paper.json` bleiben ohne Regel. Nicht Teil: Nachteile je Reittier, Reittier als Fracht oder als Belohnung nach dem Endgegner. | Grafik ist vorhanden, die Welt noch nicht. | – | – |
