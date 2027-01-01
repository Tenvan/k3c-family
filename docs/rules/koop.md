# Regelwerk: Koop-Aktionen

Beschlossen von 🧑 in der Ideenrunde k3c-07 am 2026-11-15 (Ticket B-968, Sprint SI2; Rahmen: [`wirtschaft.md`](wirtschaft.md) § 2, [`monarch.md`](monarch.md), [`welten.md`](welten.md)).
Je Regel: **Regel · Begründung · Verweis auf `data/` · Zielkorridor**. Alle Werte sind **vorläufig** (Defaults, von 🧑 bestätigt; Balancing später).
**Grundsatz:** Basiswerte entsprechen Solo; der Koop-Bonus läuft nur über Multiplikator-Felder, nie über getrennte Koop-Werte.

## 1. Grundsatz Koop-Aktionen

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| Eine **Koop-Aktion** ist etwas, das nur mit zwei gesteuerten Monarchen derselben Stufe gemeinsam geht und dafür mehr bringt. | Das Zusammenspiel auf der Couch wird belohnt. | – | – |
| **Solo verliert nichts:** Ohne zweiten gesteuerten Monarchen gibt es die normale Variante der Aktion mit normalem Ertrag. | Solo bleibt vollwertig; Basiswerte = Solo. | – | – |
| Der Koop-Bonus ist ein **Multiplikator** auf den Solo-Wert (Feld in `data/coop.json`). | Koop-Werte nur über Multiplikator-Felder. | `data/coop.json` | – |
| **Zwei Monarchen genügen**, auch bei mehr als zwei Spielern. Ein Monarch ohne Krone zählt mit, solange er gesteuert wird. | Einfach und fair; Kronenverlust bestraft schon genug. | – | – |
| „**Gleichzeitig davor**“: zwei gesteuerte Monarchen derselben Stufe stehen im selben Tick im Aufheb-Radius des Ortes. Stehen sie in verschiedenen Stufen, bleibt der Ort zu. | Eindeutig prüfbar, Takt der Simulation. | – | – |
| Die Aktion berührt weder Level-Generator noch Spielstand; Kennzeichen werden berechnet, nicht gespeichert. | Keine Golden-/Spielstand-Änderung. | – | – |

## 2. Doppel-Truhe

| Regel | Begründung | Daten | Zielkorridor |
|---|---|---|---|
| Die **Doppel-Truhe** ist eine Truhe mit zwei Schlössern. Sie öffnet sich nur, wenn **beide Monarchen gleichzeitig davorstehen**. | Erste Koop-Aktion; zwingt zum gemeinsamen Gang. | – | – |
| **Kennzeichen:** Welche Truhe doppelt ist, berechnet die Simulation deterministisch aus Insel-Seed, Stufe und Position der Truhe (`engine/rng`, kein `math/rand`), im Mittel jede **`everyNth`-te** Truhe. Der Level-Generator bleibt unverändert, das Kennzeichen wird nicht gespeichert. | Gleicher Seed, gleiche Doppel-Truhen; keine Änderung an Golden und Spielstand. | `data/coop.json` › `doubleChest.everyNth` (vorläufig 4) | Anteil der Doppel-Truhen etwa 1/`everyNth` über viele Seeds |
| Das Kennzeichen **wirkt nur bei mindestens zwei gesteuerten Monarchen**. Sonst verhält sich die Truhe wie eine normale: Öffnen allein, normales Gold. | Solo verliert nichts. | – | – |
| **Steht nur ein Monarch davor**, bleibt die Truhe zu und zeigt, dass der zweite fehlt; der Zustand nennt je wartender Doppel-Truhe den Monarchen, der davorsteht (Grundlage für das leuchtende Schloss, B-998). | Der Spieler versteht, worauf die Truhe wartet. | Zustand `World::coop.chests` (je wirksame Doppel-Truhe `id`, `x`, `double`, `waiting` = Index des Wartenden) | – |
| **Beute:** Gold = normales Truhen-Gold × **`goldFactor`**, als **Fontäne** ausgeworfen (wie B-953); beide sammeln, was sie erwischen. | Deutlich mehr Gold als eine normale Truhe; gemeinsames Sammeln. | `data/economy.json` › `chestGold` (Basis), `data/coop.json` › `doubleChest.goldFactor` (vorläufig 3), Fontäne `engine/sim/economy_fountain.go` | Gold je Doppel-Truhe = `goldFactor` × normale Truhe |
| **Zusatz für beide:** Was eine normale Truhe dem Öffner zusätzlich gibt (Skill-Punkt, `chestSkillPoint`), bekommen **beide** Monarchen (zwei Aufrufe von `chest_skill_point`, die Doppel-Truhe zählt also als zwei geöffnete Truhen für `chestEvery`). | Beide haben die Truhe geöffnet. | `data/economy.json` › `chestSkillPoint` | – |
| **Schwankende Spielerzahl:** Geht ein Spieler, während Doppel-Truhen ungeöffnet sind, verhalten sie sich wie normale Truhen und öffnen sich für den verbliebenen Monarchen allein; kommt wieder ein zweiter Spieler, sind sie wieder Doppel-Truhen. | Kein Spieler wird durch das Gehen des anderen ausgesperrt. | – | – |
| **Stufe ohne Truhe** hat keine Doppel-Truhe. | Kennzeichen hängt an einer Truhe. | – | – |

## 3. Begleiter der Spieler 3 und 4

Beschlossen von 🧑 am 2026-12-23 und 2026-12-30 (B-1333, Sprint KO1): Fähigkeiten, Wechsel per Taste mit 3 s Wartezeit, automatischer Wechsel an der Bildgrenze. Nur mit nativen Regeln. Alle Werte stehen in `data/companion.json` und sind **vorläufig**. „Annahme“ heißt: nach dem Spielgefühl von Kingdom Two Crowns entschieden, 🧑 prüft im Spiel.

| Regel | Begründung | Daten | Herkunft |
|---|---|---|---|
| Spieler 3 und 4 steuern je einen **Begleiter**. Er ist immer bei einem der zwei Monarchen, auf derselben Insel und Ebene. Es gibt keinen dritten Monarchen und keine dritte Bildhälfte. | Koop am selben Fernseher ohne kleineres Bild. | `max` | 🧑 |
| Wer dazukommt, landet beim gesteuerten Monarchen mit den wenigsten Begleitern, sonst beim ersten. | Beide Seiten bekommen Hilfe. | – | Annahme |
| **Wechsel per Taste:** Er steht sofort neben dem anderen Monarchen, danach wartet er `swapWaitSeconds` bis zum nächsten Wechsel. | Schnell helfen, wo es brennt. | `swapWaitSeconds` | 🧑 |
| **Bildgrenze:** Weiter als `limitUnits` kommt er nicht von seinem Monarchen weg. Läuft er dort weiter nach außen, springt er zum anderen Monarchen; während der Wartezeit bleibt er an der Grenze stehen. | Das Bild zieht sich nur in festem Rahmen auf. | `limitUnits`, `viewMarginUnits` | 🧑 |
| **Nur ein gesteuerter Monarch:** kein Wechsel, er bleibt an der Grenze stehen. | Solo mit Helfer funktioniert. | – | 🧑 |
| Zieht der Monarch davon, zieht er den Begleiter an der Grenze mit. Ohne Eingabe läuft der Begleiter nach kurzer Zeit von selbst zu ihm, außer er hilft gerade beim Bauen. | Niemand geht verloren, das Bild zieht sich wieder zusammen. | `followAfterSeconds`, `followUnits`, `snapUnits` | Annahme |
| Wechselt der Monarch Ebene oder Insel, kommt der Begleiter mit. Geht der Spieler seines Monarchen, wechselt er zum anderen. | Er gehört zum Monarchen. | – | 🧑, zweiter Satz Annahme |
| Verliert der Monarch die Krone, hilft der Begleiter weiter bei ihm. Die Krone selbst hebt er nicht auf. | Gerade dann braucht es Schutz; die Krone bleibt Sache der Monarchen. | – | 🧑, zweiter Satz Annahme |
| **Kämpfen:** eine Taste. Steht ein Gegner nah, schlägt er zu, sonst schießt er auf den nächsten in Bogenreichweite. | Eine Taste reicht für Mitspieler ohne Übung. | `melee`, `bow` | Annahme |
| **Münzen:** eigener kleiner Beutel, anfangs leer. Er sammelt, was am Boden liegt; steht ein Monarch dabei, sammelt der zuerst. Er zahlt jeden Bau und Ausbau mit, auch Treppe, Schiff und Schnellreiseportal; besondere Bauten entstehen mit dem Hub-Ausbau, den er mitbezahlt. Dazu Bäume, Berufe, Waffen und Schilde. | Er hilft, wo Münzen fehlen. | `purseMax` | 🧑 |
| **Benutzen und Auslösen** bleibt den Monarchen: Treppe gehen, ablegen und beladen, Trommel schlagen, Meister anwerben, Schwert im Stein ziehen, Platz an der Tafelrunde, Reittier, Händler, Einsiedler, Horn und Banner. Auch Truhen und Skill-Punkte sammeln nur sie. Seine Münze fällt dort zu Boden. | Er führt nicht. | – | Annahme |
| **Gold des Monarchen:** Was er durch einen Treffer verliert oder als Anzahlung zurückbekommt, lässt der Begleiter liegen, solange der Monarch es noch nicht wieder nehmen darf. Hingeworfenes Gold ist eine Übergabe und geht sofort. | Helfen ist kein Klauen. | – | Annahme |
| **Übergabe:** Ohne Zahlziel fällt die Münze zu Boden, der andere hebt sie auf. | Wie zwischen zwei Monarchen. | – | Annahme |
| **Heilen:** Ein Druck heilt eigene Leute im Umkreis und weckt einen benommenen Mitbegleiter. Ist niemand verletzt, geschieht nichts und die Wartezeit läuft nicht. | Der Monarch hat keine HP. | `heal` | Annahme |
| **Bauen:** Steht er still an einer Baustelle, an der gerade gearbeitet wird, geht es schneller. Allein baut er nicht. | Bürger bleiben nötig. | `build` | Annahme |
| **Treffer:** Er hat keine Krone und stirbt nicht. Ein Treffer kostet Münzen, die zu Boden fallen; danach ist er kurz benommen (keine Eingabe) und noch etwas länger kein Ziel. | Fehler kosten, beenden aber nie das Spiel. | `hit` | Annahme |
| Begleiter zählen nicht als Spieler: Wellengröße, Tageseinkommen, Koop-Aktionen und das Ablegen des Schiffs richten sich nach den Monarchen. | Mitspielen macht es nicht schwerer. | – | Annahme |
| Verlässt er das Spiel, fallen seine Münzen zu Boden. Bricht nur die Verbindung ab oder wird geladen, wartet er mit seinem Beutel unsichtbar bei seinem Monarchen, bis er wieder gesteuert wird. | Nichts geht verloren. | – | Annahme |

## 4. Offen und Annahmen

- **Vorläufige Defaults (🧑 2026-11-15 bestätigt):** `doubleChest.goldFactor` 3, `doubleChest.everyNth` 4 (RU62.3); Balancing später. Die Felder stehen in `data/coop.json` ; die Doppel-Truhe gibt es nur in Welten mit `features.coop` in der Welt-Datei (heute `sengoku` und `nil`).
- Zwei Monarchen genügen bei mehr als zwei Spielern; Monarch ohne Krone zählt mit; Kennzeichen bleibt bei Spielerwechsel, wirkt nur bei zwei gesteuerten Monarchen.
- Anzeige (Asset, leuchtendes Schloss) steht in B-998, nicht hier.
- **Spätere Kandidaten, nicht beschlossen:** gemeinsam bezahlen und bauen, gemeinsamer Angriff, besondere Beute (Ausrüstung, Material), Truppe als zweiter Schlüssel.
- Kennzahlen fehlen (Anteil Doppel-Truhen, Öffnungen je Lauf); eine Messung bleibt dem Balancing vorbehalten.
