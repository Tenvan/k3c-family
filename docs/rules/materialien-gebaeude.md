# Regelwerk: Materialien, Hub-Ausbau und Gebäude

Beschlossen von 🧑 im Workshop R2.2 am 2026-10-02 (Grundlage: [`archiv/ist-material-gebaeude.md`](archiv/ist-material-gebaeude.md); Rahmen: [`wirtschaft.md`](wirtschaft.md), [`stufen.md`](stufen.md)).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. Werte sind **Startwerte**, Feintuning mit dem Balancing-Tester (B-099, B-015).
Zielkorridore gelten im Standardszenario **Normal, Wald-Start, 2 Spieler, Bot „sparsam“, je 100 Seeds**. Jede Regel gilt für 2+ Spieler.

## 1. Materialien

Fünf Materialien, eines je Hub-Stufe. Das Baumaterial gehört der **Insel** (alle Stufen und Hubs teilen einen Vorrat, `stufen.md` § 1), begrenzt durch Burg und Lager; Gold gehört dem Spieler.

| Material | Hub-Stufe | Quelle | Verwendung |
|---|---|---|---|
| **Holz** | 1 | Wald (Bäume), **Baumschul-Plantage** (wächst nach) | Grundgebäude, Holzmauer und -turm, Bogen und Schwert |
| **Stein** | 2 | Höhle (**Adern**), endliche Felsen im Wald und in der Mine | Steinmauer und -turm, Kaserne, Lager, Taverne, Treppe runter in der Höhle, Treppe hoch in der Mine, Material-Tor zu Hub-Stufe 2 |
| **Kupfer** | 3 | Mine (**Adern**), endliches Erz im Level | Kupfermauer und -turm, Schmiede (Elite-Upgrades), Heilplatz |
| **Eisen** | 4 | Eisenstollen (**Adern**) | Eisenmauer und -turm, Rüstkammer |
| **Kristall** | 5 | Kristallhöhle (**Adern**) | Kristallmauer, Zaubertum |

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| **Insel 1 hat fünf Stufen** (Wald, Höhle, Mine, Eisenstollen, Kristallhöhle); die ersten drei werden zuerst gebaut, Eisenstollen und Kristallhöhle kommen später als Inhalt. Jede Stufe hat einen Endboss, für die Insel zählt der tiefste (B-1419). | Jede Tiefe erschließt das nächste Material. | `data/biomes/*.json`, `data/islands.json` | – |
| **Lager-Maximum je Rohstoff:** 300 je Hub (die Burg ist das Basislager) plus 300 je gebautem **Lager**; der Insel-Vorrat bleibt gemeinsam, seine Kapazität ist die Summe aller Hubs und Lager der Insel.  | Material wird planbar und knapp; Lager sind ein Ausbauziel. | `data/economy.json` › `storage` (SIM legt an), `World.stock` begrenzt | Anteil der Zeit, in der ein Rohstoff am Maximum steht: höchstens 20 % (Kennzahl fehlt, B-099) |
| **Startvorrat:** Eine neue Insel startet mit **100 Holz** im Insel-Vorrat (Startwert, in allen Schwierigkeitsgraden gleich); Spielstände bringen ihren eigenen Vorrat mit. Alle Gebäude der Hub-Stufe 1 kosten weiter Holz plus Gold, es gibt keine reinen Gold-Gebäude. | Ohne Vorrat ist vor dem ersten Bau ein Holzfäller-Umweg nötig; 100 Holz bezahlen beide Mauern (40) und einen Turm (50). Beschlossen von 🧑 am 2026-10-03 (B-177). | `data/hub.json` › `islandStartStock` | Erste Mauer vor Ende Tag 1 in ≥ 90 % (wie § 3.1); Höhe mit B-099/B-155 prüfen |
| **Arbeiter bringen gesammeltes Material zum nächsten Lager oder zur Burg ihres Hubs.** Mit nativen Regeln steht auf jeder Seite ab Hub-Stufe 2 ein Lager als letztes Haus hinter der äußersten Mauer, wenn dort Platz ist (§ 3, B-1391, B-1437): Wer rechts vor der Mauer Holz schlägt, legt es gleich hinter dem Tor ab. Zieht das Lager um, während jemand trägt, geht er zum neuen Ort. Ist das Maximum voll, **bleibt das Material liegen** (der Arbeiter wartet), nichts geht verloren. | Das Tragen ist sichtbar und kostet Zeit; Lager nahe an den Ressourcen helfen. | `engine/sim/unit_common.go` (`carry`, SIM-Ticket) | – |
| Der **Busch** bleibt Dekoration ohne Funktion. | Kein Nutzen, keine Regel nötig. | `data/biomes/forest.json` | – |
| Nur Bauern sammeln, nur markierte Ressourcen (Markierung kostet 1–2 Gold); ein Baum oder Fels liefert 10 Einheiten in 4–8 s und ist danach verbraucht; Gegner lassen mit 10 % je 5 der Hauptressource der Stufe fallen. **Adern** werden **einmal markiert**, die Markierung bleibt; Kosten = `markCost` des Materials: Stein 1, Kupfer 2, Eisen 2, Kristall 2 Gold (Eisen und Kristall Startwert). **Plantage-Bäume** brauchen keine Markierung (Q25, 2026-10-04). | Wie `wirtschaft.md` § 1: Level-Objekte, Truhen und Drops sind der **endliche Startvorrat**. Die Ader verschwindet nie; die gebaute Baumschule ist schon die Entscheidung. Eine Ader ist auf den ersten Blick als solche zu erkennen (B-1395): größer als jeder Zierkristall in ihrer Nähe, die Kristall-Ader glüht und funkelt; markiert steht ein Pflock mit Laterne und Fahne davor, ein Kreidekreuz auf dem Fels und eine Wimpelkette. | `data/economy.json` › `gatherables`, `veins` | – |
| **Holz wächst über Baumschulen nach:** Jede Baumschule ist eine **Baumplantage** mit 6 Plätzen; je Platz wächst alle 30 s ein Baum (10 Holz) nach (etwa 12 Holz/min je Baumschule). Baumschul-Stufen erhöhen Plätze oder Tempo (Werte mit B-099). | Holz ist die Basis und soll nicht enden, solange eine Baumschule steht. | `data/buildings.json` › `nursery` (bis BS4 `nursery`; `plantation`) | Holz am Tagesbeginn ≥ 100 ab Tag 3 in ≥ 70 % |
| **Adern liefern Stein, Kupfer, Eisen und Kristall unendlich** (neues Level-Objekt je Mine-Stufe; **2 Adern je Stufe**). Der Vorrat ist unendlich, die **Abbaurate** steuert: höchstens 2 Bauern gleichzeitig je Ader; Zielrate bei 2 Bauern: **Stein 60/min, Kupfer 45/min, Eisen 35/min, Kristall 25/min** je Ader. Das Lager-Maximum begrenzt das Horten. | Material soll in den tiefen Stufen sicher fließen, aber Zeit und Bauern kosten; Menge steuert die Rate, nicht die Fundmenge. | `data/economy.json` › `veins` (SIM legt an), `data/biomes/*.json` | Zeit bis Hub-Stufe 2 und 3 siehe § 2; Zeit am Lager-Maximum ≤ 20 % (Kennzahl fehlt, B-099) |
| **Breite der Stufen: nach unten schmaler, dafür dichter.** Startwerte (Units): Wald 900–1100, Höhle 700–900, Mine 550–700, Eisenstollen 480–560, Kristallhöhle 600–700 (B-645: nicht mehr schmaler als Eisenstollen und Mine, damit das Camp außerhalb der Mauerlinien, vor den Portalen und fern vom Bau liegen kann, `bosse.md` § 1; Eisenstollen 480–560 ist ein Vorschlag, noch nicht gebaut). Gemessen (100 Seeds): Wald Mittel 1035, Höhle 832, Mine 647. | Kurze Wege, mehr Druck und weniger Rechenzeit in den tiefen Stufen, die gleichzeitig laufen (SP11, Pi 3); Material kommt aus Adern statt aus der Länge. | `data/biomes/*.json` › `lengthUnits` | Dichte unter Tage nicht abnehmend, ≥ 2,8 endliche Objekte je 100 Units (Startwert; Q28, 2026-10-04; `stufen.md` § 1) |
| **Adern sind zunächst versperrt** (native Regel, ECO1.8/B-1198): Beim Anlegen der Welt bekommt jede Ader 1 bis 3 Felsen in 6 Units Umkreis (bereits stehende zählen mit, deterministisch aus dem Welt-Zufall); solange einer steht, baut niemand an der Ader ab. Felsen räumt der Handwerker mit der Spitzhacke (`ECO1.4`). Ohne native Regeln gilt das nicht. | Erz soll erarbeitet werden. | `world/vein.rs` (`VEIN_CLEARANCE`) | – |
| Die Siegvariante „alles abbauen“ (`stufen.md` § 3) zählt nur die **endlichen Objekte** (Bäume, Felsen, Erz im Level); Adern sind unendlich und zählen nicht, die Plantage auch nicht. | Folge aus Adern und Plantage. | – | – |

## 2. Hub-Ausbau (Hub-Stufen 1 bis 5)

Jeder Hub (jede Stufe einer Insel) hat eine **Ausbaustufe 1 bis 5**. Stufe n schaltet frei: Mauer- und Turm-Stufe n und die Gebäude der Stufe n (§ 3). Der Ausbau braucht **Gold plus das Material der neuen Stufe** aus dem Insel-Vorrat; Stufe 1 ist der Anfang. Bezahlt wird an der **Burg** (Hub-Mitte, wird Zahlziel), ein Bauer baut (Q44, 2026-10-04).

| Ausbau auf Stufe | Kosten | Bauzeit (Startwert, Q44) | Zielkorridor |
|---|---|---|---|
| 2 | 100 Stein + 14 Gold | 20 s | erreicht vor Tag 5: 60–85 % |
| 3 | 150 Kupfer + 22 Gold | 30 s | erreicht vor Tag 10: 40–70 % |
| 4 | 200 Eisen + 35 Gold | 40 s | Korridor mit B-099 (Insel 1 Stufe 4 noch nicht gebaut) |
| 5 | 250 Kristall + 55 Gold | 50 s | Korridor mit B-099 |

Begründung: Fortschritt über Tiefe und Material, kein reines Goldsparen. Daten: neu `data/hub.json` › `levels` (SIM legt an). Die Kosten je Stufe verteilen sich seit GEB17 auf 3 Ausbauschritte mit Material-Tor im letzten Schritt ([`stufen.md`](stufen.md) § 8, B-592); die Tabelle nennt die Summe ohne Tor.

### 2.1 Sichtbares Wachstum der Burg (GEB11)

Festgelegt autonom von Claude am 2026-10-22 (B-458, Annahme bis 🧑 widerspricht). **Nur Darstellung:** Hub-Stufen,
Kosten, Bauzeiten und Freischaltungen bleiben wie oben; der Client wählt den Look allein aus `hubLevel` und `hubStep`
des Snapshots (`docs/protocol.md` › Wirtschaft). Wie in Kingdom Two Crowns beginnt jeder Hub als Lagerfeuer.

| Look | Hub-Stufe | Ausbauschritt (`hubStep`, stufen.md § 8; GEB17.6) |
|---|---|---|
| Lagerfeuer mit Grill, Zelt am Feuer, Holzhütte am Feuer | 1 | 1, 2, 3 |
| Stein-, Kupfer-, Eisen-, Kristallburg (`burg` 2–5) | 2–5 | 1 |
| … mit Wappenbannern und Fackeln (`burg` 6, 8, 10, 12) | 2–5 | 2 |
| … dazu mit Wehrtürmchen und Wimpeln (`burg` 7, 9, 11, 13) | 2–5 | 3 |
| + Baugerüst vor dem Look | 1–4 | Material abgebucht, der Bauer wartet oder baut (auch bei Gefahr, B-572) |

- Fehlt `hubStep` (letzte Stufe oder älterer Server), gilt Schritt 1; fehlt die Grafik eines Looks, gilt die Burg der Hub-Stufe.
  Die Holzburg (`burg-1`) steht nicht mehr in der Reihe, sie bleibt als Grafik und Rückfall.
- Die Burg bleibt in jedem Look Zahlziel und Hub-Kern (HP, Niederlage, Radius `castleRadiusUnits`) wie in § 3.2.
- Eine echte feinere Stufenfolge im Server (Unterstufen mit eigener Freischaltung) ist offen: Vorlage in GEB11 › Offene Fragen.

## 3. Gebäude je Hub-Stufe

**Kosten, HP und Bauzeit** aller Gebäude stehen in der erzeugten Tabelle vor § 3.1. Preise, die nur im Code stehen, nennt der Text mit Fundstelle.

**Ausgebaut werden nur Burg, Mauern und Türme** (native Regeln, 🧑 2026-12-26, B-1448), dazu das Schiff in seinen Bauabschnitten; Baumschulen und Treppen kauft man einmal, ohne Ausbau. **Häuser** (Werkstatt, Bogner, Lager, Taverne, Kaserne, Heilplatz, Schmiede, Rüstkammer) haben keinen Bauplatz: Sie entstehen von selbst, sobald die Hub-Stufe sie freischaltet und Platz ist (Lage: „Häuser im Hub“ unten), kosten nichts und tragen immer die Stufe des Hubs, ebenso eine gekaufte Baumschule. Mauern und Türme stehen auf festen Plätzen der Welt und werden dort auf die nächste Stufe ausgebaut (Q43, 2026-10-04). Es gibt **kein Bau-Menü**, die Taste Y bleibt frei (Q34/Q06, 2026-10-04). Ohne native Regeln (Go-Parität) sind Häuser gekaufte Gebäude an festen Offsets.

| Platz-Klasse | Lage | Freischaltung | Quelle |
|---|---|---|---|
| **Hub-Platz** | fester Offset zur Hub-Mitte (`data/hub.json`): Burg (Hub-Mitte, Zahlziel des Hub-Ausbaus), Treppe runter +8, Treppe hoch +16 (ab Tiefe 1), Händler Kaufen +16 / Verkaufen +20 (nur Tiefe 0, teilt sich +16 mit der Treppe hoch), Bauwerk der Welt `hermitHall` (B-972, § 3.2); Treppen ≥ 8 Units zu jedem Zahlziel derselben Tiefe | Hub-Stufe des Gebäudes (Tabelle unten) | Q43, Q55, B-409 |
| **Haus** (native Regel, B-1437) | kein fester Platz: je Seite in den Lücken von der Burg bis zur äußersten gebauten Mauer (siehe „Häuser im Hub“) | Hub-Stufe des Gebäudes (Tabelle unten), dazu genug Platz | B-1437, B-1448 |
| **Mauer- und Turm-Platz** (Zone) | je Seite und Zone 1 bis 3 Mauern und 1 bis 3 Türme, verteilt per Seed; Zone 1 hat festen Baugrund bei Mauer ±44 und Turm ±36 | Zone n ab Hub-Stufe n; bezahlbar und mit Schild zu sehen, sobald im Freiraum (6 Units) keine Bäume und Felsen stehen (vorher zeigt der Wald nichts, 🧑 2026-12-31, B-1578), innere Mauern müssen nicht gebaut sein (B-652) | B-652, Q48 (ersetzt Linien) |
| **Baumschul-Platz** | je Seite ein Platz in einem Wald-Chunk hinter Linie 2, vom Generator deterministisch gewürfelt (nur Tiefe 0, Biom Wald); auf ihm stehen Bäume | Hub-Stufe 1, **erst nach dem Roden** (§ 3.3) | B-636 (ersetzt Q51) |
| **Angebots-Anhang** | Zahlziel mit `dx` am Gebäude (`data/buildings.json`), z. B. Schwert an der Schmiede `dx +4`; mit nativen Regeln auf 30 % davon, damit die Ware am Bild des Hauses bleibt (`data/sizes.json › gemalteHaeuser.angebote`) | entsteht mit dem Gebäude | Q52, Q53 |

**Seit B-652 (BS12) gibt es keine festen Mauerlinien und keinen Tor-Platz mehr.** Die frühere Linie 1 lebt als **Baugrund der Zone 1** weiter (Mauer ±44, Turm ±36, `data/hub.json › sitePlacement`); Hub-Plätze liegen zwischen Baugrund und den übrigen Plätzen der Zone, sie sind ungeschützt, bis dort Mauern stehen. **Zerstörung:** Wird die äußerste gebaute Mauer zerstört, ist die nächste innere das Tor. **Camps** und Truhen dürfen innerhalb der Zonen liegen, die Plätze halten ≥ 4 Units Abstand zu ihnen (Zahlziel-Regel); validiert werden nur Portale (außerhalb von `sitePlacement.outsideUnits`), Ressourcen und Truhen zwischen den Plätzen sind erlaubt. Krieger-Posten sind keine Bauplätze, sie leiten sich von der äußersten gebauten Mauer ab (Q46, `buerger.md` § 1).

**Verteilte Mauer- und Turm-Plätze (B-652, BS12, 🧑 2026-10-28):** Der Generator legt je Seite und **Zone** (ein Chunk breit, ab `sitePlacement.zoneStartUnits`, 5 Zonen, Zone n ab Hub-Stufe n sichtbar) **1 bis 3 Mauer-Plätze und 1 bis 3 Turm-Plätze** per Seed an (eigener RNG-Strom `…:wallsites`, die übrigen Ströme und Golden-Level bleiben). Ein Teil der Türme (`towerNearShare` 60 %) steht **4 bis 10 Units** neben einer Mauer der Zone (Beschluss 2 bis 10; unter 4 Units unterschreitet den Mindestabstand zweier Zahlziele, Glossar › Zahlziel); Plätze liegen nie näher als 4 Units zu Hub-Plätzen, Burg, Portal, Camp, Truhe, Ausgang und Bau und nicht in Lava-Chunks. Ein Platz wird bezahlbar, sobald im `clearRadiusUnits` (6) keine Bäume und Felsen mehr stehen; innere Mauern müssen nicht gebaut sein. **Das Tor ist die äußerste gebaute Mauer je Seite** und wird wie eine Mauer ausgebaut; ein eigenes Tor-Gebäude gibt es nicht mehr.

**Häuser im Hub** (native Regeln, 🧑 2026-12-26, B-1437, wie in Kingdom Two Crowns; `k3c-sim/src/island/houses.rs`):

- Der Ort jedes Hauses folgt allein aus Level, Welt, Hub-Stufe und den gebauten Mauern und Türmen. Er steht nicht im Spielstand.
- Je Seite füllen die freigeschalteten Häuser in der Reihenfolge ihrer Hub-Stufe die Lücken **von der Burg nach außen**, höchstens bis zur äußersten gebauten Mauer; steht keine, bis zum innersten Mauer-Platz. Das **Lager** steht als letztes Haus direkt vor dieser Mauer.
- Gemalte Bilder überdecken sich nie: Die Breiten je Welt stehen in `data/sizes.json › gemalteHaeuser`, dazwischen bleiben 0,5 Units. Treppen, Händler, Baumschule, Schiff, Truhen und Adern behalten ihren Platz, Bäume und Felsen am neuen Ort verschwinden.
- **Ein Haus ohne Platz ist nicht da:** kein Bild, kein Zahlziel, keine Wirkung. Sein Regal behält die Waren, bis wieder Platz ist. Zu dicht gebaute Mauern und Türme verdrängen also Häuser.
- Wird weiter außen eine Mauer fertig, rücken die Häuser innerhalb einer Sekunde. **Fällt** eine Mauer oder ein Turm, rücken sie erst am nächsten Morgen, auch nach Speichern und Laden.
- Wer gerade an einem Haus zahlt, wird nicht unterbrochen: Es rückt erst danach.
- Liegen zwei Zahlziele in Reichweite, geht die Münze an das nähere. Läden halten 2 Units Abstand zu freien Mauer- und Turm-Plätzen, wenn die Lücke das hergibt.
- „Volle Ausbaustufe“ (Dev) lässt Mauern und Türme weg, die einem Haus den Platz nähmen; was schon stand, bleibt, und das Log nennt die fehlenden Häuser.

**Auswahl am Platz** (Q34, Q52, 2026-10-04): Bietet ein Gebäude mehrere Angebote (heute die Werkstatt), hat jedes Angebot ein **eigenes Zahlziel** als Anhang mit festem `dx` am Gebäude, keine neue Taste; alle `dx` liegen frei (Test). Ausgebildet wird der nächste freie Bauer.

<!-- rules:hub-levels:start -->
| Hub-Stufe | Material | Hub-Plätze | Mauer- und Turm-Zone | Händler |
|---|---|---|---|---|
| 1 | Holz | Werkstatt −16; Bogner −28 | Zone 1: Baugrund Mauer ±44, Turm ±36, dazu 0…2 Plätze je Seed | Kaufen +16, Verkaufen +20 (nur Tiefe 0) |
| 2 | Stein | Treppe hoch +16 (ab Tiefe 1); Treppe runter +8 (nur mit tieferer Stufe) (auf Tiefe 0 ab Hub-Stufe 1); Taverne −32; Kaserne +24; Lager −24 (je Insel) | Zone 2: 1…3 Mauern, 1…3 Türme je Seed | – |
| 3 | Kupfer | Heilplatz −40; Schmiede +28 | Zone 3: 1…3 Mauern, 1…3 Türme je Seed | – |
| 4 | Eisen | Rüstkammer +40 | Zone 4: 1…3 Mauern, 1…3 Türme je Seed | – |
| 5 | Kristall | – | Zone 5: 1…3 Mauern, 1…3 Türme je Seed | – |
<!-- rules:hub-levels:end -->

Der Block zwischen den Marken wird aus `data/hub.json` erzeugt (`task gen:rules`, WZ15.2) und nicht von Hand geändert. Form: eine Zeile je Hub-Stufe (`levels`); Material der Stufe = das eine Material der Ausbaukosten, Stufe 1 ohne Kosten = Holz; Plätze nach Art gruppiert in der Reihenfolge der JSON (`sites`, dann `islandSites`, diese mit „(je Insel)“), Offsets mit Minuszeichen U+2212; leere Zellen „–“. Mauer und Turm der Linie k stehen in Zeile k, das Tor der Linie k in der Zeile max(`gateHubLevel`, k), mit `gateHubLevel` 1 also in der Zeile seiner Linie. Der Händler hängt in der JSON an keiner Stufe und steht in Stufe 1. Die Burg liegt in der Hub-Mitte. Hub-Stufe n schaltet außerdem Mauer-, Turm- und Tor-Stufe n frei (Ausbau am selben Platz); Stufe 5 ist der Zaubertum (Turm-Stufe 5).

Zusatzgebäude: **Lager** (Stufe 2), Taverne (Stufe 2), Heilplatz (Stufe 3).

Der Block zeigt die Rohdaten. Mit nativen Regeln gilt von den Häusern nur die Hub-Stufe und die Seite: Je Seite steht ein Lager (`k3c-sim/src/island/hub_storages.rs › with_storages`), den Ort bestimmt „Häuser im Hub“. Die Preise der Häuser in der Tabelle darunter zahlt niemand.

**Kosten der Gebäude** (aus `data/buildings.json`, `task gen:rules`; nicht von Hand ändern). „/“ trennt die Werte der Stufen bzw. Tiefen, ein einzelner Wert gilt für alle. Stufe n ist die Ausbau-Stufe am selben Platz (ab Hub-Stufe n), Tiefe die Stufe der Insel, auf der die Treppe steht (`costByDepth`, B-631).

<!-- rules:building-costs:start -->
| Gebäude | Werte je | Material | Gold | HP | Bauzeit |
|---|---|---|---|---|---|
| Burg gründen | – | – | 3 | 100 | 0 s |
| Burg/Thron | – | – | – | 1000 | 0 s |
| Mauer | Stufe 1 bis 5 | 20 Holz / 30 Stein / 40 Kupfer / 50 Eisen / 60 Kristall | 2 / 3 / 4 / 8 / 12 | 300 / 600 / 1000 / 1600 / 2500 | 6 s / 9 s / 12 s / 16 s / 20 s |
| Turm | Stufe 1 bis 5 | 50 Holz / 75 Stein / 100 Kupfer / 125 Eisen / 150 Kristall | 4 / 6 / 10 / 15 / 25 | 200 / 400 / 700 / 1100 / 1700 | 10 s / 15 s / 20 s / 27 s / 33 s |
| Werkstatt | – | 40 Holz | 4 | 150 | 8 s |
| Bogner | – | 40 Holz | 4 | 150 | 8 s |
| Lager | Stufe 1 bis 5 | 50 Stein / 75 Stein / 100 Kupfer / 125 Eisen / 150 Kristall | 4 / 6 / 10 / 15 / 25 | 200 / 400 / 700 / 1100 / 1700 | 8 s / 12 s / 16 s / 22 s / 26 s |
| Baumschule | Stufe 1 bis 5 | 30 Holz / 45 Stein / 60 Kupfer / 75 Eisen / 90 Kristall | 3 / 3 / 6 / 10 / 15 | 100 / 200 / 350 / 550 / 850 | 8 s / 12 s / 16 s / 22 s / 26 s |
| Kaserne | Stufe 1 bis 5 | 60 Stein / 90 Stein / 120 Kupfer / 150 Eisen / 180 Kristall | 6 / 8 / 12 / 20 / 30 | 200 / 400 / 700 / 1100 / 1700 | 12 s / 18 s / 24 s / 32 s / 40 s |
| Treppe hoch | Tiefe 1 bis 4 | 100 Holz / 100 Stein / 100 Kupfer / 100 Eisen | 10 | 500 | 20 s |
| Treppe runter | Tiefe 0 bis 3 | 100 Holz / 100 Stein / 100 Kupfer / 100 Eisen | 10 | 500 | 20 s |
| Taverne | Stufe 1 bis 5 | 60 Stein / 90 Stein / 120 Kupfer / 150 Eisen / 180 Kristall | 6 / 8 / 12 / 20 / 30 | 150 / 300 / 525 / 825 / 1275 | 12 s / 18 s / 24 s / 32 s / 40 s |
| Heilplatz | Stufe 1 bis 5 | 50 Kupfer / 75 Stein / 100 Kupfer / 125 Eisen / 150 Kristall | 6 / 8 / 12 / 20 / 30 | 150 / 300 / 525 / 825 / 1275 | 12 s / 18 s / 24 s / 32 s / 40 s |
| Schmiede | – | 80 Kupfer | 10 | 250 | 16 s |
| Ninja-Dojo | – | 100 Holz | 8 | 250 | 16 s |
| Sphinx | – | – | – | 250 | 16 s |
| Nilpegel | – | – | – | 250 | 16 s |
| Sonnentempel | – | – | – | 250 | 16 s |
| Trommelturm | – | – | – | 250 | 16 s |
| Teehaus | – | – | – | 250 | 16 s |
| Schwert im Stein | – | – | – | 250 | 16 s |
| Tafelrunde | – | – | – | 250 | 16 s |
| Zauberturm | – | – | – | 250 | 16 s |
| Rüstkammer | – | 100 Eisen | 15 | 350 | 16 s |
<!-- rules:building-costs:end -->

### 3.1 Mauern und Türme (Stufen 1 bis 5)

Baustoff der Stufen 1 bis 5: Holz, Stein, Kupfer, Eisen, Kristall. Kosten, HP und Bauzeit je Stufe: Tabelle der Kosten in § 3.

Turm: Die Stufen 2–5 sind Startwerte (Q45, 2026-10-04), Ausbau am selben Platz; 2 Bogenplätze, +3 Reichweite. Stufe 5 ist der **Zaubertum**: Flächenschaden statt Bogen, als eigener Schuss mit den Startwerten 40 Schaden, Radius 3, Reichweite 13, alle 1,5 s; die Schützen steigen beim Ausbau ab und zählen weiter als Kämpfer (Q31, 2026-10-04). Daten: `data/buildings.json`.
Zielkorridor: Erste Mauer vor Ende Tag 1 in ≥ 90 %; erster Turm vor Ende Tag 2 in ≥ 70 %.

**Eigene Stufen weiterer Gebäude (GEB13, B-569, Annahme bis 🧑 widerspricht):** Lager, Baumschule, Kaserne, Taverne und Heilplatz haben wie Mauer und Turm `levels` 1–5 in `data/buildings.json` (Ausbau am selben Platz, Stufe n ab Hub-Stufe n, Material je Stufe wie in § 2, Kosten, HP und Bauzeit wie beim Turm skaliert: Material ×1/1,5/2/2,5/3, Gold nach der Münzskala (`wirtschaft.md` § 8), HP ×1/2/3,5/5,5/8,5, Bauzeit ×1/1,5/2/2,7/3,3; Startwerte, Stufe 1 = Grundwerte). Die Grafik folgt der Stufe des Platzes. **Mit nativen Regeln** steigen Häuser und Baumschule ohne Kosten mit dem Hub (B-1448); ausbauen lassen sich nur Mauer und Turm. Werkstatt, Schmiede und Rüstkammer haben keine `levels`: ihr Zahlziel nimmt schon Produkte an (Werkzeuggürtel, Schwert, Rüstung), und die Grafik folgt weiter der Hub-Stufe.

### 3.2 Wirkungen der übrigen Gebäude

| Gebäude | Wirkung |
|---|---|
| **Burg** | Hub-Kern; fällt sie, wirkt der Niederlage-Modus (`stufen.md` § 4) |
| **Mauer** | blockiert Gegner (außer `ignoresWalls`) |
| **Tor** | Kein eigenes Gebäude (B-652, BS12): Die äußerste gebaute Mauer einer Seite ist das Tor; eigene Bürger und Spieler passieren, Gegner nicht (für Gegner wie jede Mauer: Hindernis und Angriffsziel); wandert nach innen, wenn die äußerste Mauer zerstört wird, und nach außen, wenn weiter außen gebaut wird. Ausbau wie die Mauer (Stufen 1–5, Stufe n ab Hub-Stufe n) |
| **Werkstatt** (Handwerkerbedarf) | stellt **Werkzeuggürtel** her (Hammer, Spitzhacke, Axt; bis 3 im Regal, Preis 30 Holz + 3 Gold als native Regel, ECO1.3/B-1193; ohne native Regeln der Hammer zu `hammerCost`, B-951) und (ohne native Regeln) Schwerter (bis 3 im Regal; Schwert-Zahlziel als Anhang `dx +4`, Q53; mit nativen Regeln stellt sie der Waffenschmied her, FG1.2); bildet Bergmann und Baumeister aus |
| **Bogner** (Code `bowyer`, B-951) | stellt **Bögen** her (bis 3 im Waffenregal, Herstellungszeit 10 s, Preis des Bogens aus `troops.json`); ab Hub-Stufe 1; Grafik: Platzhalter Werkstatt, Asset `bogner` offen |
| **Baumschule** (Code `nursery`) | Baumplantage: 6 Plätze, je Platz alle 30 s ein Baum (10 Holz), siehe § 1; steht auf einem Baumschul-Platz im Wald, kaufbar erst nach dem Roden (§ 3.3, B-636) |
| **Kaserne** | Truppen-Limit +10 (Basis 10, einfach gebaut); Regel und Prüfung beim Waffe-Holen: `buerger.md` § 3 |
| **Lager** | +300 Kapazität je Rohstoff für die Insel; Arbeiter bringen Material hierher oder zur Burg. **Native Regel (B-1391, B-1437):** je Seite der Burg ein eigenes Lager, beide zählen einzeln. Es steht als letztes Haus burgseitig der äußersten gebauten Mauer seiner Seite (§ 3, „Häuser im Hub“); ohne Platz zählt es nicht |
| **Taverne** | bei jedem `dawn` ein Landstreicher an der Taverne, solange dort weniger als 2 stehen; Wanderradius 6; eigene Werte in `data/` (Q30, 2026-10-04). **Native Regel:** Wo ein Camp fällt (seine 2 bis 3 Bäume sind gefällt oder es liegt innerhalb einer fertigen Mauer, `buerger.md` § 1), bleibt nichts zurück: Die Taverne entsteht als Haus im Hub (B-1448, ersetzt B-1187) |
| **Heilplatz** | heilt Truppen (Kämpfer) und Spieler in Reichweite, **immer** (auch im Kampf); Startwerte 5 HP/s, Radius 6 um den Platz (Q32, 2026-10-04) |
| **Schmiede** (Waffenschmied, FG1.2/B-1200) | **Native Regel:** stellt **Schwerter** her (bis 3 im Regal, 10 s; Zahlziel als Anhang `dx +4`); ein Bürger holt sich das Schwert selbst und wird Soldat (Krieger). Das Elite-Angebot entfällt. Ohne native Regeln (Go-Parität): Elite-Upgrades wie bisher (Werte in `buerger.md`) |
| **Ninja-Dojo** (Code `ninjaDojo`, nur Sengoku, native Regel, B-1431) | schmiedet **Katanas** gegen Gold und Holz (bis 3 im Regal, 10 s, Zahlziel am Haus); ein freier Krieger holt sich das Katana selbst und wird Ninja, sein Schwert geht ins Regal der Schmiede (`buerger.md` § 1). Es entsteht wie jedes Haus mit seiner Hub-Stufe (3), nur an der Oberfläche. Den Platz gibt ihm die Welt: `overrides.buildings.ninjaDojo.hubSite` in `data/worlds/sengoku.json`; ohne `hubSite` gibt es das Haus nicht. Nicht das Dojo des Schwertschmieds (`dojo`, siehe „Bauwerk der Welt“) |
| **Rüstkammer** (Rüstungsschmied, FG1.2/B-1200) | **Native Regel:** stellt **Rüstungen** her (bis 3 im Regal, 30 s, Preis 30 Eisen + 8 Gold); Soldat oder Bogenschütze nimmt sie und wird Elite-Soldat bzw. Elite-Bogenschütze (nächste Figur zum Gebäude, ohne Kandidat bleibt sie im Regal). **Der Hub-HP-Bonus der Rüstungsstufen entfällt.** Ohne native Regeln (Go-Parität): Rüstungsstufen wie bisher |
| **Bauwerk der Welt** (B-972, Code je Figur `building`; vorläufig) | Gebäude der besonderen Figur (`buerger.md` § 1), **einmalig je Insel**, ohne Ausbau (keine `levels`). Fester Hub-Platz `hermitHall` an der Oberfläche (Tiefe 0; `data/hermits.json` › `hubSite`, ab Hub-Stufe 2, Versatz 48 Units, rechts neben der Rüstkammer, weil links neben dem Heilplatz kein Platz ist, B-1371; er steht nicht in `data/hub.json` und besteht dessen Prüfung, `k3c-sim/src/hermit/validate.rs`). Gebaut wird nach der Zahlung an der Hütte, ohne Bauer und Material: nur die Bauzeit zählt (Zustand `hermitBuilding`). **Dauerbonus für die ganze Insel (alle Stufen), solange es steht:** **Dojo** (Sengoku, `swordsmith`): Schaden der Krieger und Schützen × `damageFactor` (vorläufig 1,15); **Schrein** (Nil, `priestess`): heilt bei Tagesanbruch jede stehende Mauer um `wallHealFraction` ihrer vollen HP (vorläufig 0,25), höchstens bis zur vollen HP; **Tranhütte** (Polar, `whaler`): Fackeln und Sicht reichen weiter, **geplant** mit der Polar-Welt samt Sichtregel. Ist es zerstört, **ruht der Bonus** bis zur Reparatur. Preis (Münzen an der Hütte) 20, Bauzeit 20 s, HP je Figur in `data/hermits.json` (vorläufig) |
| **Treppen** | Verbindung zur Stufe darüber/darunter, je 1 je Hub, ab Hub-Stufe 2 (runter auf Tiefe 0: ab Hub-Stufe 1); eine fertige Treppe setzt die Gegentreppe ohne Kosten (B-1385) |

Kosten, HP und Bauzeit: Tabelle der Kosten in § 3. Die Startwerte für Taverne, Heilplatz, Schmiede und Rüstkammer sind **Vorschläge des Agenten** (🧑 hat die Wirkung beschlossen, nicht die Zahlen) und werden mit B-099 geprüft.


### 3.3 Baumschule und Roden (BAS, B-636)

Beschlossen von 🧑 am 2026-10-26 (Chat, Projekt BAS, Defaults aus B-636). Vorbild Kingdom Two Crowns: Die Baumschule
entsteht dort, wo der Wald gerodet ist.

| Regel | Begründung | Daten |
|---|---|---|
| **Baumschul-Plätze** legt der Level-Generator nur im **Wald** (Biom `forest`, Tiefe 0) an: je Seite **ein** Platz in einem Wald-Chunk **hinter Linie 2**, deterministisch aus dem Level-Strom (`engine/rng`). Auf dem Platz stehen Bäume. Andere Biome haben keine Baumschul-Plätze. | Holz-Nachschub als Belohnung fürs Roden; die Lage wechselt mit dem Seed, bleibt aber immer im Wald. | `data/biomes/forest.json` (Feld folgt mit BS4) |
| **Erst roden:** Der Platz ist kaufbar, sobald **alle Bäume im Streifen** ±`stripUnits` um den Platz gefällt sind; bis dahin zeigt das Bauschild „erst roden“. Nachwachsende Plantage-Bäume sperren den Platz nicht wieder. | Roden ist der bewusste Schritt zur Baumschule. | `buildings.json` › `nursery.plantation.stripUnits` |
| **Voller Baumwuchs** (native Regel, WD1.1/B-1204): Auf der Oberfläche (Tiefe 0) hat jeder Chunk außer dem Hub-Chunk die volle Dichte des Chunk-Typs `forest` (32–42 je Chunk, bei teilweise freier Fläche anteilig), auch Ereignis-, Portal- und Ausgang-Chunks. **Baumfrei:** der Hub-Streifen bis 4 Units vor dem ersten Mauer-Bauplatz je Seite und je Truhe, Lager, Portal, Ausgang, Hafen und Bau des Endbosses eine **Lichtung** vom Radius 6 Units (auch die Lager; ihre 2–3 Wächter-Bäume stehen am Rand der Lichtung, B-1498). Die Zahlen stehen als Konstanten in `k3c-sim/src/world/forest.rs`. | Der Wald soll gerodet werden müssen, Truhen aber immer erreichbar bleiben. | `world/forest.rs` | – |
| **Rodungsregel** (native Regel, WD1.2/B-1204): Bäume bilden ein **Waldstück**, bis eine größere Lichtung (Lücke über 8 Units, B-1484) oder der baumfreie Hub-Streifen kommt. Markierbar sind nur die **3 äußersten Bäume je Waldrand** (B-1505), fällt einer, rückt der nächste nach; nie ein Baum mittendrin. Das Weltende ist kein Waldrand. Schon markierte Bäume bleiben markiert; Plantage-Bäume sind ausgenommen. | Der Wald wird von den Rändern her abgetragen statt beliebig gepickt. | `world/stands.rs` | – |
| Gibt es im Level keinen passenden Wald-Chunk hinter Linie 2, setzt der Generator den Platz in den nächstgelegenen Wald-Chunk; gibt es gar keinen, entfällt der Platz auf dieser Seite. | Kein Level ohne Holz-Perspektive, kein erzwungener Wald. | – |
| Die Baumschule bleibt eine Baumplantage (§ 1) mit Ausbaustufen (§ 3, GEB13) und gilt mit 2 Spielern wie mit einem. | Wirkung unverändert, nur Name und Ort neu. | `buildings.json` › `nursery` (bis BS4 `nursery`) |

### 3.4 Zielmaß der Grafik (B-685)

Beschlossen von 🧑 am 2026-10-31 (Chat, Projekt GRJ). Reine Darstellung: Hitboxen, Bauplatz-Breite und Spiellogik bleiben unberührt,
Protokoll und Spielstand ändern sich nicht.

| Regel | Begründung | Daten |
|---|---|---|
| Jeder Gebäude-Slot je Stufe (`wall:3`, `tavern:2`, `hub:4`, `hub:2:3`, `hub:camp:1`, `ship:1`, `stairsUp` …) hat ein **Zielmaß** Breite × Höhe in **Units** (1 Unit = 32 Spiel-Pixel). | Die Größe im Spiel hängt nicht mehr an der Auflösung der Datei: eine 32- und eine 128-px-Quelle belegen dieselbe Fläche, die 128er wirkt feiner. | `data/assets.json` › Slot › `ziel` |
| Der Client passt die aktive Zuordnung (Präferenz 1, nach Ausschnitt) **ein**: Maßstab = kleineres Verhältnis von Zielbreite/Quellbreite und Zielhöhe/Quellhöhe, nie verzerrt, unten mittig am Boden. | Fremdes Seitenverhältnis bleibt erkennbar, nichts schwebt. | `src/scenes/render/targetFit.ts` (historisch) |
| **Filter:** ganzzahlige Vergrößerung (×1, ×2 …) bleibt Pixel-scharf (Nearest), Verkleinern und krumme Faktoren werden weich skaliert (Linear). Maßstab und Filter stehen nach dem Laden je Grafik fest, nicht je Frame. | Pixelgrafik bleibt scharf, wo sie es kann. | – |
| Fehlt das Zielmaß oder ist eine Seite 0, gilt das heutige Maß der Datei. Die Vorbelegung entspricht den heutigen 32-px-Dateien (z. B. Burg 8 × 9, Turm 3 × 8, Mauer 1 × 5, Hub-Gebäude 6 × 4); beim Laden prüft das Register jede Seite auf 0 bis 100 Units. | Ohne Änderung bleibt die Darstellung gleich. | `tools/assetkit/target.go` |
| Gerüste, Hintergrundmauer, Figuren, Umgebung und HUD haben noch kein Zielmaß (eigenes Ticket). | Umfang zuerst nur Gebäude je Stufe. | – |

### 3.5 Besondere Bauten je Welt (B-1418)

Auswahl 🧑 am 2026-12-24 (Dialog): Ägypten und Britannien je drei Bauten, Sengoku Trommelturm und Teehaus, dazu das
Ninja-Dojo (§ 3.2). Das große Torii und besondere Bauten im Königswald gibt es nicht. Nur native Regeln. Alle Zahlen und die
mit „Vorschlag“ markierten Punkte sind vorläufig (Claude, 2026-12-30) und stehen in `data/buildings.json` › `<bau>.special`.

Gemeinsam gilt: Jeder Bau ist ein Haus im Hub (§ 3, „Häuser im Hub“), nur an der Oberfläche, einmal je Insel, ohne eigene
Ausbaustufen. Er entsteht mit seiner Hub-Stufe und kostet nichts (B-1448, Vorschlag). Den Platz gibt ihm nur seine Welt:
`overrides.buildings.<bau>.hubSite` in `data/worlds/<welt>.json`. Jeder Bau wirkt für alle Monarchen; bedienen kann ihn jeder
von ihnen mit einem Druck der Zahltaste am Haus, der ganze Preis geht auf einmal ab. „Am Tor“ heißt: höchstens `nearUnits`
vor der äußersten Mauer der Seite, ohne Mauer vor der Burg.

**Platz:** Wie jedes Haus steht er nur innerhalb der äußersten Mauer. Die Grundhäuser bekommen ihren Platz zuerst: Wird es
eng, fehlt ein besonderer Bau, bis eine weitere Mauer außen steht (Vorschlag). Bei zwei Mauern je Seite passen nicht immer alle.

| Bau | Welt, ab Hub-Stufe | Wirkung |
|---|---|---|
| **Sphinx** (`sphinx`) | Ägypten, 3 | Einmal je Nacht: Steht der erste Gegner einer Welle am Tor (4 Units), fliehen er und alle bis 12 Units hinter ihm auf dieser Seite zurück in ihr Portal. Bosse und Portal-Verteidiger bleiben. Die Geflohenen lassen kein Gold da. |
| **Nilpegel** (`nileGauge`) | Ägypten, 2 | Zeigt, in wie vielen Nächten die nächste Flut kommt (0 = heute Nacht). Am Tag nach der Flut, vom Morgengrauen bis zum Abend, bringt jeder gefällte Baum der Baumschule das Doppelte. |
| **Sonnentempel** (`sunTemple`) | Ägypten, 4 | Lädt sich am Tag auf (240 s bis voll) und behält die Ladung. Nachts verbrennt er den ersten starken Gegner am Tor (12 Units, 🧑 2026-12-31: auch Schützen, die auf Abstand bleiben) und ist danach leer: ein Elite-Gegner verliert den Anteil seiner Lebenspunkte, der der Ladung entspricht, bei voller Ladung alle; ein Boss verliert höchstens 300. |
| **Trommelturm** (`drumTower`) | Sengoku, 2 | 2 Münzen, solange ein Gegner höchstens 30 Units vor einem Tor steht: Alle Kämpfer, auch die auf den Türmen, laufen 20 s lang auf die Seite mit den meisten Gegner-Lebenspunkten am Tor und sind dabei 1,5-mal so schnell. Danach gehen sie auf ihre Seite zurück; 40 s Pause. Gruppen im Angriff und ein Gefolge, das ausgerückt ist, laufen im eigenen Tempo weiter. Der Spieler trommelt selbst (Vorschlag), denn die andere Seite steht so lange leer. |
| **Teehaus** (`teaHouse`) | Sengoku, 4 | Wer am Heilplatz rastet, heilt doppelt so schnell. Am Morgen kommt ein wandernder **Meister** und wartet am Haus; für 8 Münzen bleibt er als Held. Der nächste kommt frühestens 3 Tage später, solange weniger als 3 Meister leben. |
| **Schwert im Stein** (`swordStone`) | Britannien, 2 | Nur in der Blutmond-Nacht (`bosse.md` § 2): Jeder Monarch hat einen Versuch, kostenlos, Aussicht 50 %. Solange er offen ist, geht der Stein einem näheren freien Bauplatz vor (🧑 2026-12-31). Gelingt er, führt er bis zum Morgengrauen das **Königsschwert**, sein Schlag trifft sechsfach. Beide Monarchen können es in derselben Nacht führen. Der Ausgang hängt nur an Insel, Nacht und Monarch; neu laden ändert ihn nicht. |
| **Tafelrunde** (`roundTable`) | Britannien, 4 | 4 Plätze. Für 6 Münzen setzt sich der freie Krieger, der der Burg am nächsten ist, und wird Held. Jeder Held der Runde gibt jedem anderen in seiner Ebene +15 % Schaden, solange er lebt. Fällt einer, ist sein Platz wieder frei. |
| **Zauberturm** (`wizardTower`) | Britannien, 3 | Zeigt in der Dämmerung die Seite, von der in der kommenden Nacht die stärkste Welle kommt (Summe der Lebenspunkte, samt Vollmond und Überfall). Kommt oder geht am Abend ein Monarch, rechnet er neu. Die Angabe stimmt immer: Mit dem Turm steht die Welle schon am Abend fest. Nicht der Zaubertum (Turm ab Stufe 5, § 3.1). |

**Held** (Vorschlag): ein Krieger mit eigenem Titel. Ein Meister hat doppelte Lebenspunkte und 1,75-fachen Schaden, ein Held
der Tafelrunde 1,5-fache Lebenspunkte und 1,25-fachen Schaden. Er kämpft, rastet und trägt Rüstung wie jeder Krieger und zählt
zum Truppen-Limit, das ihn aber nicht aufhält. Fällt er, ist er wieder Bürger und kein Held mehr.
Held bleibt er auch auf der Treppe und auf dem Schiff (Vorschlag): Er behält seine Lebenspunkte und seinen Platz, solange er
unter Tage oder an Bord ist. Auf der neuen Insel zählt er dort als einer der 4 Helden der Tafel oder der 3 Meister, auf der
alten ist sein Platz frei.

Der Spielstand hält die Nacht der Sphinx, Ladung, Ruf und Pause der Trommel, den wartenden Meister, die Helden sowie Versuch
und Königsschwert je Monarch.

## 4. Bau-Ablauf, Zerstörung, Reparatur

| Regel | Begründung | Zielkorridor |
|---|---|---|
| Ablauf wie heute: Gold zahlen → Material wird automatisch aus dem Insel-Vorrat abgebucht → ein Bauer baut. Ausbau einer Mauer- oder Turm-Stufe läuft genauso, **am selben Platz**; der Hub-Ausbau wird an der Burg bezahlt (Q43, Q44, 2026-10-04). | Eine Taste, Material kommt aus dem gemeinsamen Vorrat. | Wartezeit „bezahlt bis gebaut“: Median ≤ 60 s (Kennzahl fehlt, B-099) |
| **Reparatur:** Handwerker (Bürger mit Werkzeuggürtel) reparieren beschädigte Gebäude zwischen den Wellen in einem Anteil der Bauzeit. Ein Reparaturauftrag kostet **1 Grundmaterial der Ausbaustufe** (erstes Material mit Preis: Holz, Stein, Kupfer, Eisen, Kristall) aus dem Insel-Vorrat und **2 Gold** vom König mit dem meisten Gold der **ganzen Insel**, egal in welcher Ebene er steht (B-1435; bei Gleichstand der mit dem höheren Index). Es zahlt nur, wer gerade gespielt wird und seine Krone trägt. Hat keiner 2 Gold oder fehlt das Material, wartet das Gebäude, und nichts wird abgebucht. Reparieren mehrere Ebenen im selben Takt, zahlt jede vom Rest der vorigen, die obere zuerst (native Regel, ECO1.5/B-1195; ohne native Regeln kostenlos, Go-Verhalten). | Beschädigte Mauern sollen sich erholen. | Zerstörte Gebäude je Welle 1–5: Median höchstens 1 |
| **Häuser sind unzerstörbar** (native Regel, 🧑 2026-12-26, B-1448): Sie nehmen keinen Schaden, Gegner greifen sie nicht an und laufen daran vorbei. Beim Fall der Burg bleiben sie stehen, ihre Regale sind leer. Häuser aus Ruinen des Levels sind Kulisse ohne Wirkung. | Der Kampf dreht sich um Mauern, Türme und Burg. | – |
| **Zerstörung:** Wird ein Gebäude zerstört, ist der Platz leer; **Gold und Material sind verloren**; bei Mauern und Türmen geht die Stufe verloren (neu ab Holzstufe), die Hub-Stufe bleibt. | Verlust tut weh, der Hub-Fortschritt nicht. | – |
| **Bauwerk der Welt** (B-972) ist ein Gebäude wie die anderen im Hub: zerstörbar und reparierbar wie oben; solange es zerstört ist, ruht der Bonus, die Figur verlangt kein zweites Mal Münzen (`hermitPaid` im Spielstand). Das zerstörte Bauwerk wird bei Tag ohne Münzen und Material in der Bauzeit wieder gebaut (Default RU62.10, 🧑 prüft); beschädigt repariert ein Bauer es in der Bauzeit wie jedes Gebäude. Kein Ausbau. | Einmaliges Angebot, Verlust und Reparatur wie bei jedem Gebäude. | – |
| Wartet ein Bauplatz auf Bauer oder Material, wird das in der Welt angezeigt (CLI-Ticket). | Spieler sollen wissen, was fehlt. | – |
| **Schwierigkeitsgrade ändern Kosten und HP nicht** (`wirtschaft.md` § 4). | Wirtschaft bleibt in allen Graden gleich. | – |

## 5. Offen und Annahmen

- Die Zahlen für **Stufen 4 und 5** (Eisen, Kristall) und die Stufen selbst werden erst messbar, wenn Insel 1 sie enthält; ihre Zielkorridore folgen mit B-099.
- Startwerte für Taverne, Heilplatz, Schmiede, Rüstkammer (§ 3.2) sind Vorschläge ohne gesonderte Bestätigung; Turm-Kosten und -Bauzeiten (§ 3.1) und die Bauzeiten des Hub-Ausbaus (§ 2) hat 🧑 als Startwerte beschlossen (Q44, Q45, 2026-10-04).
- Waffen (Schmiede, Bogner) und Rüstung mit Elite (Rüstkammer): Werte und Wirkung stehen in `buerger.md` (R3.3). Bürger-Fortschritt gehört zu B-110.
- Die Wirkung „Baumschule: Plantage mit 6 Plätzen, je Platz alle 30 s ein Baum (10 Holz)“ (§ 1) und „Taverne: 1 Landstreicher je `dawn`, höchstens 2“ sind Startwerte (Wirtschaftsbalance, B-099).
- Beschlüsse vom 2026-10-04 (Fragenkatalog Q25–Q42): Bauzeiten von Taverne, Heilplatz (12 s), Schmiede und Rüstkammer (16 s) sind beschlossen; Zaubertum- und Heilplatz-Werte sind Startwerte. Das Modell „Hub wächst“ aus Q26 ist durch feste Bauplätze ersetzt (Q43–Q55, 2026-10-04, zweite Runde); Linien-Lagen und Streuung (§ 3) sind Startwerte, die Offsets der neuen Hub-Plätze legt W0 an (B-206).
- Das Rate-Modell (Plantage, Adern, Raten) und die Breiten der Eisenstollen und Kristallhöhle sind **Startwerte** (🧑 hat Plantage + Adern beschlossen; Adernzahl 2, Raten und 6 Plätze/30 s hat er mit „Vorschlag“ übernommen). Die Kosten aus R2.2 bleiben, **jeder Hub baut die ganze Liste**.
- Gemessene Level-Mengen (100 Seeds, Mittel): Wald 39 Bäume (≈ 390 Holz), 3 Felsen; Höhle 23 Felsen (≈ 230 Stein); Mine 6 Felsen, 3,4 Kupfererz (≈ 34 Kupfer, p10 = 0); damit tragen die Level allein die Kosten nicht, deshalb Plantage und Adern.
- Annahme: Die Kapazität der Insel ist die Summe aus 300 je Hub und 300 je Lager (🧑 hat „Burg als Basislager, Lager erweitern“ gewählt, die Summenbildung über Hubs ist nicht gesondert bestätigt); Startwerte für das Lager (50 Stein + 20 Gold, 8 s) sind ein Vorschlag.
- Messung vor BR1 (2026-10-07) und vorbereitete Begründung von HP und Kosten je Gebäude (B-015): `zielkorridore.md` › „Balancing-Runde Wirtschaft (BR1)“; beschlossen wird in BR1.2/BR1.3.
- Stufe 4 und 5 hängen an `stufen.md` § 1 (Insel 1 mit fünf Stufen; Endboss in der tiefsten): `stufen.md` und `game-design.md` sind angeglichen.
