# Regelwerk: Kampf (Angriff, Portale, Krone)

Beschlossen von 🧑 im Interview am 2026-11-15 (Kampfsystem nach Kingdom Two Crowns; Spec: B-926, Umsetzung B-927 bis B-934, Projekt KSY, Sprints KS1 bis KS5; Rahmen: [`monarch.md`](monarch.md), [`buerger.md`](buerger.md), [`gegner.md`](gegner.md), [`bosse.md`](bosse.md), [`stufen.md`](stufen.md), [`welten.md`](welten.md)).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. **Alle Werte sind Platzhalter** (Startwerte „vorläufig“, `provisional`); das Feintuning folgt mit dem Balancing (B-099), solange es gesperrt ist, ohne Läufe. Jede Regel gilt für 2+ Spieler. Neue Begriffe stehen im [Glossar](../glossar.md) (Krone, Kronenraub, Portal-HP, Gruppe, Gruppenführer, Angriffs-Auslöser, Banner, Sichere Stufe, Kampfvariante).
Wo diese Datei einer älteren Regel widerspricht, gilt diese Datei; die anderen Regeldateien verweisen hierher.

## 1. Grundsatz

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Kein Tod, keine Lebenspunkte beim Monarchen.** Kämpfer verlieren bei Treffern die Waffe und werden Bürger (§ 4), der Monarch zahlt Treffer mit Gold und verliert zuletzt die Krone (§ 5). Spielende gibt es nur durch **Kronenraub** (§ 6). | Wie im Vorbild: Verlust hat Gewicht und lässt sich zurückholen. | – | – |
| **Aktiver Angriff statt reiner Verteidigung.** Truppen rücken aus und zerstören die **Portale** (§ 2); wie, bestimmt die **Kampfvariante** der Welt (§ 3). | Die Spieler entscheiden, wann sie angreifen; ohne Portale endet der Druck einer Stufe dauerhaft. | `data/worlds/*.json` › `combat` | – |

## 2. Portale

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Portale haben HP**, je Tiefe der Stufe ein Wert (Startwerte, vorläufig: Tiefe 0 = 500, 1 = 800, 2 = 1200, 3 = 1800, 4 = 2500). Heute sind Portale nur X-Koordinaten (`engine/sim/types.go`). | Ein Portal ist ein Ziel; tiefere Stufen verlangen mehr Einsatz. | `data/biomes/<biom>.json` › `portals.hp` (neben `portals.count`) | Zeit bis zum ersten zerstörten Portal je Stufe (Kennzahl fehlt, B-099) |
| **Nur ausrückende Truppen beschädigen ein Portal** (Gruppen im Angriff, Trupp hinter dem Banner). Gegner, Türme, Mauern, Bogenschützen auf Posten und Skills des Monarchen richten dort keinen Schaden an (Monarch-Schlag: Annahme, ungeprüft, siehe § 9). | Das Portal fällt nur durch aktiven Angriff, nie nebenbei. | – | – |
| **Verteidiger-Wellen:** Solange Truppen ein Portal angreifen, spawnt es **laufend** Gegner in Wellen (Takt und Menge je Tiefe, Startwerte vorläufig: alle 20 s je 4 Gegner in Tiefe 0, steigend). Das ist zusätzlich zur normalen Nachtwelle bzw. zum Aggressionspool. | Ein Angriff darf nicht gratis sein; das Portal wehrt sich. | `data/biomes/<biom>.json` › `portals.defense` (`intervalSeconds`, `size`) | – |
| **Zerstörtes Portal:** Es spawnt nichts mehr und ist dauerhaft weg (im Spielstand). Gegner fliehen zum nächsten noch stehenden Portal der Stufe (sonst bleiben sie bis zum Tod). | Fortschritt bleibt erhalten. | Spielstand (`SAVE_VERSION`, Sperre spielstand) | – |
| **Sichere Stufe:** Sind **alle Portale einer Stufe** zerstört, ist die Stufe **dauerhaft sicher**, auch nach dem Laden: keine Wellen mehr (weder Nacht noch Aggressionspool), der **Miniboss entfällt** (er kommt mit einer Welle, `bosse.md` § 1); wer das **letzte Portal** zerstört, erhält seinen **Skill-Punkt**. Der **Endboss im Bau** bleibt angreifbar, damit der Inselwechsel möglich bleibt. In einer sicheren Stufe gibt es **keinen Raub** (§ 5, § 6). | Wer alle Portale zerstört, hat die Stufe gewonnen; der Endboss bleibt der Meilenstein der Insel. | Spielstand je Stufe | – |

## 3. Kampfvariante je Welt (`combat.mode`)

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Variante je Welt:** `groups` (**Standard**) oder `general`. Fehlt das Feld, gilt `groups`. In `groups` stehen Horn **und** Banner nebeneinander (§ 3.5, NW10.1). Zusätzlich `combat.groupSize` (Standard 5, nur `groups`). Das Feld ist ein optionales Feld der Welt-Datei (`welten.md` § 2). | Jede Welt kann anders spielen; der Standard bleibt einfach. | `data/worlds/<id>.json` › `combat` `{mode, groupSize}` | – |

### 3.1 Variante `groups` (Standard)

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Schild an der Burg:** Erst ab **Hub-Stufe 2** (`combat.shieldMinHubLevel`; darunter keine Zahlstelle und kein Gestell) verkauft ein Zahlziel an der Burg höchstens `combat.shieldStackMax` (5) gebaute, noch nicht abgeholte Schilde, die als Stapel auf einem Gestell neben der Burg liegen (KS7, B-942); es verkauft ein Schild für **10 Gold** (Startwert). Ein **Soldat** (Krieger, auch Elite), der sich das Schild holt, wird **Gruppenführer**. Bogenschützen und Bürger werden nie Führer. | Der Spieler baut Gruppen gezielt auf, mit Gold als Preis. | `data/economy.json` › `combat.shieldCost` | – |
| **Gruppe** = Gruppenführer + **5 Soldaten** (`combat.groupSize` je Welt). Die Soldaten stammen aus den Kriegern des Hubs und zählen weiter zum Truppen-Limit (`buerger.md` § 3). | Kleine, überschaubare Trupps. | `data/worlds/<id>.json` › `combat.groupSize` | – |
| **Angriffs-Auslöser:** Links und rechts steht je ein Auslöser als Horn auf einem Pfahl **außerhalb (vor) dem äußersten Tor** (`outerWall`, Abstand `combat.gateOutUnits`; Bauplätze näher als `combat.spotClearUnits` schieben ihn nach außen, KS7, B-941); ihn zu bezahlen kostet **2 Gold** (Startwert) und schickt **alle Gruppen** zum Angriff, zum nächsten Portal oder zu Gegnern auf dem Weg (Richtung = Seite des Auslösers, Annahme, ungeprüft). | Ein Knopf für den Angriff, wie im Vorbild. | `data/economy.json` › `combat.triggerCost` | – |
| **Kampf:** Die Gruppe kämpft, bis das Portal zerstört oder die Gruppe aufgerieben ist oder das Horn sie zurückruft (§ 3.5). Danach oder ohne Ziel **kehrt sie ans Tor zurück**. **Nur Soldaten** rücken aus; Bogenschützen bleiben an Mauer und Turm. | Die Verteidigung bleibt stehen, während die Soldaten angreifen. | – | – |
| **Schilde lassen sich nicht aufsammeln.** Der Führer verliert sein Schild **erst als Letzter seiner Gruppe**; dann ist er Bürger wie jeder getroffene Kämpfer (§ 4). | Der Verlust des Führers beendet die Gruppe. | – | – |

### 3.2 Variante `general`

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Banner:** Jeder Monarch hat **ein Banner**, das an **jedem Tor** zur Verfügung steht (am äußersten Tor je Seite, wenn es zurückgestellt ist). Der Monarch nimmt es auf; ihm folgt **genau ein Trupp** aus **bis zu 5 Soldaten und 5 Bogenschützen** (Startwerte), der Rest bleibt auf Posten. Je Monarch ein Banner, also ein Trupp je Monarch. | Der Monarch führt selbst, wie ein General. | `data/economy.json` › `combat.troopSoldiers`, `combat.troopArchers` | – |
| **Zurückstellen:** Geht der Monarch **hinter das äußerste Tor** zurück, wird das Banner dort wieder aufgestellt, der Trupp kehrt zurück. | Der Angriff endet, wo der General ihn beendet. | – | – |
| **Nachbesetzung:** Fällt ein Kämpfer des Trupps, ersetzt ihn ein neuer, der **vom letzten Tor** losgeht (vermutet: äußerstes Tor der Seite), solange Truppen da sind. | Der Trupp hält seine Stärke ohne Zutun. | – | – |
| **Mit Banner darf der Monarch bauen und zahlen** (Default, nicht gesondert bestätigt). | Kein Sperrzustand. | – | – |

### 3.3 Standplätze: Wer steht, steht allein (B-1396)

Ansage 🧑 vom 2026-12-24, nur native Regeln. Laufen darf jeder an jedem vorbei; niemand hält einen Laufenden auf.

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Eigener Platz:** Zwei eigene Leute, die stehen, haben mindestens **0,9 Units** Abstand, dazu bis zu **0,5 Units** Streuung, die je Figur feststeht (aus Seed und Figur). Das gilt für Kämpfer, Handwerker, Bürger und Landstreicher, in jeder Ebene und für jeden Monarchen. Auf Türmen gelten die festen Plätze. | Viele Leute sehen aus wie ein Trupp, nicht wie eine Figur. | `rust/crates/k3c-sim/src/unit/spot.rs` › `GAP`, `LOOSE` | – |
| **Reihe am Posten:** Die Krieger beginnen 1 Unit hinter der äußersten Mauer ihrer Seite, die Schützen 2 Units dahinter. Die Reihe wächst **nach innen**, nie vor die Mauer (Ausnahme: Gegenfeuer), notfalls über die Burg hinaus bis zur anderen Mauer. Bauplätze bleiben in der Reihe frei. Erst wenn der ganze Hof voll ist, stehen sie enger. | Wird die Truppe größer, wird die Reihe breiter statt dichter. | – | – |
| **Kampfkraft bleibt:** Wer seinen Platz in der Reihe erreicht hat, kämpft, als stünde er an ihrer **Front**. Reichweite und Schaden sind dieselben wie zuvor, auch für den Letzten der Reihe. Getroffen wird jeder dort, wo er steht. | Eine breite Reihe darf die Truppe nicht schwächen. | – | – |
| **Kein Zittern, kein Platztausch:** Ein Platz bleibt, solange sein Zweck bleibt. Fällt jemand, rückt niemand nach; die Lücke füllt der Nächste, der kommt. Wandert die Mauer, das Ziel oder der Monarch, zieht die Reihe geschlossen mit. | Wer steht, bleibt stehen. | – | – |
| **Trupp und Gefolge:** Vor dem Portal stehen die Führer vorn, ihre Soldaten dahinter. Beim Monarchen mit Banner (Trupp oder Gefolge) beginnt die Reihe neben dem Pferd, Soldaten vor ihm, Schützen hinter ihm. Nimmt er das Banner am vollen Tor auf, sammeln sie sich um ihn, wo Platz ist, und schließen auf, sobald er losreitet. | Der Trupp ist im Feld einzeln zu erkennen. | – | – |
| **Geleit:** Am Endboss und auf dem Weg dorthin stehen die Kämpfer ebenso nebeneinander. Die Wache behält ihren Platz am Posten, das Gefolge eines fernen Monarchen seinen Platz bei ihm (`bosse.md` § 1). | – | – | – |
| **Zielwahl** (B-1398): Krieger und Schützen greifen in ihrer Reichweite zuerst an, wer eine **Krone** trägt, dann Träger von **Ausrüstung oder Gold**, dann den Nächsten. Besiegte und gerade unverwundbare Gegner wählt niemand. Schützen lassen aus, wen die Pfeile in der Luft schon besiegen; bleibt keiner übrig, schießen sie auf den Nächsten. Niemand läuft für ein Ziel weiter als bisher. | Beute kommt zurück, kein Pfeil ist verschwendet. | – | – |
| **Gegenfeuer** (B-1398): Beschießt ein Fernkämpfer die Mauer von weiter weg, als die Schützen vom Posten reichen, treten sie vor: die ersten zwei bis **2,4 Units** vor die Mauer, die übrigen rücken dahinter auf. Alle wirken **1 Unit** vor der Mauer. Steht ein Nahkämpfer näher als **8 Units** vor der Mauer, bleiben sie drinnen oder kehren um. Sonst gehen sie zurück, wenn der Fernkämpfer weg oder **2 Units** außerhalb dieses Bereichs ist. Turmschützen, Gruppen und Gefolge treten nicht vor. | Goblin-Bogenschützen stehen 10,7 Units vor der Mauer und blieben bisher unbehelligt. | `data/economy.json` › `folk.sallyUnits`, `sallyFrontUnits`, `sallySafeUnits`, `sallyHoldUnits` (vorläufig) | – |
| **Hinterhalt** (nur Sengoku, B-1431): Nachts sucht sich jeder Ninja das nächste freie **Versteck**, einen Baum oder Busch **3 bis 20 Units** vor der äußersten Mauer seiner Seite, je Versteck nur einer. Er geht nur los, wenn auf dem Weg kein Gegner ist, und verschwindet erst, wenn im Umkreis von **3 Units** keiner steht. Im Versteck wählt ihn kein Gegner als Ziel; Flächenschläge treffen ihn trotzdem. Ist ein Gegner an ihm **vorbei** und in Reichweite, schlägt er von hinten zu: Der erste Schlag macht den **dreifachen** Schaden und verrät ihn. Danach nimmt er das nächste andere freie Versteck und wehrt sich unterwegs wie ein Krieger. Fällt der Baum, sucht er ein neues. Ohne Versteck, ohne Mauer, unter **50 %** LP, am Tag, im Gefolge und beim Geleit steht er bei den Kriegern. | Wald vor der Mauer bekommt einen Nutzen; wer rodet, nimmt den Ninjas die Verstecke. | `data/troops.json` › `ninja.ambush` (vorläufig), `rust/crates/k3c-sim/src/unit/ninja.rs` | – |
| **Deckung** (B-1398): Wird ein Flächenschlag angekündigt (`bosse.md` § 1.2), läuft jeder Kämpfer am Boden, der in der Fläche oder bis **0,5 Units** daneben steht, mit **1,5-fachem** Tempo zum näheren Rand hinaus auf einen freien Platz dahinter und danach auf seinen Platz zurück; dort steht niemand auf einem anderen. Niemand läuft dafür aus dem Hof vor die Mauer oder in Lava; gibt es keinen Ausweg, kämpft er weiter. Wer unterwegs ist, wartet vor der Fläche. Wer in 0,7 s nicht herauskommt, wird getroffen. | Die Warnung nützt auch den eigenen Leuten, der Schlag bleibt gefährlich. | `data/economy.json` › `folk.coverMarginUnits`, `folk.coverSpeed` (vorläufig) | – |
| **Rast am Heilplatz** (B-1398): Ohne Gefahr und ohne Feind in Hörweite gehen freie Kämpfer mit weniger als **50 %** ihrer LP zum gebauten Heilplatz ihrer Ebene und bleiben, bis sie gesund sind. Je Seite ruht höchstens **ein Drittel** der Kämpfer, mindestens einer, zuerst die am stärksten Verletzten. Kommt Gefahr auf, kehren alle sofort zurück. Turmschützen, Gruppen, Gefolge und wer zum Endboss zieht, ruhen nicht. | Die Verteidigung erholt sich, ohne dass die Mauer leer steht. | `data/economy.json` › `folk.restBelow`, `folk.restShare` (vorläufig) | – |
| **Arbeit am selben Ort** (Ader, Bauplatz, Reparatur, Regal, Treppe): Der Erste steht genau dort, die anderen daneben, höchstens 3 Units entfernt. Sie arbeiten so schnell wie zuvor. Auch Schutzplätze an der Burg, Bummeln und Warten haben eigene Plätze. | Auch Bürger stehen nie aufeinander. | – | – |
| **Lava und Flut:** Dort bekommt niemand einen Platz; die Reihe überspringt den Streifen. | Niemand verbrennt, weil die Reihe breiter wird. | – | – |
| **Laden:** Jeder steht nach dem Laden dort, wo er beim Speichern stand, auch hinter der Lücke eines Gefallenen; erst eine Lücke über 6 Units füllen die Hinteren auf. Der Spielstand hat dafür kein neues Feld. | – | – | – |
| **Cheat „Armee“:** Gesetzte Kämpfer verteilen sich auf beide Seiten, je Art auf die schwächere, wie frisch Ausgebildete. | Sonst stünde die ganze Armee an einer Mauer. | – | – |

### 3.4 Weg zum Endboss (B-1397)

Ansage 🧑 vom 2026-12-24, nur native Regeln.

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Kämpfen auf dem Weg:** Kommt auf dem Weg zum Endboss ein Gegner in die eigene Reichweite, bleibt der Kämpfer stehen und kämpft, bis dort keiner mehr steht; dann geht er weiter. Schützen halten in ihrer Reichweite, Krieger in der ihren. Wer dahinter kommt, schließt zur Reihe auf und kämpft mit. | Der Trupp kämpft sich durch, statt vorbeizulaufen. | – | – |
| **Niemand läuft hinterher:** Verlässt der Gegner die Reichweite oder flieht er, geht es weiter zum Boss. Gegner außerhalb der Reichweite, auch Flieger und andere Bosse, halten niemanden auf. | Das Ziel bleibt der Boss. | – | – |
| **Portal am Weg:** Kommt laufend Nachschub, hält der Trupp die Stellung und rückt in jeder Lücke vor. | – | – | – |
| **Am Boss** kämpfen alle wie bisher: Ist er in Reichweite oder der Platz bei ihm erreicht, hält kein anderer Gegner sie mehr auf. In der Lava bleibt niemand stehen. | – | – | – |

### 3.5 „Mir nach!“ und „Zum Rückzug blasen“ (B-1398)

Auswahl 🧑 vom 2026-12-24, nur native Regeln und Variante `groups`. Alle Werte vorläufig, `data/economy.json` › `folk`.

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Banner neben dem Horn:** An jedem äußersten Tor steht **4,5 Units** weiter außen als das Horn ein Banner; Bauplätzen weicht es aus. Es kostet **1 Gold** und lässt sich nehmen, wenn der Monarch noch keines trägt und die Seite einen freien Kämpfer hat. Ein näherer Bauplatz wird vor dem Banner bezahlt; das Horn geht Bauplätzen weiter vor. | Der Monarch führt selbst, ohne auf Gruppen zu verzichten. | `folk.bannerOffsetUnits`, `combat.bannerCost` | – |
| **Gefolge:** Dem Monarchen folgen bis zu 5 Krieger und 5 Schützen, die gerade frei sind, je Monarch ein eigenes Gefolge. Gruppen und Schildholer bleiben, wo sie sind; Schützen am Boden kommen vor denen auf dem Turm. | Beide Monarchen können gleichzeitig führen. | `combat.troopSoldiers`, `combat.troopArchers` | – |
| **Ausrücken:** Ausgerückt ist er erst **6 Units** jenseits des Banners; bis dahin füllt sich das Gefolge auf, und in einer Stufe mit gebauter Treppe darf er mit ihm in den Hof. Danach rückt niemand nach, ebenso in einer Ebene ohne Tor: Dort bleiben Wachen bei den Bergleuten. | Niemand läuft einzeln hinterher. | `folk.bannerOutUnits` | – |
| **Entlassen:** Reitet der Monarch hinter das äußerste Tor seiner Seite, ist das Banner zurückgestellt, in einer Stufe ohne gebaute Treppe auch vor dem Ausrücken (B-1453); Reitet er vor dem Ausrücken durch das andere Tor, wechselt die Seite mit ihm; ebenso beim Verlust der Krone. Eine zerstörte Mauer entlässt niemanden. | – | – | – |
| **Rückruf:** Ist eine Gruppe der Seite unterwegs, ruft das Horn **alle** Gruppen dieser Seite zurück, sonst schickt es sie los. Der Preis ist derselbe. Nach jedem Signal bleibt das Horn dieser Seite **5 s** gesperrt, für Rückruf wie Angriff; auch wer die Taste weiter hält, zahlt danach neu. | Ein verlorener Angriff lässt sich abbrechen. | `folk.recallSeconds`, `combat.triggerCost` | – |
| **Hinweis am Horn:** Hält der Monarch am Horn, nennt die Zeile über dem Fluss den **ersten fehlenden Schritt**: Hub-Stufe für Schilde, Schild noch unterwegs, freier Krieger, Schild kaufen, Gruppen schon draußen, kein Ziel, zu wenig Gold. Fehlt nichts, stehen dort Taste und voller Preis. Es zählen nur Krieger dieser Seite. Der fehlende Schritt steht immer da, auch wenn Mauer oder Turm näher liegen (B-1243); nur der Gold-Hinweis weicht einem näheren bezahlbaren Bauplatz. | Man sieht, warum das Horn nicht reagiert. | – | – |
| **Treppe und Endboss:** Nimmt der Monarch die Treppe, kommt mit, wer höchstens **15 Units** von ihr entfernt ist; die übrigen werden frei. Drüben gilt er als noch nicht ausgerückt. Horn-Gruppen und das Gefolge des anderen Monarchen bleiben in ihrer Ebene. Zum Endboss zieht das Gefolge mit ihm, nicht vor ihm (`bosse.md` § 1). | Wer führt, führt auch unter Tage. | `folk.stairsUnits` | – |
| **Nachschub:** Eine Gruppe füllt sich nur am Tor auf, nicht unterwegs. | Neue sammeln sich am Tor. | – | – |

## 4. Kämpfer und Bürger

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Getroffene Kämpfer verlieren die Waffe und werden Bürger (Bauer)**; die Waffe fällt als Drop (Elite-Waffen mit ihrer Stufe, `buerger.md` § 3). Das gilt auch für den Gruppenführer (Schild fällt weg, nicht als Drop) und für Berufe mit Werkzeug. | Wie bisher die erste Stufe der Verlust-Kaskade, nun die einzige. | `engine/sim/unit_warrior.go` (SIM) | Verluste je Welle: Median höchstens 25 % der Kämpfer (`buerger.md` § 3, B-099) |
| **Keine Kaskade bis zum Landstreicher:** Ein Treffer macht nie einen Landstreicher. Ein **getroffener Bürger** (ohne Waffe) **flieht zur Burg**, ohne Statusverlust, 1,25-mal so schnell wie sonst (🧑 2026-12-24, B-1420, `buerger.md` § 3); seine Münze bleibt bei ihm. **Landstreicher werden weiter nicht angegriffen.** | Der Bürger bleibt rekrutiert; nichts geht dauerhaft verloren. | – | – |
| **Bürger holen das nächste Werkzeug oder die nächste Waffe** (Händler bzw. Werkstatt, oder fallen gelassen am Boden), **nur wenn kein Gegner innerhalb von 8 Units** ist (war einer so nah, erst wieder ab 10 Units, `buerger.md` § 3); sonst wartet er. Das ersetzt für diesen Fall die globale Nacht-Gefahr (`isDangerous`). Bei gleicher Distanz zählt der Boden vor dem Händler. Das Truppen-Limit prüft weiter beim Waffe-Holen (`buerger.md` § 3). | Wer entwaffnet ist, rüstet sich neu, aber nicht mitten im Kampf. | `data/troops.json` › `peasant.fetchEnemyDistance` (8 Units) | – |

## 5. Monarch: Gold statt HP, Krone

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Keine HP.** Jeder Treffer kostet **1 Münze** (Startwert); sie fliegt **sichtbar aus dem Sack** und fällt als Münze auf den Boden, **aufsammelbar** für alle. Der Geldsack ist der Puffer, im HUD ist das Gold die Lebensanzeige (B-934). | Der Treffer kostet Gold statt Leben. | `data/monarch.json` › `hitCoins` (löst `base.hp` und die Verteidigung ab) | – |
| **Gegner können dieses Gold rauben** (wie der Dieb, `stealsGold`) und **ins Portal tragen**; dort ist es verloren. **Nur wenn die Stufe noch Portale hat;** sonst lassen sie es fallen. Wird der Träger getötet, fällt das Gold. | Verlorenes Gold lässt sich zurückholen. | `engine/sim/` (SIM) | – |
| **Ohne Gold fällt die Krone:** Trifft ein Gegner den Monarchen ohne Gold, springt die **Krone in hohem Bogen nach hinten** (vom Gegner weg). **Eine Krone je Monarch.** | Das letzte Pfand; wie im Vorbild. | `data/monarch.json` › `crown` (Flugbahn, Startwerte) | – |
| **Lava** schadet dem Monarchen wie ein Treffer: **1 Münze je Sekunde**, ohne Gold fällt die Krone (🧑 2026-11-15, `stufen.md` § 1). | Gleiche Regel wie Gegnertreffer. | `data/biomes/ironhold.json`, `crystal.json` | – |
| **Ohne Krone** kann der Monarch **nur laufen und eine Krone aufheben**: kein Schlag, keine Skills, kein Bauen oder Zahlen, kein Banner. | Die Krone ist die Handlungsfähigkeit. | – | – |
| **Aufheben:** Der Monarch hebt seine Krone auf. **Ein Mitspieler darf eine fremde Krone aufheben und dem Besitzer zurücktragen.** Es gibt keinen Grabstein, kein Wiederbeleben, keinen Respawn (§ 7). | Koop: Der Mitspieler rettet. | – | Anteil zurückgeholter Kronen an gefallenen (Kennzahl fehlt, B-099) |
| **Gegner heben die Krone auf und tragen sie ins Portal:** das ist **Kronenraub** (§ 6). Wird der Träger vorher getötet, fällt die Krone wieder. **Ohne Portale** in der Stufe gibt es **keinen Raub**: Gegner lassen Krone und Gold fallen. | Der Verlust lässt sich abwenden (wie bei Ausrüstung, `gegner.md` § 4). | – | – |
| **Speichern und Laden:** Eine verlorene Krone liegt nach dem Laden **am Boden**, wo sie beim Speichern war (B-1008). Ist ihr Besitzer noch nicht zurück, bleibt sie liegen: Ein Mitspieler darf sie holen, Gegner rauben sie nicht. | Laden schenkt keine Krone und nimmt keine. | – | – |
| **Ausgang der Flucht ist immer ein stehendes Portal** (B-1425, nur native Regeln): Wer nicht an einem Portal entstanden ist (Beschworene eines Bosses, Dev-Gegner), läuft mit Krone, Gold, Ausrüstung oder ohne Beute zum nächsten Portal; der Bau eines Endbosses ist keines. Geraubt ist erst dort. Ohne Portal fällt die Beute am Ort des Diebs. | Am Bau ist die Krone in Gefahr, aber der Dieb lässt sich noch einholen. | – | – |
| **Skills umgedeutet** (`monarch.md` § 3): **Schild** (Tank, Divine Shield) fängt Treffer ohne Goldverlust ab; **Last Stand** = die **letzte Münze hält einen Treffer länger** (Abklingzeit bleibt). **HP-Skills auf Gold umgedeutet (🧑 2026-11-15):** Thick Skin = jeder n-te Treffer kostet nichts; Regeneration = Gold-Rinnsal tagsüber (Münzen fließen in den Sack, Werte vorläufig); die **Heiler-Linie heilt Truppen statt den Monarchen** (Heal, Group Heal); Resurrection bringt eine gefallene Krone sofort zu ihrem Monarchen zurück (Umdeutung, Details KS3); Divine Shield = Schild fängt mehrere Treffer ab. Weitere Passive: KS3 (B-930). | Die Skills behalten ihren Zweck, ohne HP. | `data/monarch.json` › `skills` | – |

## 6. Niederlage: Kronenraub statt Burgfall

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Kronenraub ist die Niederlage:** Trägt ein Gegner **eine** Krone ins Portal, ist das Spiel **verloren** (Game Over: der Raum endet, der Spielstand bleibt wie zuletzt gespeichert), **in jedem Schwierigkeitsgrad**. Bei 2+ Spielern genügt eine geraubte Krone; jeder König liest es in seiner Ebene (B-1435). | Klares, sichtbares Spielende. | – | Kronenraub je Seed und Grad (Kennzahl fehlt, B-099) |
| **Burgfall bleibt Schaden ohne Spielende:** Fällt die Burg, wirken nur noch **Gold/Material-Verlust** oder **Stufenverlust** (`stufen.md` § 4); der Modus „Komplett verloren“ gilt für den Burgfall nicht mehr. **Ultra: Burgfall = Stufenverlust**, Leicht/Normal: nur Schaden (Gold/Material-Verlust); Kronenraub ist überall Game Over. | Der Hub hat Gewicht, ohne das Spiel zu beenden. | `data/difficulty.json` › `defeat`, `engine/sim/island_defeat.go` | – |

## 7. Entfallene Regeln

Folgende Regeln aus früheren Dateien **entfallen** (je mit Verweis in der jeweiligen Datei): Monarch-HP und Verteidigung, Respawn nach Wartezeit, Grabstein, Wiederbeleben (A halten) samt Ereignissen `revive` und `revived`, Heiler-Skill „Resurrection“, die Verlust-Kaskade bis zum Landstreicher (Bauer lässt Münze fallen), der Burgfall als Spielende.

## 8. Werte (Platzhalter, vorläufig)

| Wert | Startwert | Ziel-Datei |
|---|---|---|
| Portal-HP je Tiefe 0 bis 4 | 500 / 800 / 1200 / 1800 / 2500 | `data/biomes/*.json` › `portals.hp` |
| Verteidiger-Welle je Portal (Takt, Menge) | 20 s, 4 Gegner (Tiefe 0) | `data/biomes/*.json` › `portals.defense` |
| Kampfvariante, Gruppengröße | `groups`, 5 | `data/worlds/*.json` › `combat` |
| Schild (Gruppenführer) | 10 Gold | `data/economy.json` › `combat.shieldCost` |
| Angriffs-Auslöser | 2 Gold | `data/economy.json` › `combat.triggerCost` |
| Trupp hinter dem Banner | 5 Soldaten, 5 Bogenschützen | `data/economy.json` › `combat.troopSoldiers`, `combat.troopArchers` |
| Gegner-Abstand zum Werkzeug-Holen | 8 Units | `data/troops.json` › `peasant.fetchEnemyDistance` |
| Münzen je Treffer auf den Monarchen | 1 | `data/monarch.json` › `hitCoins` |
| Kronen-Flugbahn | offen (Bogen nach hinten) | `data/monarch.json` › `crown` |

## 9. Offen und Annahmen

- **Entschieden 🧑 2026-11-15:** alles in §§ 1 bis 6 außer den hier genannten Annahmen; **Werte** sind Platzhalter (Portal-HP ausdrücklich `provisional`).
- Annahme (ungeprüft): der Schlag des Monarchen und seine Skills beschädigen Portale nicht; Richtung des Auslösers = seine Seite; „vom letzten Tor“ = äußerstes Tor der Seite; Soldaten füllen die Gruppe aus den freien Kriegern des Hubs.
- Annahme (Ralf: bleibt Annahme): Kämpfer behalten die HP-Regel bis zur Entwaffnung. Offen/ungeprüft: ob **jeder** Treffer einen Kämpfer entwaffnet oder die HP-Regel (Rüstung, Heilplatz) bestehen bleibt (Default: HP-Regel bleibt, bei HP 0 fällt die Waffe, `buerger.md` § 3).
- **Entschieden 🧑 2026-11-15 (Nachtrag):** Ultra: Burgfall = Stufenverlust; Kronenraub bleibt in jedem Grad Game Over; Leicht und Normal: Burgfall nur Schaden (Gold/Material-Verlust). Lava: 1 Münze je Sekunde. HP-Skills auf Gold umgedeutet (§ 5). **Sichere Stufe:** Wer das **letzte Portal** einer Stufe zerstört, erhält den **Skill-Punkt des Miniboss**; die **Vollmond-Belohnung** gibt es nur in Stufen mit Portalen.
- Offen: Krone und Banner zugleich (Vorschlag: fällt die Krone, wird das Banner am Tor zurückgestellt); Geste der Übergabe einer fremden Krone; Krone eines Mitspielers während der Träger selbst getroffen wird; Wirkung von Treffern auf den Gruppenführer, solange noch Soldaten der Gruppe stehen (Vorschlag: keine).
- Offen: Tier-Gating-Widerspruch (`game-design.md` 5/10/15 gegen `monarch.md` 2/4/6), nicht Teil von B-926.
- Offen: Boss-Belohnung (Gold, Material) des entfallenden Minibosses und Händler-Überfall in einer sicheren Stufe.
- **Umgesetzt KS3 (B-930, B-931), Auslegungen (ungeprüft, Feintuning B-099):** Ein Schild fängt den Treffer ganz ab (auch den Überschuss). Thick Skin: jeder 4. Treffer gratis. Last Stand: einmalig, nur bei der letzten Münze. Regeneration = Gold-Rinnsal tagsüber (0,2 Münzen/s); Heal, Group Heal, Healing Aura, Holy Ground heilen Truppen. Resurrection setzt nur Kronen zurück, die kein Gegner trägt. Fortified ist eine Truppen-Aura (+3 Verteidigung, Umkreis 4). Ein Mitspieler trägt eine fremde Krone zum Besitzer und setzt sie ihm bei Ankunft auf. In geschützten Nächten gibt es keinen Raub; die Krone eines abwesenden (Free) Monarchen sitzt wieder auf.
- Ereignisse für Portal, Krone und sichere Stufe legen KS2 bis KS4 mit dem Protokoll an (`protocol.md`); Anzeige: B-934.
- **Umgesetzt KS4 (B-932, B-933), Auslegungen (ungeprüft):** Werte stehen in `data/economy.json` › `combat` (nicht `troops.json`: dort ist jeder Schlüssel eine Truppenart). Banner nehmen kostet 1 Gold (`bannerCost`, Annahme; ohne Gold kein Banner). Schild-Zahlziel 4 Units rechts der Burg, Auslöser und Banner 3,5 Units innen vor dem äußersten Tor (`shieldOffsetUnits`, `gateOutUnits`). Der Auslöser nimmt nur Gold, solange eine Gruppe der Seite am Tor steht; das Schild nur, solange ein freier Soldat da ist. Eine Gruppe greift Gegner bis 8 Units voraus (`engageUnits`), sonst das nächste Portal in ihrer Richtung; ohne Ziel kehrt sie ans Tor zurück. Der Führer fällt nicht, solange Soldaten seiner Gruppe stehen. Der Trupp des Banners greift Gegner und Portale bis 8 Units vor dem Monarchen an, sonst folgt er ihm (Soldaten voraus, Schützen dahinter); fällt die Krone, wird das Banner am Tor zurückgestellt. Gruppen und Banner stehen nicht im Spielstand (nach dem Laden stehen alle am Posten). Anzeige: KS5.

## 10. Friedliche Insel und Fest (B-973)

Entschieden 🧑 2026-11-15 (Ideenrunde k3c-07; Defaults vorläufig bestätigt). Engine: SI6.3, Darstellung und Festmusik: B-1002.

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Ab dem Sieg über den Endgegner der Insel (`Island.EndbossDefeated`) enden alle Angriffe auf der Insel.** Der Frieden gilt in **allen Stufen** sofort, auch in Stufen ohne Spieler, bis zum Inselwechsel; auf der **letzten Insel der Welt** bis zum Spielende. Er wird aus `EndbossDefeated` abgeleitet, kein neues Feld im Spielstand; nach Speichern und Laden gilt er weiter. Nach dem Inselwechsel ist die neue Insel nicht friedlich. | Der Sieg fühlt sich endgültig an; das Schiff wird in Ruhe gebaut und beladen (B-967). | Ableitung aus `EndbossDefeated`, keine Daten | – |
| **Was endet:** neue Wellen (Nacht und Verteidiger-Wellen der Portale), der Aggressionspool unter Tage, Nacht-Events mit Gegnern (Vollmond, Blutmond, Händler-Überfall, `bosse.md` § 2), Aussendungen von Portalen und Camps. Es entstehen keine neuen Gegner. | Ohne neue Gegner gibt es keinen Druck. | – | – |
| **Lebende Gegner beim Sieg** brechen ab, greifen nicht mehr an, rauben keine Krone und fliehen zum nächsten Portal oder Inselrand; dort verschwinden sie. Eine **getragene Krone lässt der Gegner vorher fallen** (kein Game Over nach dem Sieg, § 6). | Der Sieg bleibt sauber, ohne späten Kronenraub. | – | – |
| **Was weiterläuft:** Tag und Nacht, Händler-Besuche (ohne Überfall), Wetter, die Arbeit von Bauern und Handwerkern, Bau und Beladen des Schiffs, Wirtschaft. Nur freie Bürger im Hub feiern (Anzeige). **Keine Belohnung durch das Fest.** | Das Fest ist Zustand, kein Preis. | – | – |
| **Fest:** Der Zustand nennt `festival` (wahr vom Sieg bis zur Abfahrt bzw. zum Inselwechsel); das Ereignis `festivalStart` kommt genau **einmal** je Sieg. Je Welt eigener Himmels-Effekt, Bürger jubeln in allen Welten gleich (Darstellung: B-1002). | Anzeige und Musik brauchen einen Zustand. | `docs/protocol.md` (SI6.3) | – |
| **Ausnahmen:** Ziel ohne Endgegner → kein Frieden, kein Fest, Verhalten wie heute. Dev-Aktionen, die Gegner erzeugen, bleiben erlaubt. Zwei Spieler auf verschiedenen Stufen: Frieden gilt in beiden. Der Korridor „Schiff fertig“ bleibt im Wert, `zielkorridore.md` § 6. | Randfälle ohne Regelbruch. | – | – |

**Umgesetzt RU62.12 (B-973, Sim-Teil; Entscheidung 013, nur Rust, `rust/crates/k3c-sim/src/festival/`), Auslegungen (ungeprüft):**
- **Schalter:** Die Regel gilt nur in Welten, deren Welt-Datei `features.festival` nennt (Himmels-Effekt `lanterns` oder `torches`, heute `sengoku` und `nil`); `standard` und `britannien` haben kein Fest. `data/festival.json` trägt `fleeSpeedFactor` (1,2: Tempo der Flucht wie bei Tagesanbruch) und `exitMarginUnits` (0,3: ab dort verschwindet der Gegner).
- **„Ziel ohne Endgegner“** gilt als `options.goal` ungleich `endboss`: dort kein Frieden, kein Fest (die Insel wechselt auch dann über den Endboss-Sieg, nur ohne Frieden).
- **Ableitung:** je Takt aus `Island::endboss_defeated` (kein Feld im Spielstand, `ISLAND_SAVE_VERSION` bleibt 12); `festivalStart` kommt beim Wechsel Kampf → Sieg einmal (Stufe 0, Felder `effect`, `day`), nach dem Laden einer besiegten Insel nicht noch einmal. Der Zustand `festival` (`{"effect": …}`) steht in jeder Stufe, solange das Fest läuft.
- **Was entfällt (`World::peace`):** Nacht-Wellen und Aggressionspool-Wellen (`world/cycle.rs`), Wachen (`spawn_guards`), Verteidiger-Wellen der Portale, Nacht-Events (Vollmond, Blutmond: weder `eventStarted` noch `eventEnded` noch Vollmond-Belohnung; ein vor dem Sieg gemeldetes Event bekommt kein `eventEnded`), Händler-Überfall (der Besuch findet statt). Die Lager der Vagabunden (`camps`) schicken keine Gegner und laufen weiter. Beim Wechsel werden Warteschlange, Gegner-Geschosse und Bodenflächen der Stufen geräumt.
- **Lebende Gegner** (auch Wachen und Bosse) laufen ohne Angriff zum nächsten stehenden Portal, ohne Portal zum näheren Rand (`festival/flee.rs`); Krone, Ausrüstung und geraubtes Gold fallen vorher (`portal::drop_loot`). Tote Gegner rechnet `remove_dead_enemies` wie sonst ab. Dev-Gegner fliehen im Frieden ebenfalls. Ein Endboss, der noch kämpft (oben ein freiwilliger, B-1419), läuft nicht: Er verschwindet sofort am Bau, ohne Sieg und ohne Belohnung (`boss/endboss.rs`).
