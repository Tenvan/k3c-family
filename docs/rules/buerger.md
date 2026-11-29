# Regelwerk: Bürger, Berufe, Upgrades und Truppen-Limit

Beschlossen von 🧑 im Workshop R3.3 am 2026-10-02 (Grundlage: [`archiv/ist-monarch-buerger.md`](archiv/ist-monarch-buerger.md); Rahmen: [`monarch.md`](monarch.md), [`wirtschaft.md`](wirtschaft.md), [`materialien-gebaeude.md`](materialien-gebaeude.md)).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. Werte sind **Startwerte**, Feintuning mit dem Balancing-Tester (B-099).
**Kampf (B-926, 🧑 2026-11-15):** Kämpfer verlieren bei Treffern die Waffe und werden Bürger, die Kaskade bis zum Landstreicher entfällt, Truppen rücken je nach Kampfvariante zum Angriff aus; verbindlich [`kampf.md`](kampf.md) §§ 3, 4 (dort gehen Widersprüche vor).
Zielkorridore gelten im Standardszenario **Normal, Wald-Start, 2 Spieler, Bot „sparsam“, je 100 Seeds**. Alles Material kommt aus dem Insel-Vorrat, Gold zahlen die Spieler. Jede Regel gilt für 2+ Spieler.
**Begriffe** (Q63, 2026-10-04): **Bürger** sind alle Figuren des Hubs, **Truppen** nur die Kämpfer (Bogenschützen, Krieger, Elite). Code-Namen wie `World.Troops` (alle Hub-Figuren) bleiben als Ausnahme.

## 1. Figuren

| Figur | Entstehung | Aufgabe | Werte (`data/troops.json`) |
|---|---|---|---|
| **Landstreicher** | im Camp (max. 2, Nachwuchs 25 s; Welt Standard: 2 neue je Tag und Stufe, B-1246, [`wirtschaft.md`](wirtschaft.md)) und an der Taverne (bei jedem `dawn` einer, solange dort weniger als 2 stehen, Wanderradius 6; Q30, 2026-10-04) | wandert; eine Münze macht ihn zum Bauern; wird nicht angegriffen (Q67, 2026-10-04) | HP 30, Tempo 1,5 |
| **Bauer** | Landstreicher + 1 Gold | sammelt, holt Waffen (nur ohne Gegner in 8 Units, `kampf.md` § 4) und Hämmer; **baut und repariert nur mit Hammer** (dann Handwerker); bei Gefahr oder nach einem Treffer in der Burg | HP 40, Tempo 3 |
| **Bogenschütze** | Bauer + Bogen (Bogner) | Posten auf Turm oder hinter der äußersten Mauer, schießt | HP 50, Schaden 15, Reichweite 10 |
| **Krieger** | Bauer + Schwert (Werkstatt) | Nahkampf an der Frontlinie: Posten hinter der **äußersten gebauten Sperre** – mit Tor zwischen Mauer und Tor, ohne Tor hinter der Mauer; Posten sind keine Bauplätze, sie leiten sich von der äußersten Linie ab, innere Linien bekommen keine Krieger (Q46, Q54, 2026-10-04; ändert Q38); Seitenverteilung wie bei Bogenschützen (Startwert; Q38) | HP 100, Schaden 20, Reichweite 1 |
| **Elite-Bogenschütze / -Krieger** | Upgrade in der Schmiede | wie oben, stärker | HP 75 / 150, Schaden 23 / 30 |
| **Bergmann** | Bauer, Ausbildung 20 Gold | an Adern, Fels und Kupfererz, +50 % Abbaurate; zählt als einer der höchstens 2 Bauern an einer Ader (Q35, 2026-10-04) | wie Bauer |
| **Baumeister** | Bauer, Ausbildung 20 Gold | baut und repariert +50 % schneller | wie Bauer |
| **Handwerker** (B-950, ECO1.4/B-1194) | Bauer + Werkzeuggürtel (Hammer, Spitzhacke, Axt): Start (`data/hub.json` › `startTroops.craftsman`, Standard 1, je Welt übersteuerbar), Hammer aus der Werkstatt (Handwerkerbedarf) oder vom Boden | **baut, baut aus, repariert, rodet Bäume und haut Fels und Adern** (native Regel; ohne Gürtel sammelt nur der Bergmann an Fels und Adern, ohne native Regeln wie Go jeder Bauer); ein Bauer ohne Gürtel arbeitet nie an Gebäuden und Gelände; holt weder Waffe noch zweiten Gürtel; fällt er, bleibt der Hammer liegen, ein Bauer ohne Werkzeug holt ihn (nur ohne Gegner in 8 Units, B-929) | wie Bauer |
| **Geselle** | Bauer, Ausbildung 30 Gold, in der Werkstatt (1–2; Beruf `craftsman`, vor B-950 „Handwerker“ genannt) | stellt in der Werkstatt Schwerter und Hämmer her, je Geselle +50 % Tempo | wie Bauer |
| **Händler** | einer je Insel, im Hub der Tiefe 0 bei Hub-Mitte +8; kommt bei `dawn` alle 3 Tage, mit Taverne auf der Insel alle 2 Tage, bleibt einen Tag (Q36, 2026-10-04) | tauscht Material gegen Gold und umgekehrt (10 Material = 5 Gold) an den Zahlzielen „Kaufen“ und „Verkaufen“; ein Material je Besuch, per `w.rng` aus den freigeschalteten (Q36, 2026-10-04) | – (Daten bei SIM) |
| **Besondere Figur der Welt** (B-972; Einsiedler, Feld `hermit` der Welt) | genau eine Hütte je Insel mit **mindestens zwei Stufen**, in **Stufe 2 (Tiefe 1)** am Rand, der am weitesten vom Abgang (der Hub-Mitte der Stufe) entfernt ist, 10 bis 16 Units vom Rand nach innen (`hut` in `data/hermits.json`, vorläufig); Position deterministisch aus dem Insel-Seed (`k3c-rng`), Level-Generator unverändert. Eine Insel mit nur einer Stufe hat keine Figur. Je Welt: **Schwertschmied** (`swordsmith`, Sengoku), **Priesterin** (`priestess`, Nil); **Walfänger** ist geplant (Polar-Welt, noch keine Welt). `standard` und `britannien` haben keine. Vorläufig | **einmalig je Insel**: Ein Monarch wirft an der Hütte (Reichweite 2,5 Units) mit der Zahlen-Taste `price` Münzen auf einmal ein (vorläufig 20; wer von zwei Monarchen zahlt, ist egal; zahlen beide im selben Takt, zahlt der mit dem kleineren Spielerindex); die Hütte nimmt erst ab Hub-Stufe 2 an (`hubSite.hubLevel`). Damit beginnt sofort der Bau ihres Bauwerks auf dem festen Hub-Platz `hermitHall` (`materialien-gebaeude.md` § 3.2). Der Weg der Figur in den Hub ist **nur Anzeige**: sie ist kein Besucher, kann nicht angegriffen werden und stirbt nicht. Zu wenig Münzen: keine Zahlung, nichts wird abgezogen; zweite Zahlung: abgelehnt, die Hütte ist leer. **Abgrenzung zum Händler:** Der Händler tauscht wiederholt Material gegen Gold; die besondere Figur verkauft genau einmal ein Bauwerk mit Dauerbonus. Ob bezahlt ist, steht im Spielstand (`hermitPaid`, Version 12, RU62.10) und bleibt wahr, auch wenn das Bauwerk zerstört wird; der Bauplatz zeigt Bau oder Gebäude. Geht Stufe 2 vor der Zahlung verloren, ist die Hütte erst nach der Rückeroberung der Stufe wieder erreichbar | `data/hermits.json` (je Figur `id`, `building`, `price`, `buildSeconds`, `hp`, Bonus-Werte; angelegt mit RU62.10), Welt-Feld `hermit` folgt nach RU41 (bis dahin `worlds` in `hermits.json`, `welten.md` § 2); Sim `k3c-sim/src/hermit/` (RU62.10) |

Begründung: Bürger sind Arbeiter und Verteidiger; Spezialisierungen der Bauern statt vieler neuer Figuren. Handwerker und Händler erweitern Wirtschaft und Truppenaufbau. Berufe sind auf die Arbeit festgelegt, **Umschulung kostet erneut**. Daten: `data/troops.json` › neue Figuren und Berufe (SIM legt an).

## 2. Kosten (Startwerte)

| Posten | Kosten | Wo |
|---|---|---|
| Landstreicher → Bauer | 1 Gold | Camp, Taverne |
| Bogen | 50 Holz + 20 Gold | Bogner (bis 3 im Waffenregal; B-951) |
| Schwert | 50 Holz + 20 Gold | Werkstatt (bis 3 im Waffenregal) |
| Werkzeuggürtel (ECO1.3, B-1193; Hammer, Spitzhacke und Axt; im Code weiter `hammer`) | 30 Holz + 10 Stein + 3 Gold (native Regel, `unit/hammer.rs › belt_cost`; ohne native Regeln wie Go der Hammer aus `buildings.json › workshop.hammerCost`) | Werkstatt (Handwerkerbedarf; bis 3 im Regal; B-951) |
| Elite-Bogenschütze | 100 Stein + 50 Gold | Schmiede (Hub-Stufe 3) |
| Elite-Krieger | 100 Kupfer + 50 Gold | Schmiede |
| Rüstungs-Upgrade | 100 Eisen + 100 Gold je Stufe; **2 Stufen** (ab Hub-Stufe 4 und 5), +20 % / +40 % auf die Basis-HP; wirkt sofort auf alle Kämpfer (`MaxHP` und `HP` steigen gleich, keine Vollheilung); Bauern und Landstreicher ohne Rüstung (Q37, 2026-10-04) | Rüstkammer (Hub-Stufe 4) |
| Bergmann, Baumeister | je 20 Gold | Werkstatt |
| Geselle (Beruf `craftsman`) | 30 Gold | Werkstatt |
| Händler-Tausch | 10 Material = 5 Gold | beim Händler |

**Herstellungszeiten** (Startwerte; Q35, 2026-10-04): Bogen und Schwert 10 s, Hammer 8 s, Elite-Upgrade 20 s, Rüstungsstufe 30 s; je Geselle +50 % Tempo (höchstens 2), nur bei den Angeboten der Werkstatt; Elite-Upgrade, Rüstungsstufe und Bogen ohne Gesellen-Bonus. Jedes Angebot hat ein eigenes Zahlziel als Anhang mit festem `dx` am Gebäude, das mit dem Bau entsteht; das Schwert-Zahlziel liegt an der Werkstatt bei `dx +4` (Q34, Q52, Q53, 2026-10-04; `materialien-gebaeude.md` § 3).

Daten: `data/troops.json` (Kosten), `data/buildings.json`. Die Kosten der Gebäude selbst: `materialien-gebaeude.md`.

## 3. Entwicklung, Limit, Verhalten

| Regel | Begründung | Zielkorridor |
|---|---|---|
| **Kein Level und keine aktiven Skills für Bürger.** Entwicklung nur über Upgrades der Gebäude (Elite in der Schmiede, Rüstung in der Rüstkammer) und über Berufe. | Wie beim Monarchen: weniger Mechanik. | Zeitpunkt des ersten Elite-Upgrades: vor Tag 10 in 40–70 % (Kennzahl fehlt, B-099) |
| **Truppen-Limit je Hub:** Basis **10**, Kaserne **+10**; es zählen nur **Kämpfer** (Bogenschützen, Krieger, auch Elite). Bauern, Berufe, Handwerker, Händler und Landstreicher zählen nicht. Geprüft **beim Waffe-Holen** an genau einer Stelle (Bogen und Schwert): bei vollem Limit bleibt die Waffe im Regal; Landstreicher werden weiter zu Bauern (Q29, 2026-10-04). | Adern und Handwerk bleiben besetzbar; jede Stufe hat ihre eigene Besatzung. | Kämpfer je Hub zu Tagesbeginn: Tag 3 ≥ 4, Tag 6 ≥ 8 in ≥ 70 % (aus `World.Troops`) |
| **Verhalten:** Bauern (auch Bergleute an Adern) fliehen bei Gefahr in die Burg, Adern ruhen; Kämpfer halten Posten und schießen oder kämpfen in Reichweite. **Ein aktiver Vorstoß** gibt es nur nach `kampf.md` § 3: Soldaten in Gruppen (Standard) bzw. Trupp hinter dem Banner (`general`); Bogenschützen bleiben bei `groups` auf Posten. **Handwerker** (mit Hammer) arbeiten ab Sonnenaufgang auch dann, wenn noch Gegner leben; Schutz suchen sie nur nachts oder bei Feindkontakt (Gegner in 8 Units, B-1253). Ziele bei oder hinter einem solchen Gegner nehmen sie nicht an (Bau außerhalb von Ausbau und Vorposten ausgenommen). | Die Spieler bestimmen den Angriff (B-926, 🧑 2026-11-15). | – |
| **Heilung:** nur am **Heilplatz** (Truppen, also Kämpfer, in Reichweite, immer, auch im Kampf; der Monarch hat keine HP mehr, `kampf.md` § 5; Startwerte 5 HP/s, Radius 6; Q32, 2026-10-04) und durch den Heiler-Skill; **keine Regeneration**. | Der Heilplatz hat Gewicht. | Verluste je Welle: Median höchstens 25 % der Kämpfer (Kennzahl fehlt, B-099) |
| **Verlust statt Tod** (Q67, 2026-10-04; **geändert 🧑 2026-11-15, B-928, `kampf.md` § 4**): Bürger sterben nicht. Ein Treffer, der die HP auf 0 bringt (Annahme, `kampf.md` § 9), kostet **Kämpfer und Berufe die Ausrüstung**: Sie **fällt zu Boden**, der Bürger wird **Bauer** (bleibt rekrutiert, volle HP, zählt nicht mehr zum Truppen-Limit; der Gruppenführer verliert Schild und Waffe, das Schild fällt nicht zu Boden). **Die Kaskade bis zum Landstreicher entfällt:** Ein getroffener **Bauer** lässt keine Münze fallen und wird kein Landstreicher, er **flieht zur Burg**, ohne Statusverlust. **Landstreicher werden nicht angegriffen.** Beim Burgfall wirkt Gold/Material- oder Stufenverlust (`stufen.md` § 4), kein Spielende. | Verlust hat Gewicht, lässt sich aber zurückholen. | Verluste je Welle: siehe Heilung (zählt künftig Entwaffnungen, `zielkorridore.md`) |
| **Ausrüstung am Boden** (Q68, Q69, 2026-10-04): Bürger heben sie auf wie eine Waffe im Regal (Abholauftrag), nur wenn kein Gegner innerhalb von 8 Units ist (`kampf.md` § 4). Ein **Gegner** kann sie aufheben und **zum Portal tragen**, dann ist sie verloren (in einer Stufe ohne Portale lässt er sie fallen, `kampf.md` § 2); wird er vorher getötet, fällt sie wieder zu Boden. **Elite-Waffen** fallen **mit ihrer Stufe**. | Der Verlust lässt sich abwenden. | – |
| **Ereignisse** (Q69, 2026-10-04; ersetzt Q39, Q64): `troopLost` entfällt. **`disarmed`** (Felder `kind`, `x`, `cause`), wenn ein Bürger seine Ausrüstung verliert; **`equipmentTaken`**, wenn ein Gegner Ausrüstung wegträgt. Ein Ereignis für „Bauer verliert Münze“ entfällt, der Bauer verliert keine Münze mehr. | Ereignisse heißen nach dem, was geschieht. | – |

## 4. Offen und Annahmen

- **Alle Startwerte** (Ausbildungskosten, +50 %-Boni, Händler-Rate und Rhythmus, Rüstungs-Upgrade, Korridore) sind Vorschläge des Agenten; 🧑 hat die Kosten mit „Vorschlag“ bestätigt, Händler-Rhythmus und Boni nicht gesondert.
- Händler: Ort, Ablauf, Kurs und Rhythmus sind beschlossen (Q36, 2026-10-04); die Figur zeigt B-126.
- Besondere Figur (B-972): Angebot, Ort und Bonus beschlossen (🧑 2026-11-15); Preis 20 Münzen und Bauzeit 20 s sind **vorläufig** (Balancing später); Assets und Anzeige B-1001, Auswahl im Welten-Editor B-1003. Sim umgesetzt in RU62.10 (Defaults von Claude, 🧑 prüft): Platz `hermitHall` bei -48 Units (einziger freier Versatz, den die Hub-Prüfung zulässt), Wiederaufbau eines zerstörten Bauwerks bei Tag ohne neue Zahlung in der Bauzeit.
- Offen: Bürger der Bosse-Stufen (Regelwerk III). Geklärt: Der Bergmann zählt als einer der 2 Bauern an einer Ader (Q35, 2026-10-04).
- Das Aktionen-Overlay (`monarch.md` § 4) zeigt auch die Bürger-Aktionen (Ausbilden, Tauschen, Upgrade).
