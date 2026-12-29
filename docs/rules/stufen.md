# Regelwerk: Spielstruktur, Stufen, Niederlage und Ziel

Beschlossen von 🧑 im Workshop R1.3 und in der Klärung B-108 am 2026-10-02 (Grundlage: [`archiv/ist-abgleich.md`](archiv/ist-abgleich.md), Wirtschaft und Schwierigkeitsgrade: [`wirtschaft.md`](wirtschaft.md)).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. Zielkorridore prüft später der Balancing-Tester (B-099) mit dem
Standardszenario **Wald, 2 Spieler, Bot „sparsam“, Normal, je 100 Seeds**.

Stand 2026-11-15: § 1 um Laderaum und Fracht ergänzt (B-967, SI1.1; Zahlen vorläufig, `data/cargo.json` legt RU62.1 an).
> **Wichtig, ändert die bisherige Planung und den Ist-Stand:** Ein Spielstand ist **kein** Hintereinander von Stufen, die alle gemeinsam
> betreten werden (wie in K2C), sondern: **1 Spielstand/Raum → n Inseln → pro Insel n Stufen.** Die Stufen einer Insel gehören zu
> **einer** Insel und sind **pro Spieler frei begehbar**; jeder Spieler kann sich in einer anderen Stufe aufhalten.
> Ein **Level** ist eine Stufe (wie Generator und Code), die Insel ist die Sammlung ihrer Stufen (Q61, 2026-10-04).
> Im Code ist das heute anders (eine Stufe = eine Welt, alle reisen gemeinsam, `engine/sim/campaign.go`, `world_travel.go`).
> Entscheidung: [`../decisions/003-spielstruktur-inseln-stufen.md`](../decisions/003-spielstruktur-inseln-stufen.md).

## 1. Aufbau: Spielstand, Inseln, Stufen

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| Ein Raum hat einen Spielstand, der Spielstand hat **n Inseln**, jede Insel hat **n Stufen** (Oberwelt/Wald, Höhle, Mine, Eisenstollen, Kristallhöhle). Die erste Ausbaustufe ist **1 Insel mit 5 Stufen** (zuerst werden Wald, Höhle und Mine gebaut, die beiden tiefsten folgen als Inhalt); weitere Inseln kommen später (`materialien-gebaeude.md` § 1). | Struktur trägt Koop mit freier Wahl des Ortes; wächst über Inseln statt über beliebig viele Stufen. | `data/biomes/*.json` (Stufen); die Inseln stehen in der Welt-Datei, die der Raum beim Anlegen wählt (`data/worlds/<id>.json`, Standard `data/worlds/standard.json`, [`welten.md`](welten.md)) | – |
| Die Stufen einer Insel sind je **ein Level** (der Generator erzeugt je Stufe ein Level aus Biom und Seed; Q61, 2026-10-04) und **pro Spieler frei begehbar**: Jeder Spieler wechselt allein, **nur über eine gebaute Treppe und nur mit einem neuen Druck der Aktionstaste** (hinab wie hinauf, B-1385); Stehenbleiben wechselt nie, eine gehaltene Taste führt nach der Ankunft weder zurück noch zahlt sie. Liegt ein bezahlbares Ziel näher als die Treppe, gehört ihm der Druck. An der Treppe zeigt die Anzeige Taste und „Hinab“ bzw. „Hinauf“. Die erste Treppe nach unten ist auf der obersten Stufe ab Hub-Stufe 1 baubar, tiefere ab Hub-Stufe 2; mit ihrer Fertigstellung steht auf der Stufe darunter die Treppe nach oben (und umgekehrt). Geht die Treppe nach unten verloren, fehlt nur der Weg hinab, bis sie neu gebaut ist. Die Treppe nach oben ist **unzerstörbar** (🧑 2026-12-24, B-1385, nur native Regeln): Kein Angriff trifft sie, auch kein Flächenschlag, Geschoss oder Boss, Gegner gehen an ihr vorbei, und beim Burgfall (Stufenverlust) bleibt sie stehen. Ein Monarch kommt so immer wieder hoch. Einen Tiefen-Eingang am Levelende gibt es nicht; es gibt keine gemeinsame Reise. | Spieler sollen verschiedene Aufgaben an verschiedenen Orten übernehmen können. | `data/hub.json` › `travel` | – |
| **Schutz bei der Ankunft** (B-1447): Nach dem Wechsel der Ebene trifft den Monarchen 1,5 s lang nichts, solange sein Bild lädt. Ein Schlag, ein Skill oder eine gezahlte Münze beendet den Schutz früher, Gehen nicht. | Niemand verliert Gold oder Krone, während er nichts sieht. | `data/monarch.json` › `arrivalShieldSeconds` | – |
| **Das Gefolge kommt mit** (B-1398, nur native Regeln): Trägt der Monarch ein Banner, nehmen die Leute seines Gefolges in der Nähe der Treppe sie mit ihm, hinab wie hinauf (`kampf.md` § 3.5). Alle anderen Kämpfer bleiben in ihrer Ebene. | Der Monarch geht nicht allein in die Tiefe. | `folk.stairsUnits` | – |
| Jede Stufe hat **einen eigenen Hub**, der von Grund auf gebaut wird; alle Hubs bleiben bestehen. | Wie bisher. | `data/hub.json` | – |
| **Breite der Stufen:** nach unten schmaler, dafür dichter (Startwerte in `materialien-gebaeude.md` § 1). **Dichte unter Tage nicht abnehmend** (Höhle ≤ Mine ≤ Eisenstollen ≤ Kristallhöhle), Untergrenze 2,8 endliche Objekte je 100 Units (Startwert; Q28, 2026-10-04). | Wege, Druck, Rechenzeit. | `data/biomes/*.json` | Dichte je Biom ≥ 2,8 je 100 Units (Messung mit 100 Seeds, B-115) |
| **Eisenstollen und Kristallhöhle:** Ausgang (`exitSide`) Eisenstollen `left`, Kristallhöhle `right`; je 3 Portale (mit HP, `kampf.md` § 2). **Lava schadet:** Bürger auf Lava erleiden 5 Schaden/s (Startwert), der **Monarch verliert 1 Münze je Sekunde wie bei einem Treffer, ohne Gold fällt die Krone** (🧑 2026-11-15, `kampf.md` § 5); ob Gegner betroffen sind, bestätigt der Balancing-Workshop (Q28, 2026-10-04). **Lava in jeder Partie** (B-1380): Jeder Eisenstollen hat mindestens einen Lava-Chunk, außer die Welt-Datei setzt `lavaShare` auf 0. | Lava ist eine echte Gefahr der tiefen Stufen. | `data/biomes/ironhold.json`, `crystal.json` (Lava-Schaden und Mindestzahl `minChunks` als Werte in `data/`) | – |
| **Neue Leute gibt es nur oben** (🧑 2026-12-24, B-1392, nur native Regeln): Camps, Nachwuchs und Taverne gibt es nur auf der Oberfläche, unter Tage weder Bild noch Landstreicher. Jede Stufe beginnt weiter mit ihren Start-Leuten. | „Nach unten kommen die Leute einfach von oben.“ | `k3c-sim/src/world/mod.rs › place_entities` | – |
| **Handwerker und Bergleute gehen von selbst in die Tiefe** (B-1392, nur native Regeln): Einmal je Sekunde vergleicht die Insel je Stufe die **wartende Arbeit** (markierte, erreichbare Bäume, Felsen, Erze und Adern, deren Material noch ins Lager passt, dazu bezahlte Bauten und Ausbauten) mit den Leuten dort. Die Stufe mit dem größten Bedarf bekommt zuerst jemanden, bei Gleichstand die obere. Geschickt wird aus der obersten Stufe, die mehr freie Leute als Arbeit hat, Bergleute vor Handwerkern. **Jede Stufe behält ihren letzten Handwerker.** Der Weg führt über gebaute Treppen, auch über mehrere Stufen. Bei Nacht und Gefahr geht niemand los, wer schon unterwegs ist, bricht ab; steht am Ausgang ein Gegner, wartet er an der Treppe. Zurück oder weiter geht er erst, wenn seine Stufe 30 s lang keine Arbeit hatte und anderswo welche wartet. Bürger ohne Gürtel gehen nur für Ausrüstung (nächste Zeile). | Die Leute verteilen sich dorthin, wo abgebaut werden soll, ohne zu pendeln. | `k3c-sim/src/island/crew.rs` | – |
| **Wache in der Tiefe** (B-1398, nur native Regeln): Arbeiten in einer Stufe unter Tage Handwerker oder Bergleute, gehen freie Kämpfer der Oberfläche über gebaute Treppen dorthin, bis dort **2 Krieger und 2 Schützen** sind; wer schon da oder unterwegs ist, zählt mit. Oben bleiben je Seite mindestens **2 Krieger und 2 Schützen**. Es geht höchstens einer je Sekunde, von der stärkeren Seite, nur wer frei und mindestens halb gesund ist; Turmschützen, Gruppen, Gefolge und Ruhende bleiben. Bei Nacht oder Gefahr an der Oberfläche geht niemand, wer noch zur Treppe läuft, bricht ab. Von selbst kommt keiner zurück, nur mit einem Monarchen und Banner. | Die Arbeiter unten sind nicht schutzlos, und oben fehlt niemand. | `data/economy.json` › `folk.watchWarriors`, `folk.watchArchers`, `folk.watchSurfaceMin` (vorläufig), `k3c-sim/src/island/watch.rs` | – |
| **Ausrüstung kommt von oben** (ECO1.7/B-1197, B-1424, nur native Regeln): Liegt oben in Werkstatt, Schmiede oder Bogner Ausrüstung, die noch niemand holt, geht ein freier Bürger der Tiefe hinauf, holt sie und kehrt als Handwerker, Krieger oder Schütze in **seine** Stufe zurück. Waffen zählen nur bis zum Truppen-Limit der Insel, es gehen nie mehr Läufer, als Stücke frei liegen; findet einer nichts, wartet er 60 s bis zum nächsten Weg. | Werkstatt, Schmiede und Bogner stehen nur oben. | `k3c-sim/src/island/errand.rs` | – |
| **Das Baumaterial (Holz, Stein, Kupfer, Eisen, Kristall) gehört der Insel:** alle Stufen und Hubs einer Insel teilen einen Vorrat. Eine neue Insel beginnt mit dem **Startvorrat von 100 Holz** (Startwert, B-177, `materialien-gebaeude.md` § 1). Gold bleibt je Spieler. | Wald liefert Holz, Höhle Stein, Mine Kupfer, Eisenstollen Eisen, Kristallhöhle Kristall, gebaut wird überall; so trägt niemand Material von Hub zu Hub. | `World.stock` wird ein Vorrat je Insel (SIM) | Material am Morgen je Rohstoff im Korridor aus B-099 (Messgröße noch offen) |
| **Alle Stufen einer Insel laufen weiter**, auch wenn kein Spieler dort ist (eine gemeinsame Zeit, eigene Wellen je Stufe). Ein Hub ohne Verteidiger kann fallen. | Die Entscheidung „wo bin ich?“ ist Spielinhalt. Rechenlast wird mit B-099 und SP11 (Pi 3) gemessen. | – | Rechenzeit je Tick mit 3 Stufen aktiv im Ziel aus B-042 (p99 < 10 ms bei 2 Räumen × 3 Spielern) |
| **Inselwechsel (BAS, B-637):** Auf Stufe 1 (Tiefe 0) jeder Insel liegt ein **Hafen-Chunk** (`geplante-chunks.md` § 10). Dort bauen die Spieler das **Schiff** in **3 Abschnitten** (Kiel, Rumpf, Segel), jeder mit Münzen und Material (`wirtschaft.md` § 8); Gegner beschädigen das Schiff nicht. Ist das Schiff fertig **und** der Endboss der tiefsten Stufe besiegt, erfolgt der Wechsel **gemeinsam**: alle lebenden Spieler stehen am Steg. Fehlt eine Bedingung, nennt der Hinweis am Steg sie („Endboss besiegen“, „Schiff fertig bauen“). Ein Portal zur nächsten Insel gibt es nicht. Die neue Insel hat eigene Stufen und Hubs und beginnt mit dem Startvorrat (100 Holz, B-177); das Ziel bestimmen die **Etappen** der Welt-Datei des Raums ([`welten.md`](welten.md) § 2, § 6): Ziele sind die noch nicht abgeschlossenen Inseln der Etappe der aktuellen Insel, sind alle abgeschlossen, die Inseln der nächsten Etappe (ohne `etappe` ist jede Insel eine eigene Etappe, also die folgende der Liste); ein gekrönter Spieler bestätigt am offenen Wechselpunkt ein Ziel auf der Seekarte, ohne bestätigtes Ziel legt das Schiff nicht ab (B-1381, `welten.md` § 6); gibt es kein Ziel, ist die Insel die letzte (Kampagnensieg). Abgeschlossen ist eine Insel mit besiegtem Endboss beim Ablegen; eine Rückkehr gibt es nicht. | Der Fortschritt bleibt ein gemeinsamer Meilenstein, Inseln folgen einander. | `data/worlds/<id>.json` › `islands`, `plannedChunks`; Schiffskosten (BS3) | Schiff fertig: `zielkorridore.md` § 6 |
| **Laderaum und Plätze (B-967, vorläufig):** Das Schiff hat einen **Laderaum** mit wenigen **Plätzen** (Grundschiff `cargo.slots`, Startwert 6). Jeder Platz nimmt eine **Truppe**, einen **Beutel** Münzen oder eine **Kiste** Material; die Spieler wählen die Mischung. Mit dem freiwilligen vierten Abschnitt „Laderaum“ (`wirtschaft.md` § 8) kommen `cargo.holdSlots` Plätze hinzu (Startwert 4). Die Platzzahl hat vorläufig keinen Koop-Multiplikator. Alle Zahlen sind **vorläufig, Balancing später**. | Der Inselwechsel wird zur Entscheidung statt zum Neustart bei null; der Startvorrat bleibt als Grundlage. | `data/cargo.json` › `baseSlots`, `hold.extraSlots` (RU62.1) | – |
| **Drei Ladeplätze am Steg (B-967):** Am Steg des Hafens stehen ein **Münz-, ein Truppen- und ein Material-Ladeplatz**; kein Menü, geladen wird in der Welt, beide Spieler gleichzeitig, die Fracht ist an Deck sichtbar. Sie sind nutzbar, sobald das Grundschiff (Segel) fertig ist, auch vor dem Sieg über den Endboss. **Münzen:** Ein Monarch wirft `cargo.purseCoins` Münzen ein (Startwert 10), dann belegt ein Beutel einen Platz. **Truppen:** Ein Münzeinwurf ruft die nächststehende Truppe der Stufe an Bord (keine Bürger); sie belegt einen Platz und kämpft nicht mehr. **Material:** Ein Münzeinwurf beauftragt einen Bauern, eine Kiste (`cargo.crateUnits`, Startwert 20) des Materials mit dem größten Vorrat der Insel zum Steg zu tragen; das Material ist ab Auftrag reserviert, die Kiste belegt den Platz erst, wenn sie an Bord ist. Der Preis eines Einwurfs ist ein Startwert (Münzen für Truppe und Material: `cargo.callCoins`, vorläufig 1). Laden läuft deterministisch in fester Reihenfolge nach Spieler-Index; bei einem freien Platz im selben Tick gewinnt der kleinere Spieler-Index, der andere behält seine Münzen. | Eine Entscheidung in der Welt statt in einem Menü; Koop-Ablauf ohne Streit um die Reihenfolge. | `data/cargo.json` › `purseCoins`, `crateUnits`, `troopCoins`, `crateCoins`, Lage `bays` (vorläufig; `data/ship.json` bleibt unverändert, RU62.1) | – |
| **Geladenes bleibt an Bord (B-967):** Es gibt kein Entladen. **Ankunft** auf der neuen Insel: Das Material kommt **zusätzlich zum Startvorrat** in den Vorrat der Insel, die Truppen stehen **zusätzlich zu den Start-Truppen** am Hafen, die Beutel liegen als Münzen am Steg und sind für alle Monarchen aufsammelbar. Zurückgelassenes bleibt auf der alten Insel (keine Rückkehr). Die **letzte Insel** der Welt (kein Wechselpunkt) hat keine Ladeplätze. | Der Startvorrat von 100 Holz bleibt; Fracht ist ein Bonus, kein Ersatz. | `data/cargo.json`; Spielstand: Fracht und Träger-Aufträge (`IslandSave.cargo`), `ISLAND_SAVE_VERSION` 10 (RU62.1) | – |
| **Ausnahmen beim Laden (B-967):** **Laderaum voll** oder **kein freier Platz** → Einwurf abgelehnt, keine Münze abgezogen, Ereignis `cargoFull`. **Keine Truppe** auf der Stufe → abgelehnt. **Vorrat unter einer Kiste** → abgelehnt, keine Münze abgezogen. **Abfahrt, während ein Bauer eine Kiste trägt** → die Kiste fährt nicht mit, das reservierte Material geht in den Vorrat der alten Insel zurück. **Verlust des Abschnitts Laderaum** (Stufenverlust, § 4) → Plätze über der neuen Platzzahl werden in **umgekehrter Lade-Reihenfolge** zurückgegeben: Material in den Vorrat, Truppen an Land, Münzen als Münzen am Steg. **Speichern und Laden** während des Beladens erhält Fracht und offene Träger-Aufträge. Die Abfahrt verlangt den Abschnitt Laderaum nie; sie ist auch mit leeren Plätzen möglich. | Jeder Fall ist verlustfrei oder verlustarm und für Spieler erklärbar; kein stiller Verlust. | Ereignis `cargoFull` (`docs/protocol.md`, SI1.2) | – |
| **Reihenfolge der Inseln:** Klassische Variante **Insel 1 bis n** in fester Reihenfolge aus den Daten; die Anzahl n bleibt offen, bis Insel 1 spielbar ist und der Balancing-Tester Werte liefert. **Später** (Variante „Ebenen“): mehrere Inseln je **Ebene** (Schwierigkeits-Ebene), freie Reihenfolge innerhalb der Ebene; die nächste Ebene öffnet, wenn **mindestens k Inseln der Ebene** besiegt sind (k je Ebene in den Daten), die übrigen bleiben optional. Auch dort ist der Wechsel gemeinsam. | Linear ist einfach zu balancen; Ebenen geben später Wahlfreiheit, ähnlich dem letzten K2C-DLC. | `data/worlds/<id>.json` › `islands` (Reihenfolge der Liste, [`welten.md`](welten.md)) | – |
| Die Wellenstärke einer Stufe skaliert mit der **Anzahl der Spieler der Insel** (Faktor `1 + 0,5 × (Spieler − 1)`), nicht mit den Spielern in genau dieser Stufe. | Einfach und gleichmäßig; ein Spieler allein in der Tiefe trifft die Wellen für alle. | `data/waves.json` | Korridore je Spieleranzahl wie in `wirtschaft.md` |
| Skalierung der Gegner: je Stufe multiplikativ wie heute (HP ×1,5, Schaden ×1,3, Tempo ×1,1 je Tiefe), und **je Insel eine eigene Tabelle** statt einer Formel. | Jede Insel lässt sich frei abstimmen. | `data/waves.json` › `depthScaling`, neue Insel-Tabellen | – |

## 2. Aggressionspool (unter Tage)

In einer **sicheren Stufe** (alle Portale zerstört, `kampf.md` § 2) gibt es keinen Pool und keine Wellen mehr. Unverändert (🧑 hat nicht gesondert bestätigt): Unter Tage statt Tag/Nacht: +1 %/min, +5 % je Kill, +1 % je gesammelter Ressource; bei 100 % kommt eine Welle und der Pool geht auf 0. **Der Pool friert ein** (B-646, 🧑 2026-10-26), solange Gegner einer Welle leben oder noch kommen (Wachen, der freiwillige Endboss und seine Beschwörungen zählen nicht, auch nicht als Kill, `bosse.md` § 1) und in den ersten **4 min Spielzeit** nach einer Welle; sonst löste jede getötete Welle über die +5 % je Kill sofort die nächste aus (Wellen-Lawine). Der globale Tag/Nacht-Zyklus läuft weiter (Nacht-Gegner wie Skelette). Daten: `data/biomes/cave.json`, `mine.json`. Zielkorridor: Wellen unter Tage im Abstand von 4–12 Minuten Spielzeit (Normal, Mine, Ressourcen gesammelt) – Startziel, Messgröße mit B-099.

## 3. Bosse und Ziel der Kampagne

- **Minibosse:** je Stufe ein Miniboss (entfällt in einer sicheren Stufe; wer das letzte Portal zerstört, erhält seinen Skill-Punkt, `kampf.md` § 2). **Endboss:** Der Endboss der Insel sitzt immer in der **tiefsten Stufe** (Q60, 2026-10-04); nur sein Sieg macht den Weg zur nächsten Insel frei. Jede höhere Stufe hat den Endboss ihrer Tiefe als **freiwilligen** Kampf um Gold und Material (🧑 2026-12-24, B-1419, `bosse.md` § 1). Welcher Endboss, wählt die Insel (`endBoss`, `welten.md` § 2); sein Bau liegt in jedem Biom (`bosse.md` § 1, B-981). Boss-Werte und Verhalten legt Regelwerk III fest (`bosse.md`).
- **Ziel der Kampagne (Standard):** Der **Endboss der letzten Insel** wird besiegt. In der ersten Ausbaustufe (1 Insel) ist das bis W2 der Endboss der Mine, danach der Kristallhöhle (Q60, 2026-10-04).
- **Siegvarianten:** Das Ziel ist eine **Raum-Option** (siehe 5), **eine Variante je Raum**; Minibosse gibt es immer. Varianten:

| Variante | Sieg, wenn … | Startwert |
|---|---|---|
| Endboss (Standard) | der Endboss besiegt ist | – |
| Gold sammeln | die Spieler zusammen N Gold eingesammelt haben (Summe aller eingesammelten Münzen) | N = 1000 |
| Tage überleben | N Tage vergangen sind, ohne Spielende | N = 20 |
| Alles abbauen | alle **endlichen** Ressourcenobjekte (Bäume, Felsen, Erz im Level) der Insel abgebaut sind (Adern und Plantagen zählen nicht) | – |
| Alles ausbauen | alle Bauplätze aller Stufen der Insel gebaut sind | – |

Annahme (🧑 hat nicht gesondert bestätigt): Eine Variante gilt je Insel; das Erfüllen schaltet bei mehreren Inseln den Inselwechsel frei, der letzte Sieg ist der Kampagnensieg.

**Zielkorridore** (Insel 1, Normal, 2 Spieler, Bot „sparsam“, je 100 Seeds): Die Höhle wird vor Tag 6 erreicht in ≥ 80 %; der Miniboss je Stufe ist besiegt bis Tag 8 (Wald) in 60–85 %; der Endboss ist besiegt bis Tag 25 in 30–55 %.

## 4. Niederlage

**Geändert 🧑 2026-11-15 (B-926, `kampf.md` § 6):** Die Niederlage ist der **Kronenraub** (ein Gegner trägt die Krone eines Monarchen ins Portal, Game Over in jedem Grad). Der **Burgfall** bleibt als **Schaden ohne Spielende**; der Modus „Komplett verloren“ gilt für ihn nicht mehr (Ist-Stand im Code: `engine/sim/island_defeat.go`, Umbau B-931).

Fällt die **Burg einer Stufe**, wirkt der **Niederlage-Modus** des Raums (Raum-Option, Standard nach Schwierigkeitsgrad, einzeln änderbar):

| Modus | Wirkung |
|---|---|
| **Gold/Material-Verlust** | Gold je Spieler und Material der Insel je −50 %; Bauten und Bürger bleiben. Die Burg steht sofort wieder. |
| **Stufenverlust** | Hub der gefallenen Stufe wird zurückgesetzt (alle Bauplätze unbezahlt, alle Bürger weg außer Landstreichern, Material der Insel −50 %); Spieler dieser Stufe verlieren 50 % ihres Golds. Die Burg steht sofort wieder. |
| **Komplett verloren** | Game Over: der Raum endet, der Spielstand bleibt wie zuletzt gespeichert. **Nur noch Ist-Stand; entfällt für den Burgfall mit B-931, Game Over gibt es nur durch Kronenraub.** |

**Meldung in jeder Ebene** (B-1435, native Regel): Fällt eine Burg, erfährt es jeder König im selben Takt in seiner Ebene, auch wenn in der gefallenen niemand steht: ein Satz mit dem Namen der Ebene und dem Verlust, dazu einmal der Warnton. Beispiel, beide Könige in der Höhle: „Die Burg im Wald ist gefallen: halbes Gold, halber Vorrat“. Der Satz nennt nur, was dieser König wirklich verliert: „Gebäude, Truppen“ nur beim Stufenverlust, „halbes Gold“ nur, wenn sein Beutel betroffen und nicht leer ist, „halber Vorrat“ nur, wenn Material da war, sonst „nichts verloren“ (etwa in einer geschützten Nacht). Das Ereignis `castleFallen` trägt dafür `depth`, `biome`, `name`, `gold`, `stock` und `hub`; die Meldung in den anderen Ebenen trägt zusätzlich `far` und zählt in keiner Messung als eigener Burgfall.

Standard je Grad: **Dev und Leicht: Gold/Material-Verlust · Normal und Hart: Stufenverlust · Ultra: Komplett verloren** (**entschieden 🧑 2026-11-15:** Ultra = Stufenverlust beim Burgfall; Kronenraub ist in jedem Grad Game Over, `kampf.md` § 6).
**Monarch:** Er stirbt nicht (kein Tod, kein Respawn); Treffer kosten Gold, ohne Gold fällt die Krone (`kampf.md` § 5). Daten: neu `data/difficulty.json` (SIM legt Feld an); `engine/sim/world.go` › `castleFallen` ist der Ist-Stand von „Stufenverlust“. Zielkorridore: siehe `wirtschaft.md` § 4 (Burg hält Nacht 1–5).

## 5. Raum-Optionen

Beim Anlegen eines Raums (und im Dev-Mode im Debug-Panel) lassen sich einstellen; Standard nach Schwierigkeitsgrad, jede Option einzeln überschreibbar (Grad wirkt ab der nächsten Welle):

1. **Schwierigkeitsgrad** (Dev, Leicht, Normal, Hart, Ultra; `wirtschaft.md` § 4),
2. **Ziel** (Siegvariante, § 3),
3. **Niederlage-Modus** (§ 4, gilt für den Burgfall).

Die **Kampfvariante** (`groups` Standard oder `general`) ist keine Raum-Option, sondern ein Feld der Welt (`welten.md` § 2, `kampf.md` § 3).

Die Optionen stehen im Spielstand. **Dev** ist nur im Dev-Mode wählbar.

## 6. Steuerung

Die Taste X ist der Schlag des Monarchen (R3.2); Skill-Slots LB, RB, LT, D-Pad hoch, Skill-Menü D-Pad runter (`monarch.md` § 4). **Das Skill-Menü liegt nicht auf View**, weil View + Menu gemeinsam „zurück zur Landingpage“ ist.

## 7. Offen und Annahmen

- **Material:** entschieden in B-108 (je Insel, siehe § 1).
- **Anzahl n der Inseln** und die Werte k je Ebene sind offen (Daten, mit Insel 1 und den Messläufen von B-099); die Variante „Ebenen“ kommt später als eigenes Ticket. Weitere Inseln entstehen als Welt-Dateien unter `data/worlds/` (Format, Prüfung und Spielstand-Verweis: [`welten.md`](welten.md), WZ18.1); die Standard-Welt `data/worlds/standard.json` hat weiter nur Insel 1.
- **Kosten und Belastung:** Der Umbau von „Welt = Stufe“ zu „Level = Insel mit n Stufen“ ist groß (`engine/sim`, `engine/room`, Protokoll, Client-Kameras je Spieler). R1.4 legt dafür Tickets an; SP11 (Pi 3) und B-099 messen die Last mit allen Stufen aktiv.
- **Vollmond und weitere Events** sind in R4.3 beschlossen (`bosse.md` § 2).
- Annahme: Da das Material der Insel gehört (B-108), trifft die Halbierung bei Niederlage den Insel-Vorrat; ob sie nur den Anteil der gefallenen Stufe treffen soll, ist nicht besprochen (SIM-Ticket B-102 klärt es mit 🧑).
- Annahmen ohne gesonderte Bestätigung: Aggressionspool unverändert; ein Spieler wechselt die Stufe einzeln (Aktionstaste an der Treppe, B-1385); Siegvarianten gelten je Insel.

## 8. Hub-Ausbau in Ausbauschritten und Material-Tor

Vorentschieden autonom von Claude am 2026-10-25 (GEB17.2, B-592), Bestätigung durch 🧑 offen in B-623. Ergänzt
[`materialien-gebaeude.md`](materialien-gebaeude.md) § 2: Die fünf Hub-Stufen und alles, was an ihnen hängt (Gebäude,
Mauerlinien, Tor), bleiben; nur der Weg von einer Hub-Stufe zur nächsten wird feiner.

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| Der Ausbau auf die nächste Hub-Stufe läuft in **3 Ausbauschritten** (`hubStep` 1–3). Jeder Schritt wird an der Burg bezahlt (Gold, dann Material aus dem Insel-Vorrat) und von einem Bauern gebaut wie bisher der ganze Ausbau; **erst Schritt 3 hebt die Hub-Stufe**. Schritte 1 und 2 schalten nichts frei, die Burg zeigt je Schritt eine eigene Ansicht (B-590). | Der Hub wächst sichtbar öfter, ohne die Freischaltungen der fünf Hub-Stufen zu ändern. | `data/hub.json` › `levels[].steps` | – |
| **Kosten:** Die bisherigen Kosten und Bauzeiten je Hub-Stufe (§ 2 der Materialregeln) verteilen sich etwa **25/25/50 %** auf die Schritte (Startwerte ohne Balancing). Schritte 1 und 2 kosten Gold und das Material der neuen Hub-Stufe. | Gleicher Gesamtpreis, damit das bisherige Balancing gilt; Balancing in einem eigenen Sprint. | `levels[].steps[].cost`, `buildSeconds` | wie § 2 der Materialregeln |
| **Material-Tor:** Schritt 3 braucht zusätzlich **20 Material der neuen Hub-Stufe selbst** (Hub-Stufe 2 Stein, 3 Kupfer, 4 Eisen; B-631, 🧑 2026-10-25, ersetzt das Material der übernächsten Hub-Stufe aus GEB17). Ist das Gold bezahlt und fehlt nur noch der Tor-Anteil im Vorrat, wartet der Ausbau mit dem Wartegrund **„Material der nächsten Insel“** (`hubUpgrade.state` = `waitingNextIsland`); fehlt mehr, bleibt der Wartegrund „Material fehlt“. | Der Hub-Fortschritt zieht die Spieler in die Tiefe (das Material von Hub-Stufe n liegt ab Tiefe n−1), verlangt aber kein Material, das auf der Stufe des neuen Hubs noch gar nicht abbaubar ist; der Bau läuft durchgängig (B-631). | `levels[].steps[].gate` | – |
| Der Ausbau auf Hub-Stufe 5 hat **kein Tor**. | Startwert (B-631); der Kristall der Stufe 5 ist schon der teuerste Ausbau. | – | – |
| Der laufende Schritt steht im Spielstand (`hubStep`, fehlt = 1); alte Spielstände beginnen bei Schritt 1. | Keine Rücksicht auf alte Spielstände (bis auf Widerruf). | `engine/sim/save.go` | – |

Startwerte (Gold + Material, Bauzeit; Tor nur in Schritt 3):

| Ausbau auf Hub-Stufe | Schritt 1 | Schritt 2 | Schritt 3 | Material-Tor (Schritt 3) |
|---|---|---|---|---|
| 2 | 25 Stein + 4 Gold, 5 s | 25 Stein + 4 Gold, 5 s | 50 Stein + 6 Gold, 10 s | 20 Stein |
| 3 | 40 Kupfer + 6 Gold, 8 s | 35 Kupfer + 6 Gold, 7 s | 75 Kupfer + 10 Gold, 15 s | 20 Kupfer |
| 4 | 50 Eisen + 10 Gold, 10 s | 50 Eisen + 10 Gold, 10 s | 100 Eisen + 15 Gold, 20 s | 20 Eisen |
| 5 | 65 Kristall + 15 Gold, 13 s | 60 Kristall + 15 Gold, 12 s | 125 Kristall + 25 Gold, 25 s | – |

Beispiel: Hub-Stufe 1, Schritt 3 → der Ausbau auf Hub-Stufe 2 braucht 50 + 20 Stein, kein Kupfer; sind die 50 Stein
des Schritts da und fehlen nur die 20 Stein des Tors, steht an der Burg „Material der nächsten Insel“ (B-631).

## Anfang einer Insel (B-1469)

Eine frische Insel (neues Spiel oder nach der Überfahrt) hat keine Burg. An ihrer Stelle steht ein Bauschild für 3 Gold, rechts liegt das Startgold als Haufen, links der Holzvorrat als Stapel, drei Landstreicher warten. Vor der Gründung gibt es keine anderen Bauplätze und keine Wellen. Jeder Haufen-Besuch gibt dem Monarchen Münze um Münze, so viel wie liegt und in den Beutel passt (B-1495). Nach der Gründung liegen vor der Burg so viele Hämmer, wie die Welten-Datei sagt (ohne Angabe keine; dann liegt das Holz für den ersten gleich im Vorrat); Handwerker tragen Holz ins Lager und Gold als Münzen vor die Burg.
