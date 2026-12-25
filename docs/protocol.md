# Protokoll v11

> **Stand nach B-887 (WR1, 2026-11-14):** Spielserver (`cmd/k3c-server`), WebSocket-Schicht (`engine/net`) und
> Browser-Client sind entfernt (Entscheidung B-850, das Spiel ist nativ, Entscheidung 008). Es gibt keine Verbindung,
> kein `hello` und keine Versionsprüfung mehr. Das Dokument bleibt als Referenz für Zustand, Ereignisse und
> Spielstand-Felder, die `engine/room` und das native Spiel weiter verwenden (die Beispiele unter `testdata/protocol/` sind mit WR2 entfallen, B-897; sie stehen in der Git-Historie).
> Neue Felder werden hier nicht mehr nachgetragen.

**Änderungen gegenüber v10 (KB5.2, Version 11, B-675):** Status-Effekte im Zustand (siehe *Status-Effekte*): Spieler
tragen `auras` (wirkende Passive mit Radius); die schon vorhandenen Felder `enemies[].stun`, `slow`, `slowFor`, `tauntId`,
`tauntFor`, `players[].shield`, `shieldFor`, `lastStandFor` und die Liste `storms` sind jetzt Vertrag. Der Client zeichnet
sie ab KB5.3. `hello.v` muss 11 sein; ein v10-Client erhält `version`. Beispiel: `s2c-snapshot-status.json`.

**Änderungen gegenüber v9 (KB5.1, Version 10, B-674):** Neues Ereignis `skillCast` (`from` Spieler-ID, `skill`
Skill-ID, `x` Wirkort, `radius` in Units) bei jedem Wirken eines aktiven Skills. Flächenzauber (fireball, iceWall,
lightningStorm, meteor) melden den Ort ihres Ziels und ihren Radius, alle anderen Skills den Ort des Monarchen mit
`radius` 0; ohne Ziel bleibt es bei `castFailed`. Der Client zeichnet Skill-Effekte nur noch aus diesem Ereignis (nicht
mehr aus dem Anstieg von `cooldowns`), deshalb lehnt der Server einen v9-Client mit `version` ab. `hello.v` muss 10
sein. Beispiel: `s2c-snapshot-rueckmeldung.json`.

**Änderungen gegenüber v8 (BD9.1, Version 9, B-604, B-581):** Jeder Eintrag von `rooms[]` nennt zusätzlich `world`
(Welt-ID des Raums, wie `joined.world`). Neu ist `POST /api/room/close?slot=NAME` (siehe *HTTP: Raum schließen*): Der
offene Raum speichert, seine Geräte bekommen `room_closed` und gehen zurück zur Raumliste. `hello.v` muss 9 sein; ein
v8-Client erhält `version`. Beispiel: `s2c-rooms.json`.

**Nachgetragen ohne neue Version (W11.3, B-410):** `actions` kennt `{ "action": "train", "profession" }` (Ausbilden am Berufs-Angebot) und `{ "action": "trade", "side", "resource" }` (Tauschen am Händler; Beispiel `s2c-snapshot-wirtschaft.json`). Anzeige im Client ab W11.4.

**Nachgetragen ohne neue Version (W11.2, B-208, B-408):** `sites[].hubLevel` (Platz-Stufe); unbezahlte Plätze über Hub-Stufe + 1 fehlen im Zustand (siehe *Wirtschaft*). Ein älterer Client ignoriert das Feld und zeichnet weniger Plätze.

**Nachgetragen ohne neue Version (TR4.2, B-352):** `create` und `join` nehmen das optionale Feld `observe: true`: Das
Gerät tritt als **Beobachter** ohne Platz bei, `slots` entfällt (wird ignoriert). Es bekommt `joined` mit `you: []`,
`seats` und `level`/`snap`/`delta` jeder Stufe, in der ein Monarch steht (ohne Monarchen die Startstufe), belegt aber
keinen Monarchen; `taken`/`free` der Raumliste ändern sich nicht. `input`, `addSlot`, `pause` und `dev` eines Beobachters ergeben
`bad_request` (Log 🚫). Er zählt nicht als verbundenes Gerät: Ein Raum nur mit Beobachtern rechnet keine Schritte (wie
ein leerer, `running` false), wird aber erst aufgeräumt, wenn auch der letzte Beobachter gegangen ist. Tritt ein Gerät
mit Plätzen als Beobachter neu bei, sind seine Monarchen sofort frei. Gedacht für `sim_test` mit Clients (Workbench);
ein älterer Server ignoriert das Feld und lehnt die leeren `slots` mit `bad_request` ab. Beispiele:
`c2s-join-observe.json`, `c2s-create-observe.json`.

```json
{ "t": "join", "room": "KRNZ", "observe": true }
```


**Nachgetragen ohne neue Version (W12.2, B-470):** `cycle.phase` in `snap`/`delta` kennt den neuen Wert `dawn`
(Morgengrauen): Der Zyklus läuft `day` → `dusk` → `night` → `dawn` → `day` (siehe *Tageszeit*). Das Ereignis `dawn` fällt
bei Beginn der Phase `dawn`, nicht mehr bei Beginn des Tages; der Wechsel `dawn` → `day` meldet nichts. Ein älterer Client
zeichnet die unbekannte Phase wie `night`. Beispiel: `s2c-snapshot-delta-dawn.json`.

**Nachgetragen ohne neue Version (SK3, B-577):** Spieler in `snap`/`delta` tragen optional `stealthFor` (Sekunden unsichtbar nach Smoke Bomb; fehlt = sichtbar). Neue Skill-IDs `backstab`, `smokeBomb` in `skills`, `slots` und `actions`. Ein älterer Client ignoriert das Feld.

**Nachgetragen ohne neue Version (KB3, B-563):** `actions` kennt `{ "action": "lair" }`: ein lebender Spieler ist näher als `lair.noticeUnits` (`data/bosses.json`) am Bau eines wartenden Endbosses (`sim.AtLair`; nicht ausgelöst, nicht besiegt). Ein älterer Client ignoriert den Eintrag.

**Nachgetragen ohne neue Version (WZ27, B-517):** Gegner im Snapshot tragen optional `guard: true` (Wache eines Gegnerlagers, steht am Heimatpunkt, ohne Wirkung auf Wellen). Der Spielstand ist Version 9 (`guardsCleared` je Insel; Version 8 lädt weiter).

**Änderungen gegenüber v7 (BD3.1, Version 8, B-214):** Neue Geräte-Nachrichten `pause` und `resume` ohne Felder, nur im
Raum (sonst `bad_request`). `pause` hält das Gerät an, `resume` setzt es fort; ein zweites `pause` und ein `resume` ohne
Pause ändern nichts. Wirkung ([`rules/bedienung.md`](rules/bedienung.md) § 1): Ist das pausierte Gerät das einzige
verbundene im Raum (Couch-Raum), rechnet der Raum keine Schritte, sendet aber weiter je Tick einen Zustand (unverändert,
`delta` fast leer). Sind weitere Geräte verbunden, läuft der Raum weiter; die Monarchen des pausierten Geräts stehen still
(Eingaben zählen nicht) und sind höchstens 60 s (1800 Ticks) geschützt: Gegner wählen sie nicht als Ziel, Schaden trifft
sie nicht; danach sind sie verwundbar und stehen weiter still. Bricht die Verbindung ab, endet die Pause (Frist laut
*Wiederverbinden*). Eine Rückmeldung im Zustand gibt es nicht (B-529). `hello.v` muss 8 sein; ein v7-Client erhält
`version`. Beispiele: `c2s-pause.json`, `c2s-resume.json`.

```json
{ "t": "pause" }
{ "t": "resume" }
```

**Nachgetragen ohne neue Version (TS1.4, B-507):** Fehler-Code `restarting` („Server startet neu“) an alle Geräte,
bevor der Server wegen geänderter Dateien neu startet (siehe *Neustart des Servers*). Ein älterer Client zeigt ihn wie
jeden unbekannten Code als Hinweis; die Version blieb 7.

**Änderungen gegenüber v6 (WZ18.5, Version 7, B-488):** `create` nimmt die optionale Welt-ID `world` (Muster
`^[a-z0-9][a-z0-9-]{0,31}$`, [`rules/welten.md`](rules/welten.md) § 4/6), nur bei `fresh: true`: Der neue Stand spielt
die erste Insel dieser Welt. Fehlt `world` (oder ist leer), gilt `standard`, alte Aufrufe ohne Feld funktionieren unverändert.
Eine andere Welt als `standard` gibt es nur im Dev-Mode des Servers (`K3C_DEV`), sonst `forbidden`; eine unbekannte oder
ungültige Welt (keine Datei unter `K3C_WORLDS_DIR`, ID passt nicht zum Muster, Welt-Datei besteht die Prüfung nicht) ergibt
den neuen Code `world_unknown`, die Ursache steht im Log. Bei `fresh: false` wird `world` ignoriert: Ein Spielstand lädt in
seiner gespeicherten Welt (Fehler dort ebenfalls `world_unknown` bzw. `forbidden`). `joined` nennt immer die Welt-ID des
Raums in `world` (auch `standard`). Der Client setzt `world` aus dem URL-Parameter `?world=` von `game.html`. `hello.v` muss
7 sein; ein v6-Client erhält `version`. Beispiele: `c2s-create-world.json`, `s2c-joined.json`.

```json
{ "t": "create", "save": "nord", "fresh": true, "depth": 0, "world": "nordmeer", "slots": [0] }
{ "t": "joined", "room": "KRNZ", "name": "nord", "world": "nordmeer", "you": [{ "slot": 0, "monarch": 0, "depth": 0, "stage": 0 }] }
```

**Optionales Feld `create.seed` (BT1, B-095, bleibt Version 6):** Text, höchstens 64 Zeichen (Unicode-Zeichen, wie `GET /api/level`),
nur bei `fresh: true`. Er ist der Seed des neuen Stands und trennt ihn vom Namen des Spielstands; fehlt `seed` (oder ist leer),
bleibt der Name der Seed wie bisher, alte Clients funktionieren unverändert. Ein längerer Seed ergibt `bad_request`, ebenso eine
unbekannte Startstufe `depth`. Bei `fresh: false` wird `seed` ignoriert. Beispiel: `c2s-create-seed.json`; Level zu Seed und
Tiefe liefert auch `GET /api/level?seed=…&biome=…`.

**Optionales Feld `level.layout.backdrops` (GEB18, B-618, Version bleibt):** Liste von Hintergrund-Varianten (1 …) je Kachel
von 24 Units im Raum der Hintergrund-Schicht, Länge ⌈`widthUnits`/24⌉ + 1, benachbarte Einträge verschieden; der Server würfelt
sie aus dem eigenen Strom `<biom>:<seed>:backdrop` (gleicher Seed, gleiche Folge). Kachel k jeder Schicht zeigt Variante
`backdrops[k]`; fehlt das Feld (Biom ohne Varianten, alter Server), zeigt der Client überall Variante 1. Beispiel: `s2c-level.json`.

**Änderungen gegenüber v5 (K4, Version 6, B-154, B-345):** `snap`/`delta` nennen Endboss-Phase und Warnkreis
(`enemies[].phase`, `enemies[].warn`), aktive Nacht-Events mit Restzeit (`nightEvents`) und den Wechselpunkt zur
nächsten Insel (`islandSwitch`); siehe *Kampf: Bosse, Events, Inselwechsel*. Wechselt der Raum die Insel, beginnt jeder
Strom des Geräts neu mit `level` und `snap` (kein `delta` über den Wechsel). Keine neuen Nachrichten, keine
Wechsel-Bestätigung: Der Wechsel entsteht durch Anwesenheit am Wechselpunkt. `hello.v` muss 6 sein; ein v5-Client
erhält `version`. Dev-Seite: Aktion `grade` (siehe *HTTP: Dungeon-Master-Seite*).

**Änderungen gegenüber v4 (W5, Version 5, B-153, B-283):** `snap`/`delta` nennen den Wirtschaftsstand (`stockMax`, `hubLevel`, `hubUpgrade`, `danger`, `merchant`, `drops`, Berufe der Bürger; siehe *Wirtschaft: Hub, Lager, Wartegrund, Händler*) und die Ereignisse `revived`, `disarmed`, `equipmentTaken`. Keine neuen Nachrichten: Hub-Ausbau, Tausch beim Händler und Berufswahl bleiben Bezahlen am Ort über `input.pay` (B-330). `hello.v` muss 5 sein; ein v4-Client erhält `version`. Nachgetragen ohne neue Version (W10.2, B-332): `fighters` und `troopLimit` im Zustand, Zusatzfelder wie `crownFallen.cause`. Ebenso additiv (GEB17.4, B-592): `hubStep`, `hubUpgrade.steps` und der Wartegrund `hubUpgrade.state` = `waitingNextIsland` (Beispiel `testdata/protocol/s2c-snapshot-wirtschaft.json`).

**Änderungen in v4 (S2.4, B-176):** Ein Gerät bekommt Level und Zustand **jeder** Stufe, in der einer seiner Slots
steht, je Stufe ein eigener Strom. `level`, `snap` und `delta` tragen auf oberster Ebene `stage` (Index der Stufe auf
der Insel, 0…n−1, Schlüssel des Stroms); `you[]` in `joined` und `seats` nennt je Platz `stage`. `depth` bleibt in
`level`, `s` und `you[]`. Regeln: *Mehrere Stufen je Gerät*. Die Version bleibt 4: S2.1 und S2.4 erhöhen sie gemeinsam
einmal (kein Release dazwischen, ein v4-Client ohne `stage` wurde nie ausgeliefert).

**Änderungen gegenüber v3 (S2.1, Version 4, B-123):** `input.p[]` nimmt `attack` (gehalten = Schlag) und `skill`
(Skill-Slot 1–4, 0 = keiner); neue Nachrichten `learn` und `respec`. Jeder Spieler in `players[]` von `snap`/`delta`
nennt `skills`, `slots`, `cooldowns`, `attackCooldown` (fehlen, solange leer bzw. 0), dazu immer `points` und
`actions` (siehe *Skills und Aktionen*). `hello.v` muss 4 sein; ein v3-Client erhält `version`.

**Änderungen gegenüber v2 (SP14.2, Version 3):** `you[]` in `joined` und `seats` nennt je Platz die `depth` (Tiefe der Stufe
des Monarchen, denn jedes Gerät sieht die Stufe seines ersten Monarchen und Spieler anderer Stufen fehlen im Zustand: der
Client sucht Spieler nach `index`, nicht nach Position). `create` nimmt die optionalen Strings `grade`
(`dev|easy|normal|hard|ultra`), `goal` (`endboss|gold|days|mineAll|buildAll`) und `defeat` (`resources|stage|lost`); fehlend
heißt Standard. Der Server prüft sie beim Anlegen eines neuen Stands (SP14.3): Fehlende Felder bekommen den Standard (Grad: `dev` im
Dev-Mode, sonst `normal`; `goal`/`defeat` je Grad), ein unbekannter Wert oder `dev` ohne Dev-Mode (`K3C_DEV=0`) ergibt
`bad_request`. Die Optionen stehen im Spielstand; für einen vorhandenen Stand (`fresh` false) werden sie ignoriert, ein
gespeicherter Grad `dev` wird im Live-Modus beim Laden auf `normal` gesetzt. `rooms[]`
nennt zusätzlich den `grade` des Raums. In v3 musste `hello.v` 3 sein.

Stand: 2026-09-30 · Sprint SP02 · [Entscheidung 002](decisions/002-protokoll-v2.md) · Zielbild: [Entscheidung 001](decisions/001-server-engine-go.md)

## Überblick

Der Go-Server rechnet alle Spiele. Jedes Spiel läuft in einem **Raum**. Browser sind reine Clients: Sie schicken die
Eingaben ihrer lokalen Spieler und zeichnen, was der Server schickt. Ein Gerät kann mehrere lokale Spieler haben
(Couch-Koop an der Xbox), mehrere Geräte teilen sich einen Raum (Online-Koop im Heimnetz), und mehrere Räume laufen
gleichzeitig.

Dieses Dokument legt das Raummodell fest. Es setzt die Beschlüsse von 🧑 vom 2026-09-30 um (Sprint-README SP02 ›
Regeln, Nummern 1–4 unten in Klammern). Protokoll v1 (`src/online/`) läuft unverändert weiter, bis SP07/SP08 v2 umsetzen.

## Begriffe

| Begriff | Bedeutung |
|---|---|
| **Raum** | Ein laufendes Spiel: eine Welt (Kampagne mit allen Stufen), ein Spielstand, ein Code. Tickt unabhängig von anderen Räumen. |
| **Code** | Kurze Kennung eines Raums: 4 Großbuchstaben ohne `I` und `O` (z. B. `KRNZ`). Vergibt der Server beim Erstellen, eindeutig solange der Raum lebt. |
| **Gerät** | Ein Browser mit Verbindung zum Server. Hat eine dauerhafte **Geräte-ID** (zufällig erzeugt, im `localStorage` gespeichert, deshalb gleich für alle Tabs desselben Browsers), damit es sich nach einem Abbruch wiedererkennen lässt. |
| **lokaler Spieler** | Ein Spieler an einem Gerät mit eigener Eingabe (Controller, Tastatur, Touch). Heißt auf dem Gerät **Slot** 0–3. |
| **Monarch** | Die Figur eines Spielers in der Welt, Index 0–3. Ein Monarch ist **besetzt** (gehört genau einem Paar Gerät + Slot), **wartend** (sein Gerät ist abgebrochen, höchstens 60 s) oder **frei**. |
| **Spielstand** | Gespeicherter Zustand einer Kampagne unter einem Namen (heute `saves/<name>.json`). Ein Raum ist genau ein Spielstand. |

Ein wartender oder freier Monarch bleibt in der Welt stehen und behält Münzen und Besitz. Er bewegt sich nicht.
Für den **Stufenwechsel** zählen nur besetzte Monarchen: Stehen alle besetzten am Ausgang, reisen freie und wartende
mit (Entscheidung 🧑 2026-09-30, Umsetzung B-059).

## Raumliste und Code

(Beschluss 1) Der Server liefert jedem verbundenen Gerät eine **Raumliste**, im Heimnetz ist nichts geheim.
Je Raum: Code, Name, Stufe, besetzte und freie Plätze, ob er gerade läuft oder pausiert. Die Liste ändert sich,
wenn ein Raum entsteht, verschwindet oder ein Platz sich ändert; Geräte ohne Raum bekommen die neue Liste geschickt.

Zusätzlich kann ein Gerät einem Raum **direkt per Code** beitreten, z. B. über einen Link mit dem Code in der URL
(Parameter legt SP08 fest). Der **Name** eines Raums ist der Name seines Spielstands.

## Beitreten

**Raum erstellen:** Jedes Gerät darf einen Raum erstellen. Es wählt einen neuen Spielstand (Name, Startstufe) oder
einen gespeicherten. Der Name passt zu `^[a-z0-9-]{1,32}$` (wie heute `server/saves.mjs`). Der Server prüft in dieser
Reihenfolge und hört beim ersten Treffer auf:

1. Ein Slot 4 oder höher → `too_many_slots`; sonst ungültige Nachricht, Name oder Slots → `bad_request`.
2. Der Spielstand ist schon in einem Raum offen: bei *gespeichert* wird diesem Raum beigetreten (ein Spielstand läuft
   nie doppelt), bei *neu* `save_exists`.
3. *Neu*, aber unter dem Namen liegt schon ein Spielstand → `save_exists`. *Gespeichert*, aber es gibt keinen →
   `save_not_found`.
4. Es sind schon 4 Räume offen → `too_many_rooms`.
5. Der Server erstellt den Raum, vergibt den Code und schickt ihn mit.

**Raum beitreten** (aus der Liste oder per Code):

1. Das Gerät nennt Geräte-ID, Code und die Slots seiner lokalen Spieler (mindestens einer).
2. Der Server prüft die Grenzen (siehe *Grenzen*). Passt es nicht, antwortet er mit einem Fehler und nimmt keinen
   Slot auf (alles oder nichts).
3. Jeder Slot bekommt einen Monarchen: zuerst einen freien, dabei bevorzugt den, den dasselbe Gerät mit demselben
   Slot zuletzt hatte, sonst den mit dem kleinsten Index; gibt es keinen freien, entsteht ein neuer.
4. Der Server schickt die Zuordnung Slot → Monarch, das Level und einen vollen Zustand. Danach laufende Zustände.

Ein Raum ohne verbundenes Gerät ist **pausiert**: Die Welt tickt nicht. Sobald ein Gerät beitritt, läuft sie weiter.

## Lokale Spieler hinzufügen/entfernen

Ein Gerät im Raum kann jederzeit einen Slot **hinzufügen** (z. B. zweiter Controller drückt A). Der Slot bekommt einen
Monarchen nach Schritt 3 oben, sofern die Grenzen es erlauben. Einen Slot **entfernen** macht dessen Monarchen sofort
frei; die anderen Slots desselben Geräts bleiben unberührt. Entfernt ein Gerät seinen letzten Slot, verlässt es den
Raum (siehe unten).

## Verlassen und Abbruch

- **Verlassen** (bewusst, z. B. Home-Button): Alle Monarchen des Geräts werden **sofort frei**.
- **Abbruch** (Verbindung weg, ohne Abmeldung): (Beschluss 3) Die Monarchen des Geräts werden **wartend** und stehen
  still. Nach **60 s** ohne Rückkehr werden sie frei.
- Ist danach kein Gerät mehr verbunden, ist der Raum pausiert und leer. Der Raum speichert sofort (siehe
  *Spielstand*). Bleibt er **10 min** leer, speichert er erneut und wird aufgeräumt; sein Code wird frei.

Beide Fristen (60 s, 10 min) laufen nach der Wanduhr des Servers, auch während der Raum pausiert ist.

## Wiederverbinden

(Beschluss 3) Ein Gerät, das nach einem Abbruch mit derselben Geräte-ID und demselben Code zurückkommt:

- **binnen 60 s:** Jeder genannte Slot bekommt den Monarchen zurück, den (Gerät, Slot) zuletzt hatte, und steuert
  weiter. Monarchen von Slots, die das Gerät nicht mehr nennt, werden sofort frei; zusätzliche Slots werden wie beim
  Hinzufügen behandelt. Der Server schickt Zuordnung, Level und einen vollen Zustand wie beim Beitreten.
- **nach 60 s:** Seine Plätze sind frei. Es tritt ganz normal neu bei. Weil beim Beitreten der Monarch bevorzugt wird,
  den (Gerät, Slot) zuletzt hatte, bekommt es seine alten Monarchen zurück, sofern kein anderes Gerät sie inzwischen
  übernommen hat.
- **nach dem Aufräumen:** Der Code ist unbekannt (Fehler). Der Spielstand ist gespeichert, das Gerät kann ihn über
  *Raum erstellen* wieder öffnen.

Tritt eine Geräte-ID einem Raum bei, in dem sie noch als verbunden gilt (z. B. zweiter Tab im selben Browser oder die
alte Verbindung ist noch nicht als abgebrochen erkannt), ersetzt die neue Verbindung die alte: Die alte bekommt den
Fehler `replaced` und wird geschlossen. Ein Gerät, das `replaced` bekommt, verbindet sich **nicht** automatisch neu,
sonst verdrängen sich zwei Tabs gegenseitig.

## Grenzen

(Beschluss 2) Der Server setzt durch:

| Grenze | Wert | Folge |
|---|---|---|
| Monarchen pro Raum | 4 | Ein Raum hat höchstens 4 Monarchen (besetzt, wartend oder frei) und damit höchstens 4 Geräte. |
| lokale Spieler pro Gerät | 4 | Slots 0–3. |
| Räume pro Server | 4 | Ein fünfter Raum wird nicht erstellt. |

Die Grenzen passen zum Raspberry Pi (SP11) und zur Snapshot-Schätzung für 4 Spieler (SP02.2). Heute (v1) sind es
8 Spieler pro Raum und keine Raum-Grenze.

## Spielstand

(Beschluss 4) Ein Raum ist genau ein Spielstand, ein Spielstand ist höchstens in einem Raum offen. Der Raum speichert
selbst, ohne Zutun der Geräte:

- bei jedem Stufenwechsel (Treppe),
- bei jedem Verlassen und Abbruch eines Geräts, auch wenn andere Geräte bleiben (B-147); beim letzten ist der Raum
  danach leer und pausiert,
- beim Aufräumen nach 10 min Leere,
- beim geordneten Beenden des Servers.

Ein Schreibfehler steht im Log (`💥 Spielstand nicht gespeichert`), der vorige Stand bleibt unverändert (atomares
Schreiben, `engine/store`), der Raum läuft weiter. Jede Speicherung loggt ihre Dauer (`ms`); über einem Tick (33 ms)
als Warnung. Ein Autospeicher-Takt und Speichern bei Tagesanbruch gibt es nicht (B-186).

Der Stand (Version 4, `engine/sim/island_save.go`) nennt neben der Welt `savedAt` (Zeitpunkt, ISO 8601), `day` (Tag)
und `phase` (`day`, `dusk`, `night`, `dawn`) beim Speichern sowie je Spieler die Tiefe seiner Stufe (`players[].depth`). `day`
und `phase` dienen nur der Anzeige; beim Laden gilt `time`. Ein Stand der Version 3 ohne die beiden Felder lädt weiter.

Ein Spielstand speichert die Welt, nicht die Monarchen und nicht die Zuordnung zu Geräten. Ein geöffneter Stand hat
zunächst **keinen** Monarchen; jeder entsteht beim Beitreten (Schritt 3). Gold gilt pro Index: Monarch n startet mit
dem gespeicherten Gold von Index n (wie heute `players[].gold` in `src/world/sim/campaign.ts`).

## Beispiel: 2 Controller an der Xbox + 1 Handy

1. Die Xbox (Gerät X) zeigt die Raumliste (leer) und erstellt einen Raum mit neuem Spielstand `familie`. Der Server
   vergibt Code `KRNZ`. Slot 0 (Controller 1) bekommt Monarch 0.
2. Controller 2 an der Xbox drückt A: X fügt Slot 1 hinzu → Monarch 1. Die Xbox zeigt Split-Screen.
3. Das Handy (Gerät H) sieht `KRNZ` `familie` mit 2 besetzten Plätzen in der Liste (oder öffnet den Link mit dem Code)
   und tritt mit Slot 0 bei → Monarch 2.
4. Das Handy verliert 10 s WLAN: Monarch 2 wird wartend und steht still, Xbox spielt weiter. H verbindet sich mit
   derselben Geräte-ID neu, bekommt Monarch 2 zurück und einen vollen Zustand.
5. Controller 2 verlässt das Spiel: X entfernt Slot 1, Monarch 1 wird frei und bleibt stehen. Slot 0 der Xbox und das
   Handy spielen weiter. Ein weiteres Gerät könnte jetzt beitreten und bekäme Monarch 1.

```mermaid
sequenceDiagram
  participant X as Xbox (Slots 0, 1)
  participant S as Server
  participant H as Handy (Slot 0)
  X->>S: Raum erstellen familie, Slot 0
  S-->>X: Code KRNZ, Slot 0 → Monarch 0, Level, voller Zustand
  X->>S: Slot 1 hinzufügen
  S-->>X: Slot 1 → Monarch 1
  H->>S: beitreten KRNZ, Slot 0
  S-->>H: Slot 0 → Monarch 2, Level, voller Zustand
  Note over H,S: 10 s ohne WLAN, Monarch 2 wartet
  H->>S: beitreten KRNZ (dieselbe Geräte-ID)
  S-->>H: Slot 0 → Monarch 2, Level, voller Zustand
  X->>S: Slot 1 entfernen
  Note over S: Monarch 1 ist frei
```

## Fehlerfälle

| Situation | Verhalten |
|---|---|
| Raum hat schon 4 Monarchen, keiner frei, Gerät will beitreten oder einen Slot hinzufügen | Fehler „Raum ist voll“, nichts wird aufgenommen; beim Beitreten bleibt das Gerät bei der Raumliste. |
| Gerät will einen 5. lokalen Spieler | Fehler „zu viele Spieler an diesem Gerät“, die bisherigen Slots bleiben. |
| Gerät will einen 5. Raum erstellen | Fehler „zu viele Räume“, das Gerät bleibt bei der Raumliste. |
| Unbekannter Code (nie vergeben oder aufgeräumt) | Fehler „Raum nicht gefunden“, das Gerät bleibt bei der Raumliste. |
| Neuer Spielstand unter einem Namen, den es schon gibt (gespeichert oder in einem Raum offen) | Fehler „Spielstand gibt es schon“, das Gerät bleibt bei der Raumliste. |
| Gespeicherter Spielstand, den es nicht gibt | Fehler „Spielstand nicht gefunden“, das Gerät bleibt bei der Raumliste. |
| Raum stürzt ab, ein Gerät schließt ihn (`POST /api/room/close`) oder der Server fährt herunter | Fehler „Raum ist geschlossen“ an alle Geräte im Raum; sie gehen zurück zur Raumliste (beim Herunterfahren schließt der Server danach die Verbindung). |
| Dieselbe Geräte-ID tritt demselben Raum über eine neue Verbindung bei | Die alte Verbindung bekommt „an anderer Stelle geöffnet“ und wird geschlossen, kein automatisches Neuverbinden (siehe *Wiederverbinden*). |
| Gerät kommt nach mehr als 60 s zurück | Kein Fehler: normales Beitreten, freie Monarchen desselben Geräts zuerst (siehe *Wiederverbinden*). |
| Falsche Protokoll-Version oder erste Nachricht ist kein gültiges `hello` | Fehler „veraltete Version, Seite neu laden“, der Server schließt die Verbindung. |
| Server startet wegen geänderter Dateien neu | Hinweis „Server startet neu“ an alle Geräte, nach 3 s „Raum ist geschlossen“ und Schließen wie beim Herunterfahren (siehe *Neustart des Servers*). |

Fehler beenden nie einen Raum und betreffen nie andere Räume; außer `room_closed` und `restarting` betreffen sie nur das eine Gerät.

### Neustart des Servers

(TS1.4, B-507) Der Server beobachtet immer `data/**` und `public/` (Grafiken, Sound), die das Asset-Studio schreibt; er
selbst schreibt dort nie. Nach einer Änderung wartet er 2 s Ruhe ab (mehrere Dateien ergeben einen Neustart) und prüft
den neuen Stand. Ist er ungültig, läuft der Server mit dem alten Stand weiter (Fehler im Log). Sonst:

1. `error` mit Code `restarting` an jedes verbundene Gerät, in der Raumliste wie im Raum; Raum und Verbindung bleiben.
   Der Client zeigt den Hinweis im Spiel und behält ihn bis zum nächsten `welcome`.
2. Nach 3 s fährt der Server herunter wie bei einem Signal: Alle Räume speichern, `room_closed`, die Verbindung schließt.
3. Vor dem Herunterfahren merkt sich der Server die offenen Räume (Code und Spielstand, ohne Test-Räume) in
   `restart-rooms.state` im Spielstand-Ordner; der neue Prozess lädt die Daten von der Platte und öffnet diese Räume
   mit demselben Code wieder (ohne Gerät, Frist `EmptyFor` ab dem Öffnen), die Datei wird gelöscht (WZ25.1, B-508).
   Das Gerät behält seinen Raum, verbindet sich neu (siehe *Wiederverbinden*) und tritt dem Raum mit `join` und
   demselben Code bei, ohne Raumliste. Gibt es den Raum nicht mehr (Spielstand fehlt, Absturz), antwortet der Server mit
   `room_not_found` und das Gerät landet in der Raumliste; der Spielstand lässt sich über *Raum erstellen* öffnen.

## Nachrichten

**Transport:** JSON-Texte über WebSocket unter `/ws`, eine Nachricht pro Frame, Feld `t` = Typ. WebSocket liefert
vollständig und in Reihenfolge, deshalb braucht es keine Wiederholung und keine Lückenerkennung.

**Version:** Das Feld `v` steht nur im Handschlag (`hello`, `welcome`), nicht in jeder Nachricht. Die Version gilt für
die ganze Verbindung; jede weitere Nachricht damit auszustatten kostet bei 30 Snapshots pro Sekunde nur Bytes.
Erste Nachricht nach dem Verbinden ist immer `hello`. Ist sie kein gültiges `hello` (kein JSON, anderer Typ, Feld
fehlt, `v` nicht 9), antwortet der Server mit `version` und schließt: Ein alter v1-Client schickt zuerst `join`, ein
v7-Client schickt `v: 7`.

**Takt:** Ein laufender Raum tickt mit **30 Hz** und schickt jedem seiner Geräte pro Tick und Stufe des Geräts höchstens
einen Zustand (`snap` oder `delta`, Stufen aufsteigend). Ein pausierter Raum schickt nichts. Geräte schicken `input`
sofort, sobald sich die Eingabe eines Slots ändert (im Client mindestens 8 ms Abstand, `INPUT_MIN_GAP_MS`, also bis zu
einer je Bild), und sonst mindestens alle 500 ms zur Bestätigung. Der Server rechnet mit der zuletzt empfangenen Eingabe
und begrenzt die Rate nicht (B-279).

**Langsame Geräte (B-278):** Kommt ein Gerät mit dem Lesen nicht nach, ersetzt der Server einen noch nicht gesendeten
Zustand durch den neueren **derselben Stufe**: `tick` darf springen, und `events` des neuen Zustands enthält die
Ereignisse der übersprungenen Ticks dieser Stufe (höchstens 256, die ältesten fallen weg). Ein `delta` gilt immer
relativ zum **zuletzt an dieses Gerät gesendeten** Zustand seiner Stufe, nicht zum Zustand des vorigen Ticks. `ack` ist
das höchste `seq`, das im gesendeten Zustand verrechnet ist. Getrennt wird erst, wenn sich 64 andere Nachrichten stauen;
das zählt als Abbruch.

| Nachricht | Richtung | Wann | Felder | Beispiel |
|---|---|---|---|---|
| `hello` | Gerät → Server | als erste Nachricht | `v` Protokoll-Version (9), `device` Geräte-ID (≤ 64 Zeichen) | `c2s-hello.json` |
| `welcome` | Server → Gerät | Antwort auf passendes `hello` | `v`, `tickHz`, `limits` (Grenzen aus *Grenzen*) | `s2c-welcome.json` |
| `rooms` | Server → Gerät | nach `welcome`, sobald das Gerät wieder in keinem Raum ist, und bei jeder Änderung, solange es in keinem Raum ist | `rooms[]`: `code`, `name`, `depth`, `grade`, `taken` (besetzt + wartend), `free` (4 − `taken`), `running`, `world` (Welt-ID, ab v9) | `s2c-rooms.json` |
| `create` | Gerät → Server | Raum erstellen | `save` Name des Spielstands (`^[a-z0-9-]{1,32}$`), `fresh` neu (true) oder gespeicherten laden, `depth` Startstufe (nur bei `fresh`), `slots[]`, optional `grade`, `goal`, `defeat` (siehe oben), optional `seed` (nur bei `fresh`, höchstens 64 Zeichen, sonst gilt der Name), optional `world` (Welt-ID, nur bei `fresh`, fehlt = `standard`, eine andere nur im Dev-Mode; v7), optional `observe` (Beobachter ohne Platz, dann ohne `slots`; B-352) | `c2s-create.json`, `c2s-create-seed.json`, `c2s-create-world.json`, `c2s-create-observe.json` |
| `join` | Gerät → Server | Raum beitreten oder wiederverbinden | `room` Code, `slots[]`; oder `observe: true` ohne `slots` (Beobachter ohne Platz, B-352) | `c2s-join.json`, `c2s-join-observe.json` |
| `joined` | Server → Gerät | nach erfolgreichem `create`/`join` | `room`, `name`, `world` (Welt-ID des Raums, v7), `you[]`: `slot` → `monarch`, `depth`, `stage` | `s2c-joined.json` |
| `level` | Server → Gerät | nach `joined` und sobald eine Stufe für das Gerät neu ist, vor dem ersten Zustand der Stufe | `stage`, `depth`, `layout` (Level: Biom-ID, Breite, Chunks, Objekte, optional `backdrops`) | `s2c-level.json` |
| `snap` | Server → Gerät | voller Zustand einer Stufe: nach ihrem `level` (Beitreten, Wiederverbinden, Stufenwechsel) | `stage`, `tick`, `ack`, `s` (Zustand der Welt ohne Statisches, mit `events` und `depth`) | `s2c-snapshot-full.json`, `s2c-snapshot-wirtschaft.json`, `s2c-snapshot-boss.json`, `s2c-snapshot-event.json` |
| `delta` | Server → Gerät | jeder weitere Tick, je Stufe | `stage`, `tick`, `ack`, `s` (nur Änderungen zum zuletzt gesendeten Zustand dieser Stufe) | `s2c-snapshot-delta.json`, `s2c-snapshot-delta-dropped.json` |
| `seats` | Server → alle Geräte im Raum | wenn sich eine Zuordnung, ein Monarch-Zustand oder eine Stufe ändert | `you[]` (eigene Slots mit `monarch`, `depth` und `stage`), `monarchs[]` je Index `taken`/`waiting`/`free` | `s2c-seats.json` |
| `addSlot` | Gerät → Server | lokaler Spieler kommt dazu | `slot` 0–3 | `c2s-add-slot.json` |
| `removeSlot` | Gerät → Server | lokaler Spieler geht | `slot` | `c2s-remove-slot.json` |
| `input` | Gerät → Server | Eingabe hat sich geändert, sonst mindestens alle 500 ms, höchstens eine pro Tick | `seq` fortlaufend je Verbindung, `p[]`: `slot`, `moveX` (−1…1), `sprint`, `pay`, `attack` (fehlt = false), `skill` (0–4, fehlt = 0) | `c2s-input.json` |
| `learn` | Gerät → Server | Skill lernen, im Raum | `slot` (vom Gerät), `skill` Skill-ID aus `data/monarch.json › skills` | `c2s-learn.json` |
| `respec` | Gerät → Server | Skill-Verteilung zurücksetzen, im Raum | `slot` (vom Gerät) | `c2s-respec.json` |
| `leave` | Gerät → Server | Raum bewusst verlassen | – | `c2s-leave.json` |
| `pause` | Gerät → Server | Gerät pausiert (Pause-Menü offen), im Raum; v8 | – | `c2s-pause.json` |
| `resume` | Gerät → Server | Gerät setzt fort, im Raum; v8 | – | `c2s-resume.json` |
| `dev` | Gerät → Server | nur im Dev-Mode (siehe *Dev-Aktionen*), im Raum | `action` und je Aktion: `gold` `slot`, `amount`; `material` `slot`, `resource`, `amount`; `timescale` `factor`; `pause` `paused`; `castleFall` `slot`; `boss` `slot`, `boss`; `event` `event`; `bossPhase`, `night` ohne Felder; `spawn` `slot`, `kind` (`enemy`, `troop`), `unit`, `amount` | `c2s-dev-gold.json`, `c2s-dev-material.json`, `c2s-dev-timescale.json`, `c2s-dev-pause.json`, `c2s-dev-castlefall.json`, `c2s-dev-boss.json`, `c2s-dev-bossphase.json`, `c2s-dev-event.json`, `c2s-dev-night.json`, `c2s-dev-spawn.json` |
| `error` | Server → Gerät | Fehlerfall, siehe Codes | `code`, `message` (deutsch, für die Anzeige) | `s2c-error.json`, `s2c-error-forbidden.json` |

Die Beispiele stammen aus dem Ablauf *2 Controller an der Xbox + 1 Handy*; `level`, `snap` und `delta` sind aus der
heutigen TS-Simulation erzeugt (Seed `familie`, 3 Spieler, Tick 299/300). **Außerhalb des Ablaufs:** der zweite Raum
`BWTQ` in `s2c-rooms.json` (zeigt einen pausierten Raum), `s2c-error.json` (`room_full` kommt im Ablauf nicht vor) sowie
`c2s-dev-*.json` und `s2c-error-forbidden.json` (Dev-Aktionen) sowie `s2c-snapshot-wirtschaft.json` (siehe *Wirtschaft*).

**Zustand und Delta:** `s` in `snap` hat die Felder der Welt ohne `seed`, `biome`, `level`, `rng`, `widthUnits`
(wie v1), dazu `events` des Ticks (leer: `[]`) und `depth`, die Stufe des Zustands (gleich `level.depth`).
`delta` enthält nur geänderte Felder; ein Feld, das fehlt, ist unverändert. Listen mit `id` (`players`, `coins`,
`troops`, `nodes`, `sites`, `enemies`, `projectiles`, `pickups`, `drops`) stehen als `{ "set": [geänderte oder neue Einträge],
"del": [entfernte ids] }`. Alles ohne `id` (einfache Werte, Objekte wie `cycle`, `castle`, `stock`, `travel`, Listen
wie `camps`, `portals`, `spawnQueue`) steht bei einer Änderung ganz darin. `null` ist ein Wert (z. B. `travel` endet),
kein Löschen. Felder, die im vorigen Zustand standen und jetzt fehlen (z. B. `merchant`, `drops`), nennt `delta` in
`unset` (Namen, sortiert, `events` und `eventsDropped` nie); der Client entfernt sie. Fehlt keins, fehlt `unset`. Fehlt `events`, gab es im
Tick keine; fehlt `eventsDropped`, ist es 0 (beide gelten nur für ihren Zustand). `seq` zählt je Verbindung ab 1, nach einem Wiederverbinden also
neu. `ack` ist das höchste `seq`, das der Server von **dieser** Verbindung verrechnet hat (Grundlage für eine spätere
Vorhersage, B-039).

**Tageszeit (`cycle`, B-470):** `phase` ist `day`, `dusk`, `night` oder `dawn` (Tag, Dämmerung, Nacht, Morgengrauen, in
dieser Reihenfolge; Dauern aus `data/biomes/*.json` › `cycle`, Wald 6/2/4/2 min). `day` zählt ab 1; die Nacht gehört zum
Tag davor, das Morgengrauen schon zum neuen Tag. `progress` (0…1) und `secondsLeft` gelten je Phase. Bei Beginn von
`dawn` meldet die Stufe das Ereignis `dawn` mit dem neuen `day` (Gold je Spieler, Taverne, Händler, Gegner ziehen ab,
Nacht-Events enden); `night` kommt bei Beginn der Nacht, `dusk` bei Beginn der Dämmerung, der Beginn des Tages meldet
nichts. Unter Tage (Aggressionspool) läuft derselbe Zyklus der Oberwelt weiter. Ein Client behandelt eine unbekannte
Phase wie `night`. Beispiel: `s2c-snapshot-delta-dawn.json` (Wald, Tick 21600 = 720 s, Beginn des Morgengrauens von Tag 2).

### Mehrere Stufen je Gerät

(S2.4, B-176) Ein Gerät bekommt einen Strom je Stufe, in der mindestens einer seiner Slots steht (`you[].stage`); ein
Gerät ohne Slots bekommt keinen. Stufen ohne eigenen Slot kommen nie an.

- **Reihenfolge:** je Tick und Stufe genau ein `snap` oder `delta`, Stufen aufsteigend nach `stage`. Je Stufe gilt
  `level` → `snap` → `delta` …; der Client hält Zustand und `delta` je `stage` getrennt und verwirft ein `delta` ohne
  `snap` seiner Stufe.
- **Neue Stufe:** Kommt ein Slot in eine Stufe, die das Gerät noch nicht hat, beginnt ihr Strom mit `level` und `snap`
  vor dem ersten `delta`.
- **Ende eines Stroms:** keine eigene Nachricht. Verlässt der letzte Slot des Geräts eine Stufe, kommen für sie keine
  Zustände mehr; `seats` (nach jedem Stufenwechsel gesendet) nennt die Stufen der Slots, der Client verwirft Ströme, die
  dort nicht mehr vorkommen. Kommt ein Slot zurück, beginnt der Strom wieder mit `level` und `snap`.
- **Wiederverbinden:** `level` und `snap` aller Stufen des Geräts, aufsteigend, danach `seats`.
- **Inselwechsel** (v6, B-345): Meldet die Sim `islandSwitch.ready`, tauscht der Raum im selben Tick die Insel. Geräte
  und Slots bleiben, alle Spieler stehen in Stufe 0 der neuen Insel. Das Gerät bekommt zuerst ein letztes `delta` je
  Stufe der alten Insel mit den Ereignissen ihres letzten Ticks (darunter `islandSwitch` in der Stufe des Wechselpunkts,
  B-385), danach `seats`, `level` und `snap` der neuen Insel (kein `delta` über den Wechsel). Auf der letzten Insel gibt
  es keinen Wechsel. Das Ziel (Etappen, B-961) steht in `islandSwitch.targets`/`choice`; die Wahl ist die Aktion
  `Room.ChooseIsland(device, peer, slot, islandId)` (nur gekrönt, nur am offenen Wechselpunkt, nur aus `targets`; Ablehnung
  `SkillError`/`bad_request`); mehrere Wahlen im selben Takt: höchster Spieler-Index.
- **Neue Slots** (`addSlot`, Beitreten) kommen in die Stufe des kleinsten Slots des Geräts.
- **Client heute:** `RoomClient.level` und `takeFrames()` liefern die Stufe des kleinsten eigenen Slots,
  `stages()`, `levelOf(stage)` und `takeFramesOf(stage)` die übrigen (Kamera je Stufe: B-106).

**Level-Übertragung:** Ab SP09 hat der Browser keinen Level-Generator mehr. Deshalb schickt der Server das Level
(`level`) statt nur den Seed. Biom-Werte (Farben, Namen) liest der Client aus `data/` über die Biom-ID.

### Skills und Aktionen

Schlag, Skills und Pool rechnet die Simulation (`engine/sim/monarch.go`, `skills.go`, Regeln `docs/rules/monarch.md`).
Eingaben sind **gehalten**: `attack` true schlägt, sobald der Schlag bereit ist (`attackCooldown` 0); `skill` n
(1–4) feuert den Skill in Slot n in jedem Tick, in dem er bereit ist. `skill` außerhalb 0–4 ist `bad_request`, die
ganze `input` wird verworfen (`ack` bleibt).

`learn` ruft das Lernen der Sim (ein Punkt je Skill, jeder Skill einmal, Tier-Gating; aktive Skills belegen den
ersten freien Slot), `respec` setzt Skills und Slots zurück (nur am Tag an der Burg). Erfolg hat keine eigene Antwort,
der nächste Zustand zeigt die Änderung; jede Ablehnung ist `bad_request`.

Felder je Spieler in `players[]` von `snap` und `delta`:

| Feld | Bedeutung | fehlt |
|---|---|---|
| `skills` | gelernte Skill-IDs in Lernreihenfolge | keine gelernt |
| `slots` | aktive Skills in Slot 1–4 (Index 0–3, `""` = frei) | keine belegt |
| `cooldowns` | Abklingzeit je Slot in Sekunden (Index wie `slots`) | alle 0 |
| `attackCooldown` | Sekunden bis zum nächsten Schlag | 0 |
| `stealthFor` | Sekunden unsichtbar (Smoke Bomb): kein Ziel der Gegner, kein Schaden | 0 |
| `points` | verfügbare Punkte: Pool der Insel (`skillPoints`) minus gelernte Skills, vom Server berechnet | nie |
| `actions` | gültige Aktionen am Ort des Spielers, vom Server berechnet, Liste (leer: `[]`) | nie |

`actions` nennt nur, was der Spieler **an seinem Ort** jetzt tun kann, in fester Reihenfolge: `{ "action": "attack" }`
(lebt, Schlag bereit), `{ "action": "skill", "slot": n, "skill": id }` je belegtem, bereitem Slot (lebt; `slot` wie
`input.p[].skill`), `{ "action": "learn", "skills": [id, …] }` mit den Skills, die der Spieler jetzt lernen darf
(Punkte frei, nicht gelernt, Tier-Gating; nach ID sortiert, von `sim.LearnableSkills` berechnet; fehlt, wenn keiner
lernbar ist; B-285). Ein älterer Server sendet `learn` ohne `skills` bei `points` > 0, der Client behandelt dann jeden
ungelernten Skill als lernbar. Dann `{ "action": "respec" }` (lebt, `sim.CanRespec` erlaubt: Tag und an der
Burg, auch ohne gelernte Skills; B-495), `{ "action": "train", "profession": "miner" | "builder" | "craftsman" }`
(Ausbilden: lebt, hat Gold, das Zahlziel am Ort ist ein bezahlbares Berufs-Angebot; `sim.TrainAt`; B-410) oder
`{ "action": "trade", "side": "buy" | "sell", "resource": id }` (Tauschen am Händler: Kaufen mit Gold und Platz im
Lager, Verkaufen mit genug `resource` im Vorrat; `sim.TradeAt`; B-410; höchstens einer der beiden, Bezahlen bleibt
`input.pay`) und zuletzt `{ "action": "lair" }` (lebt, am Bau des wartenden Endbosses: näher als `lair.noticeUnits`, Ankunft innerhalb `lair.triggerUnits` löst ihn aus; B-563; der Client zeigt eine Zeile ohne Taste). Die Liste nennt keine Taste,
die Belegung gehört dem Client. Grabstein und Wiederbeleben kommen später (W5, B-120). Unbekannte Aktionen ignoriert der Client mit Log (W11.4).

### Wirtschaft: Hub, Lager, Wartegrund, Händler

(W5.1, B-153) Die Simulation rechnet alle Werte (`engine/sim`, Regeln `docs/rules/materialien-gebaeude.md`,
`docs/rules/buerger.md`); der Zustand nennt Zahlen und Namen, keine Regeln und keine Texte. Ein Feld, das fehlt, heißt
„nicht vorhanden“ (kein Händler, kein Beruf, kein Ausbau); ein älterer Server sendet die Felder gar nicht, der Client
behandelt sie deshalb alle als optional. Im `delta` stehen sie wie jedes Feld ohne `id` bei einer Änderung ganz (außer
`drops`, Liste mit `id`); fehlt eins jetzt, steht es in `unset`. Mengen sind Stück, Gold sind Münzen.

Felder oben in `s` (`stockMax`, `hubLevel`, `hubStep`, `hubUpgrade`, `danger`, `fighters`, `troopLimit` aus `sim.EconomyOf`, `engine/sim/economy_view.go`,
vom Server je Stufe abgelesen; die übrigen aus der Welt):

| Feld | Bedeutung | fehlt |
|---|---|---|
| `stock` | Vorrat der Insel je Rohstoff (`wood`, `stone`, `copper`, `iron`, `crystal`; Eisen und Kristall fehlen bei 0), alle Stufen gleich | nie |
| `stockMax` | Lager-Maximum je Rohstoff (ein Wert für alle) | ohne Insel (unbegrenzt) |
| `hubLevel` | Hub-Stufe 1 bis 5 | nie (älterer Server) |
| `hubStep` | laufender Ausbauschritt auf die nächste Hub-Stufe, 1 bis `hubUpgrade.steps` (GEB17.4, B-592, Regel `docs/rules/stufen.md` § 8); erst der letzte Schritt hebt `hubLevel` | auf Stufe 5 (wie `hubUpgrade`) |
| `hubUpgrade` | laufender Ausbauschritt auf die nächste Hub-Stufe: `gold` (Kosten), `material` (Kosten samt Material-Tor, Form wie `stock`), `paid` (bezahltes Gold), `steps` (Zahl der Schritte der Stufe), `state` (`waitingMaterial`, `waitingNextIsland` = Gold bezahlt, aber das Material-Tor fehlt im Vorrat, „Material der nächsten Insel“, `waitingWorker`; fehlt, solange Gold offen ist) | auf Stufe 5 |
| `danger` | `true`: Nacht oder Gegner da, Bau und Ausbau warten | keine Gefahr |
| `fighters` | Zahl der Kämpfer der Stufe (für „Kämpfer/Limit“; W10.2, B-332) | nie (älterer Server); 0 ist ein Wert |
| `troopLimit` | Truppen-Limit der Stufe (Regel `docs/rules/buerger.md` § 3, zerstörte Kaserne zählt nicht) | nie (älterer Server) |
| `merchant` | anwesender Händler: `resource` (sein Material), `leaves` (Tag der Abreise), `buyPaid` (Gold des laufenden Kaufs, fehlt bei 0), `raid` (`true`: dieser Besuch wird überfallen, Gegner greifen den Händler zuerst an; fehlt sonst), `hp`/`maxHp` (Lebenspunkte; bei 0 flieht er, KB2.3, B-381) | kein Händler (nur Tiefe 0) |
| `drops` | Ausrüstung am Boden, Liste mit `id`: `kind` (Figur oder Beruf), `x`, `workSite` (fehlt bei 0) | keine |
| `armorLevel` | Rüstungsstufe der Kämpfer des Hubs | 0 |

**Wartegrund je Bauplatz:** `sites[].state` (`unpaid`, `waitingMaterial`, `waitingWorker`, `built`) für den Bau,
`sites[].upgrade` (`waitingMaterial`, `waitingWorker`; fehlt ohne Ausbau oder solange Gold offen) mit `upgradePaid` und
`level` (fehlt = 1) für den Ausbau von Mauer und Turm, `hubUpgrade.state` für den Hub. `waitingWorker` heißt bei
`danger` „Gefahr“, sonst „kein Bauer“; den Text bildet der Client.

**Platz-Stufe und Sichtbarkeit (W11.2, B-208, B-408):** `sites[].hubLevel` ist die Hub-Stufe, ab der ein Platz
bezahlbar ist (`sim.SiteHubLevel`: Hub-Plätze nach `data/hub.json`, Mauer und Turm der Linie k ab k, Tor ab
`max(gateHubLevel, k)`). Der Zustand nennt unbezahlte Plätze nur bis zur nächsten Hub-Stufe (`hubLevel` ≤ Hub-Stufe + 1,
`sim.SiteVisible`); bezahlte, angezahlte, wartende und gebaute Plätze stehen immer darin. Steigt die Hub-Stufe, kommen
die Plätze der neuen nächsten Stufe im `delta` unter `sites.set`. Additiv, keine neue Version; ein älterer Server sendet
alle Plätze ohne `hubLevel`. Geprüft von `engine/net/sites_test.go`.

**Ruinen (WZ14, B-468):** `sites[].ruin` ist `true` an einer Ruine der Planung (`docs/rules/geplante-chunks.md` § 8),
auch nach Zerstörung und Wiederaufbau; sonst fehlt das Feld (additiv, Protokoll bleibt 7). Eine Ruine ist ein Platz wie
jeder andere (`state`, `hp`, `maxHp`, Ausbau); die Vorschau des Studios liefert sie mit. Geprüft von
`TestRuineInSnapUndDelta` und `TestRuineInDerVorschau` (`engine/net/ruin_test.go`).

**Bezahlbar und abbaubar (GEB16, B-587, B-588):** `sites[].payable` ist `true`, wenn der Platz gerade Münzen für Bau
oder Ausbau annimmt (gleiche Regel wie `input.pay`: `sim.SitePayable`), `nodes[].minable` ist `true`, wenn der Knoten
gerade eine Markier-Münze annimmt (sammelbar und nicht markiert: `sim.NodeMarkable`). Beide fehlen bei `false`
(additiv, Protokoll-Version unverändert); im Delta kommt der ganze Eintrag. Der Client zeigt Bau- und Abbau-Schild nur
danach und rechnet nichts nach; ein älterer Server ohne Felder zeigt kein Schild. Geprüft von `TestPayableUndMinable`
(`engine/net/payable_test.go`).

**Erst roden (B-636, B-652):** `sites[].clearing` ist `true`, wenn der Platz seine Hub-Stufe erreicht hat, aber im Freiraum noch Bäume oder Felsen stehen (Baumschule, Mauer, Turm: `sim.SiteNeedsClearing`); der Platz ist dann nicht `payable`. Fehlt bei `false` (additiv, Protokoll-Version unverändert); der Client zeigt „erst roden“ statt des Bau-Schilds (Darstellung kommt mit BS6, bis dahin zeigt er kein Schild). Geprüft von `TestBaumschuleErstNachDemRoden` (`engine/sim/building_plantation_test.go`) und `TestClearingImSnapshot` (`engine/net/payable_test.go`).

**Schiff (B-637, BS5):** Der Hafen-Chunk der Stufe 0 (`harbor`) trägt einen Bauplatz `sites[].kind = "ship"` (letzter Eintrag der Liste, ohne Hub-Stufe und Linie bezahlbar). Seine Abschnitte (Kiel, Rumpf, Segel aus `data/ship.json`) sind die Stufen des Platzes: `level` 1 bis 3, `upgrade` und `upgradePaid` zeigen den laufenden Abschnitt wie bei Mauer und Turm. Fertig ist das Schiff mit `level` 3 (gebaut, kein `upgrade`). Mit besiegtem Endboss und fertigem Schiff öffnet `islandSwitch.open` (Ereignis `islandGateOpen` mit dem `x` des Stegs; `islandSwitch` trägt `target`, die ID der Zielinsel, B-961); der Wechsel läuft, wenn alle lebenden Spieler am Steg stehen. Keine neuen Felder, Protokoll-Version unverändert. Geprüft von `TestSchiffInAbschnittenBauen`, `TestInselwechselBrauchtFertigesSchiff` und `TestSchiffSpielstandRundlauf` (`engine/sim/ship_test.go`).

**Berufe:** `troops[].profession` (`miner`, `builder`, `craftsman`; fehlt = keiner) und `troops[].workSite` (Site-ID
des Arbeitsplatzes, fehlt = keiner). Berufswahl, Tausch und Hub-Ausbau als Eingabe stehen in W5.2.

Beispiel: `s2c-snapshot-wirtschaft.json` (Insel `w5-wirtschaft`, 3 Stufen, 4 Spieler, Stufe 0, Tick 408; Zustand aus
`wirtschaftsInsel` in `engine/net/wirtschaft_test.go`: Hub-Ausbau bezahlt und wartet auf Material, Lager gebaut und
gefüllt, Händler da, ein Bauer mit Beruf; die drei Ereignisse in `events` sind von Hand ergänzt, siehe *Ereignisse*).
Geprüft von `TestWirtschaftZustand`, `TestWirtschaftDelta`, `TestKaempferZustandUndDelta`, `TestWirtschaftBeispiel` und
`src/online/clientEconomy.test.ts`.

**Knoten-Markierer (B-532):** `nodes[].markedBy` (Spieler-Index, additiv und optional) nennt den Spieler der letzten
Markier-Münze eines markierten Knotens; fehlt = unbekannt (nie markiert, Plantage, Spielstand ohne Angabe). Der Spielstand
speichert es additiv als `nodesMarkedBy` (`kind@x` → Index), die Spielstand-Version bleibt. Protokoll-Version unverändert.

### Fehler-Codes

| Code | Situation (siehe *Fehlerfälle*) | Verbindung |
|---|---|---|
| `room_full` | Raum hat 4 Monarchen, keiner frei | bleibt |
| `too_many_slots` | 5. lokaler Spieler (Slot 4 oder höher bei `create`, `join`, `addSlot`) | bleibt |
| `too_many_rooms` | 5. Raum | bleibt |
| `room_not_found` | unbekannter Code | bleibt |
| `save_exists` | `create` mit `fresh: true` und einem Namen, den es schon gibt | bleibt |
| `save_not_found` | `create` mit `fresh: false` und einem Namen, den es nicht gibt | bleibt |
| `room_closed` | Raum abgestürzt, von einem Gerät geschlossen oder Server fährt herunter; Gerät geht zurück zur Raumliste | bleibt (beim Herunterfahren: Server schließt) |
| `replaced` | dieselbe Geräte-ID ist demselben Raum über eine neue Verbindung beigetreten | Server schließt, kein automatisches Neuverbinden |
| `version` | erste Nachricht ist kein gültiges `hello` oder `v` ist nicht 9 | Server schließt |
| `forbidden` | `dev` ohne Dev-Mode am Server, `create` mit einer anderen Welt als `standard` ohne Dev-Mode; die Warnung steht im Log | bleibt, Nachricht wird verworfen |
| `restarting` | Server startet gleich neu (geänderte Dateien, siehe *Neustart des Servers*); danach folgt `room_closed` | bleibt (bis zum Herunterfahren) |
| `world_unknown` | `create` mit unbekannter oder ungültiger Welt (`world`) bzw. Spielstand in einer solchen Welt (v7) | bleibt |
| `bad_request` | kein gültiges JSON, unbekannter Typ, Feld fehlt, Name passt nicht zum Format, ungültiger Slot (doppelt, keine Zahl 0–3, bei `input`/`removeSlot` nicht vom Gerät, bei `addSlot` schon vergeben), ungültige Felder von `dev`, ungültiger Skill-Slot (`input.p[].skill` nicht 0–4), unbekannter Skill, abgelehntes `learn`/`respec` (Slot nicht vom Gerät, Feld fehlt, schon gelernt, keine Punkte, Tier-Gating, Respec nicht am Tag oder nicht an der Burg), Nachricht passt nicht zum Zustand (`input`, `addSlot`, `removeSlot`, `leave`, `dev`, `learn`, `respec` ohne Raum; `create`, `join` im Raum) | bleibt, Nachricht wird verworfen |

`bad_request` ist kein Fehlerfall aus dem Raummodell, sondern Schutz vor kaputten Clients. Die Rückkehr nach 60 s ist
kein Fehler und hat keinen Code.

### Dev-Aktionen

`dev` gibt es nur im Dev-Mode des Servers (`K3C_DEV`, vor einem Release aus). Ohne Dev-Mode antwortet der Server
`forbidden`, noch bevor er die Felder prüft, und warnt im Log. Mit Dev-Mode prüft er die Verbindung und die Felder
(`amount` ganze Zahl 1…1000); Ungültiges ergibt `bad_request`. Ein älterer Server kennt `dev` nicht und antwortet
`bad_request`; die Protokollversion blieb damit 3. Jede gelungene Aktion steht als Info „Dev-Aktion“ im Log (Gerät,
Aktion, Werte, Raum).

- `gold`: `amount` Münzen fallen beim Monarchen des eigenen `slot` (an seinem `x`) und werden wie normale Münzen
  aufgehoben, solange der Beutel nicht voll ist; der Rest bleibt liegen. Ein Slot, den das Gerät nicht hat, ist `bad_request`.
- `material`: `amount` von `resource` (`wood`, `stone`, `copper`, `iron`, `crystal`) in den Vorrat der Insel des
  Monarchen von `slot`, höchstens bis zum Lager-Maximum; der Rest wird verworfen, kein Fehler.
- `timescale`: `factor` 1, 2, 4 oder 8 (sonst `bad_request`) gilt für den ganzen Raum: Jeder Tick rechnet `factor`
  Schritte mit je 1/`tickHz` s und denselben Eingaben, der Zustand ist derselbe wie nach `factor` normalen Ticks.
  Verlässt das letzte Gerät den Raum (pausiert), ist der Faktor wieder 1; Beitreten beginnt mit 1. Im Dev-Mode steht
  der Faktor in `s` von `snap` und `delta` als `devTimescale` (immer, auch 1; im Delta nur bei Änderung,
  `s2c-snapshot-delta-timescale.json`), ohne Dev-Mode fehlt das Feld. `events` enthält im Zeitraffer nur die
  Ereignisse des letzten Schritts, die übrigen Felder sind vollständig. Überschreitet ein Tick das Budget von
  1/`tickHz` s, läuft der Raum langsamer (verpasste Ticks fallen weg) und rechnet weiter korrekt; die Warnung
  „Tick zu langsam“ im Log nennt den `faktor`.
- `pause`: `paused` (true/false, Pflicht) hält den ganzen Raum an (B-231, Cheat-Dialog): Ticks laufen weiter und
  schicken den Zustand, rechnen aber keinen Schritt; Eingaben wirken erst nach dem Lösen. Im Dev-Mode steht
  `devPaused` (true/false) wie `devTimescale` in `s`, ohne Dev-Mode fehlt das Feld. Verlässt das letzte Gerät den Raum, ist die Pause aufgehoben.
- `grade`: `grade` (Name aus `data/difficulty.json`, sonst `bad_request`) setzt den Schwierigkeitsgrad des Raums wie
  über `/api/dev`; er gilt ab der nächsten Welle (B-080, `c2s-dev-grade.json`). Nachgetragen ohne neue Version (KB2.6):
  `s` von `snap` und `delta` nennt immer den aktuellen Grad des Raums als `grade` (auch ohne Dev-Mode; im Delta nur bei
  Änderung); ein älterer Server sendet das Feld nicht.
- Kampf (B-603, additiv ohne neue Version; ein älterer Server antwortet `bad_request`):
  - `boss`: `boss` (Id aus `data/bosses.json`, Mini- oder Endboss) erscheint am Portal der Stufe, das dem Monarchen
    von `slot` am nächsten ist, auch wenn er schon besiegt war; ein Endboss beginnt dort seinen Kampf mit Phase 1
    (`c2s-dev-boss.json`). Lebt in der Stufe schon ein Boss oder läuft der Endboss-Kampf der Insel, ist die Aktion
    `bad_request` mit dem Hinweis „Boss schon da“ als Warnung im Log; unbekannte Id, fehlender `slot` oder eine Stufe
    ohne Portal ebenso `bad_request`.
  - `spawn` (B-766, Stresstest des echten Clients): `amount` (1 bis 200) Gegner (`kind` `enemy`, `unit` aus `data/enemies.json`) oder Truppen (`kind` `troop`, `unit` aus `data/troops.json`) erscheinen gleichmäßig verteilt auf 40 Units um den Monarchen von `slot` in dessen Stufe, ohne den rng-Strom zu berühren; sie handeln danach wie alle anderen (`c2s-dev-spawn.json`). Unbekannte Art oder Sorte, `amount` außerhalb 1…200 oder fehlender `slot` ergeben `bad_request`.
  - `bossPhase`: Der laufende Endboss wechselt in seine nächste Phase; seine HP fallen dazu knapp unter deren Schwelle,
    der Zustand nennt die Phase wie sonst, das Ereignis `bossPhase` kommt mit (`c2s-dev-bossphase.json`). Ohne
    Endboss-Kampf oder in der letzten Phase `bad_request` (Minibosse haben keine Phasen).
  - `event`: `event` `fullMoon` oder `bloodMoon` springt alle Stufen zum Beginn der nächsten Nacht (wie `night`) und
    lässt das Event in genau dieser Nacht laufen, zusätzlich zum Rhythmus (`eventStarted`, `nightEvents`, Welle mit
    Vollmond-Wölfen, Faktoren des Blutmonds, Ende und Belohnung bei Tagesanbruch). `merchantRaid` lässt den Händler in
    seiner Stufe ankommen, wenn er fehlt, und überfällt diesen Besuch (Welle, Belohnung bei Abreise wie sonst); läuft
    der Überfall schon, `bad_request` (`c2s-dev-event.json`). Andere Werte `bad_request`.
  - `night`: alle Stufen springen zum Beginn der nächsten Nacht; der Wechsel mit Nachtwelle folgt im nächsten Schritt
    (`c2s-dev-night.json`).
  - Folgen im Spielstand: Ein per `merchantRaid` geholter Händler zählt als Besuch (Rhythmus „jeder 4. Besuch“), ein
    besiegter Dev-Endboss gilt als besiegt. Die erzwungene Event-Nacht selbst liegt nur im Speicher (nicht im
    Spielstand, nicht auf der nächsten Insel).

### Kampf: Bosse, Events, Inselwechsel

Der Zustand nennt den Kampf mit Feldern der Sim (`engine/sim/world_state_mirror.go`); der Client rechnet nichts, HP-Anteil,
Phasen-Text und Zeitanzeige entstehen aus den Feldern. Zeiten in Sekunden, Orte in Units. **Fehlt ein Feld, trifft es nicht zu** (kein Boss, kein Event, kein Wechselpunkt); im Delta steht ein geändertes Feld ganz, ein verschwundenes in
`unset`. Alle Felder sind additiv; die Version stieg mit K4.2 auf 6 (Inselwechsel).

| Feld | Inhalt | Fehlt, wenn |
|---|---|---|
| `enemies[].boss` | `true` bei Mini- und Endboss; `kind` ist die Boss-ID (`data/bosses.json`), `hp`/`maxHp` die Lebenspunkte | kein Boss |
| `enemies[].side` | `true` beim freiwilligen Endboss der Stufe und bei seinen Beschwörungen (B-1419) | alle anderen Gegner |
| `enemies[].phase` | Phase des Endbosses, ab 1 | kein Endboss |
| `enemies[].warn` | angekündigte Fläche (B-1370): `x` Mitte, `r` Radius (Units), `in` Sekunden bis zum Schlag; Boss, Elite und fliegender Splitter. Ohne native Regeln: nächster Flächenschlag des Bosses (`in` = `aoeIn`) | niemand holt aus |
| `enemies[].windup` | Ausholen (nur native Regeln): `x`, `r`, `in`, `ability` (`aoe`, `shardThrow`), `thrown` | niemand holt aus |
| `projectiles[].ground` | Splitter auf einen Ort: `x`, `in`; Radius ist `splash` | sonstiges Geschoss |
| `hazards[].warnIn` | Sekunden bis zum ersten Schaden der Fläche | Fläche schadet |
| `nightEvents` | Liste der laufenden Nacht-Events `[{id, secondsLeft}]` (`id` aus `data/events.json`: `fullMoon`, `bloodMoon`; Nacht 91 hat beide; Welt-Events aus `data/welt-events.json`: `raid`, `sandstorm`, `fog`, nur in Welten, die sie einschalten), `secondsLeft` = Restzeit der Nacht; heißt nicht `events`, das sind die Ereignisse des Ticks | kein Event |
| `islandSwitch` | Wechselpunkt zur nächsten Insel: `open`, `progress` (0..1), `ready`; ab B-961 `targets` (Ziele am Hafen in Listenreihenfolge: `id`, `name`, `etappe`), `choice` (Insel-ID des Ziels; native Regeln: nur das auf der Seekarte bestätigte, sonst leer, B-1381; ohne sie: Wahl, sonst erstes Ziel), `manual` (native Regeln, sobald der Wechselpunkt offen ist: ohne Bestätigung legt das Schiff nicht ab), `missing` (nur mit `manual`: mindestens ein Monarch steht noch nicht am Steg) und `completed` (IDs der abgeschlossenen Inseln samt der aktuellen; die aktuelle steht zuletzt, die Seekarte nimmt den letzten Eintrag, Test `world/state_mirror_tests.rs`); in allen Stufen der Insel gleich | Endboss nicht besiegt |

Beispiele: `s2c-snapshot-boss.json` (Endboss in Phase 2 mit Warnkreis) und `s2c-snapshot-event.json` (Vollmond-Nacht,
Wechselpunkt halb gefüllt), auf dem Zustand von `s2c-snapshot-full.json` aufgebaut. Geprüft von `TestKampfZustand`,
`TestKampfDelta`, `TestKampfBeispiele` und `src/online/clientCombat.test.ts`. Der Wechsel braucht die Anwesenheit aller am Steg und mit nativen Regeln vorher das bestätigte Ziel (B-1381), siehe Strom-Regel „Inselwechsel“; das Ereignis `islandSwitch` kommt mit dem letzten `delta` der alten Insel (B-385, `TestKampfInselwechselEreignisErreichtGeraete`).

### Status-Effekte

Laufende Wirkungen der Skills (B-675), Zeiten in Sekunden (Restdauer), Orte und Radien in Units. **Fehlt ein Feld, wirkt
nichts**; im Delta fehlt ein abgelaufenes Feld eines Gegners oder Spielers im geänderten Eintrag, `storms` steht bei jeder
Änderung ganz und in `unset`, wenn kein Sturm mehr läuft.

| Feld | Inhalt | Fehlt, wenn |
|---|---|---|
| `enemies[].stun` | Restdauer der Betäubung (Shield Bash) | nicht betäubt |
| `enemies[].slow`, `slowFor` | Faktor der Geschwindigkeit und Restdauer (Ice Wall, Frost Armor) | nicht verlangsamt |
| `enemies[].tauntId`, `tauntFor` | Spieler-ID, auf die der Gegner zielt, und Restdauer (Taunt) | kein Spott |
| `players[].shield`, `shieldFor` | Schild-HP und Restdauer (Iron Wall, Divine Shield) | kein Schild |
| `players[].lastStandFor` | Restdauer von Last Stand (die letzte Münze hält einen Treffer länger) | kein Last Stand |
| `players[].crown` | gefallene Krone des Monarchen (B-931): `owner` (Spieler-Index), `state` (`flying`, `ground`, `enemy`, `player`), `x`, `z` (Höhe in Units im Flug), `fromX`/`toX`/`t` (Flug), `carrier` (ID des Gegners bzw. Mitspielers). Hat ein Monarch keine HP mehr, fehlen `players[].hp`, `maxHp`, `respawnIn`, `reviveProgress` | Monarch trägt seine Krone |
| `enemies[].crown` | dieselbe Krone, wenn der Gegner sie zum Portal trägt | trägt keine Krone |
| `troops[].leader` | `true` beim Gruppenführer mit Schild (Variante `groups`, B-932) | fehlt = kein Führer |
| `troops[].group` | ID des Gruppenführers (`groups`) bzw. des Monarchen mit Banner (`general`, B-933), dem die Truppe folgt; der Führer trägt seine eigene ID | fehlt = in keiner Gruppe, am normalen Posten |
| `players[].banner` | Seite des Tors (-1 links, 1 rechts), an dem der Monarch sein Banner aufgenommen hat (`general`) | fehlt = kein Banner |
| `coins[].loot` | `true`: Münze aus einem Treffer auf einen Monarchen, Gegner mit `stealsGold` rauben sie vom Boden | gewöhnliche Münze |
| `players[].auras` | wirkende Passive in Lernreihenfolge: `skill`, `radius` (0 = nur der Monarch), `castle: true` = wirkt im Burgradius statt um den Monarchen (Holy Ground). Auren (armorAura, healingAura, blessings), guardian, regeneration, holyGround, frostArmor; Passive ohne Wirkort fehlen | Monarch ohne Krone oder kein solches Passiv |
| `storms` | laufende Lightning Storms: `x`, `radius`, `perSecond`, `left` (Restdauer), `owner` (Spieler-ID) | kein Sturm |

Beispiel: `s2c-snapshot-status.json`, geprüft von `TestStatusEffekteImZustand` (`engine/net/status_snapshot_test.go`).

### Ereignisse

`events` in `s` von `snap` und `delta` sind die Ereignisse des letzten Ticks **der Stufe des Geräts**; Ereignisse
anderer Stufen kommen nie an. Auf einer Insel trägt jedes Ereignis `stage` (Index seiner Stufe), Orte `x` in Units
(auf 0,1 gerundet). Quelle der Namen und Felder: `engine/sim/events.go`, Client-Typ `GameEvent` (`src/model/types.ts`).

| `type` | Felder | Bedeutung |
|---|---|---|
| `hit` | `x`, `target` (`player`, `troop`, `enemy`, `castle`, `site`), `id` (Spieler: Index, sonst ID), `damage` | Schaden wirkt |
| `kill` | `kind`, `x`, `gold` | Gegner besiegt, `gold` gestreute Münzen |
| `arrow` | `from`, `to` (IDs), `x`, `team` (`player`, `enemy`) | Geschoss abgeschossen |
| `strike` | `from`, `x`, beim Monarchen `hit` (`false` = ins Leere, setzt trotzdem die Abklingzeit; B-321) | Nahkampf-Schlag eines Gegners (ohne `hit`) oder eines Monarchen (`from` = Spieler-ID); beim Flächenschlag mit nativen Regeln dazu `at`, `r`, `ability` |
| `windup` | `from`, `x` (Angreifer), `at` (Fläche), `r`, `in`, `ability` (`aoe`, `flameTrail`, `shardThrow`) | Flächenangriff angekündigt (B-1370) |
| `splash` | `x`, `r` | Splitter schlägt am Boden ein (B-1370) |
| `castFailed` | `from` (Spieler-ID), `slot` (0 bis 3), `x` | Bereiter Skill ohne Ziel: nichts geschieht, keine Abklingzeit (B-321, B-318) |
| `skillCast` | `from` (Spieler-ID), `skill` (Skill-ID), `x` (Wirkort), `radius` (Units, 0 = ohne Fläche) | Aktiver Skill gewirkt; Flächenzauber am Ziel mit ihrem Radius, sonst am Monarchen (B-674, ab v10); Spell Echo meldet einmal |
| `coinPickup` | `player`, `x` | Münze aufgehoben |
| `coinGive` | `player`, `x`, `to` (`site`, `recruit`, `mark`) | Münze bezahlt ein Ziel (nur zu Boden: kein Ereignis) |
| `buildProgress` | `site`, `kind`, `x`, `percent` (25, 50, 75) | Bau fortgeschritten, fertig = `built` |
| `disarmed` | `kind` (Figur oder Beruf), `x`, `cause` (Gegnerart wie bei `crownFallen`, sonst `other`) | Bürger verliert seine Ausrüstung, sie fällt als `drops`-Eintrag zu Boden (Q69); nicht beim Burgfall |
| `equipmentTaken` | `kind` (wie `drops[].kind`), `x` | Gegner trägt Ausrüstung weg (Q69); Felder bestätigt 🧑 2026-10-06, Sim sendet ab B-312 |
| `portalDefense` | `x`, `count` | Ein angegriffenes Portal stellt eine Verteidiger-Welle in die Warteschlange (KS2, B-927, `kampf.md` § 2) |
| `portalDestroyed` | `x`, `left` | Truppen haben das Portal bei `x` zerstört, `left` Portale stehen noch (KS2, B-927) |
| `stageSafe` | `depth` | Das letzte Portal der Stufe ist gefallen: keine Wellen mehr, Skill-Punkt des Miniboss im Pool (KS2, B-927) |
| `crownFallen` | `player`, `x`, `toX` (Landeort), `cause` (Gegnerart aus `data/enemies.json` bei Nahkampf und Geschoss, sonst `other`; B-182) | Der Monarch hatte kein Gold mehr: seine Krone springt im Bogen nach hinten (B-930, B-931, `kampf.md` § 5); ersetzt `playerDown` (Monarchen haben keine HP, kein Respawn, kein Wiederbeleben: `revive` und `revived` entfallen) |
| `crownLanded` | `player`, `x` | Die gefallene Krone liegt am Boden und ist aufhebbar |
| `crownPickedUp` | `player` (Besitzer), `by` (Mitspieler), `x` | Ein Mitspieler trägt die fremde Krone zu ihrem Besitzer |
| `crownRestored` | `player` (Besitzer), `by`, `x` | Die Krone sitzt wieder auf dem Monarchen (selbst aufgehoben, vom Mitspieler gebracht oder durch Resurrection) |
| `crownTaken` | `player` (Besitzer), `x` | Ein Gegner trägt die Krone zum Portal (Kronenraub läuft); stirbt er vorher, fällt sie wieder |
| `crownStolen` | `player`, `x` | Der Gegner hat die Krone ins Portal getragen: Kronenraub, danach `gameOver` |
| `shield` | `troop`, `x` | Ein Soldat hat sein Schild an der Burg geholt und führt nun eine Gruppe (Variante `groups`, `kampf.md` § 3.1, B-932) |
| `attackOrdered` | `side` (-1, 1), `groups` | Der Auslöser am Tor schickt alle Gruppen der Seite zum Angriff |
| `groupReturned` | `troop` (Führer), `x` | Die Gruppe hat kein Ziel mehr und kehrt ans Tor zurück |
| `groupsRecalled` | `side` (-1, 1), `groups` | Das Horn am Tor ruft alle Gruppen der Seite zurück, die unterwegs sind (nur native Regeln, NW10.1) |
| `bannerTaken` | `player`, `side` | Der Monarch hat das Banner am Tor der Seite aufgenommen, ihm folgt ein Trupp (Variante `general`, B-933) oder ein Gefolge (Variante `groups` mit nativen Regeln, NW10.1) |
| `bannerReturned` | `player` | Das Banner steht wieder am Tor (Monarch hinter dem äußersten Tor, ohne Krone oder Tor weg); der Trupp kehrt zurück. Mit nativen Regeln in `groups` entlässt ein fehlendes Tor nicht, und der Monarch muss vorher ausgerückt sein (NW10.1) |
| `bossSpawned` | `boss`, `x`, beim freiwilligen Endboss `side: true` (B-1419) | Boss erscheint |
| `bossPhase` | `boss`, `phase` (ab 2) | Endboss wechselt die Phase |
| `bossDefeated` | `boss`, `x`, beim freiwilligen Endboss `side: true` | Boss besiegt |
| `eventStarted` | `event`, `day`, bei `merchantRaid` `visit` | Nacht-Event oder Händler-Überfall beginnt |
| `eventEnded` | `event`, `day`, bei `merchantRaid` `protected`, `resource`, `amount` | Event endet |
| `islandGateOpen` | `island`, `x` | Wechselpunkt der Insel offen |
| `islandSwitch` | `island` | Alle stehen am Wechselpunkt, die Insel wechselt |
| `victory` | `goal`, `day` | Siegbedingung erreicht |
| `gameOver` | `cause` (`crown`) | Niederlage durch Kronenraub (`kampf.md` § 6), in jedem Grad; der Burgfall beendet das Spiel nicht mehr |
| `saved` | – | Der Server hat den Spielstand des Raums geschrieben (B-186: alle 60 s, bei Tagesanbruch, Stufen- und Inselwechsel, Verlassen); kommt mit dem nächsten Zustand **jeder** Stufe, nur nach gelungenem Schreiben. Der Client zeigt kurz „gesichert“. Kein Ereignis der Simulation: kein Einfluss auf Spielverlauf und Golden-Hash. Beispiel `s2c-snapshot-gesichert.json`, geprüft von `TestSpeichertImTakt` (`engine/room/autosave_test.go`) und `src/scenes/hud/savedHint.test.ts` |

Tod, Bau fertig, Skill, Nacht naht und Portal laufen über die älteren Typen `crownFallen`, `built`, `skillPoint`,
`dusk`, `arrived` (`arrived` mit `player` beim Einzelwechsel; `built` mit `kind` und `x` des Bauplatzes, `x` als Zusatzfeld ohne neue Version, B-217). Die Simulation begrenzt die Ereignisse je Tick und
Stufe auf **K = 32** (`maxEventsPerTick`); bei Überlauf gehen Tod und Bau vor, `eventsDropped` in `s` zählt die
Verworfenen und fehlt bei 0.

**Nachgetragen ohne neue Version (NT1.2, B-190):** `eventsDropped` (Zahl, in `snap` und `delta`) gilt wie `events` nur
für den Zustand, in dem es steht: die seit dem vorigen gesendeten Zustand dieser Stufe verworfenen Ereignisse. Es
zählt die Obergrenze je Tick und, wenn die Warteschlange eines langsamen Geräts wartende Zustände durch den neuesten
ersetzt, deren `eventsDropped` und die Ereignisse über 256 je Gerät (`maxEvents`). Fehlt das Feld, ist es 0; ein
`delta` nennt es nie in `unset`, der Client setzt es bei jedem `delta` zurück (`applyDelta`). Beispiel:
`s2c-snapshot-delta-dropped.json`. Ein Zustand ersetzt in der Warteschlange einen wartenden derselben Stufe auch über
andere Nachrichten hinweg und stellt sich hinten an (B-280); ein Gerät wird nur getrennt, wenn 64 nicht ersetzbare
Nachrichten warten. Ein Client übergeht unbekannte Typen
(Banner nur für bekannte), deshalb blieb die Protokollversion dafür 3. Gilt auch für `castFailed` und das Zusatzfeld `hit` an `strike` (S9.2): Version bleibt 5. Ebenso für `saved` (B-186, ST1.1): Version bleibt.

### Snapshot-Größe

**Budget (Beschluss Q08):** Ereignisse ≤ **200 Byte je Tick und Client im Mittel**, bei 30 Hz also **6 KB/s je
Client**; sie laufen im Delta mit, keine eigene Nachricht. Geprüft von `TestEventsBudgetJeTick`
(`engine/sim/events_budget_test.go`): 3 Stufen, 4 Spieler, Seed `bench`, 1800 Ticks, Mittel je Stufe und Tick ≤ 200
Byte, sonst rot. Für den ganzen Zustand ist keine Grenze beschlossen, er wird nur gemessen (Entscheidung zu Q08,
Variante B, B-386, 2026-10-23: das Budget gilt nur für Ereignisse, `snap` und `delta` haben keine Grenze; wird der
Zustand später zu groß, z. B. auf Pi 3 oder im WLAN, ist das ein neues Ticket).

**Ist-Wert Go-Server** (2026-10-03, Intel Core Ultra 7 165H, `go test -bench Island -run '^$' ./engine/sim`; JSON je
Stufe und Tick, erste 1800 Ticks nach dem Aufwärmen, schneller Zyklus mit Nächten):

| je Stufe und Tick | Mittel | p99 |
|---|---|---|
| `events` | 4,3 Byte | 52 Byte |
| ganzer Zustand (`snap`) | 7,8 KB | 13,6 KB |

Ereignisse brauchen damit ≈ 0,13 KB/s je Client (2 % des Budgets).

**Vor und nach W5 (B-153/AC-05, 2026-10-06, Intel Core Ultra 7 165H, gleicher Benchmark, 3 Stufen, 4 Spieler):** vorher Stand `e26de644` (W5.1), nachher Stand W5.2 (Protokoll v5).

| je Stufe und Tick | vorher Mittel | vorher p99 | nachher Mittel | nachher p99 |
|---|---|---|---|---|
| `events` | 4,4 Byte | 52 Byte | 4,4 Byte | 52 Byte |
| ganzer Zustand (`World`-JSON) | 13 068 Byte | 18 063 Byte | 13 066 Byte | 18 063 Byte |
| Wirtschaftsstand oben im Zustand (`EconomyOf`, neu in W5.1) | – | – | 113 Byte | 122 Byte |

Der Benchmark misst das JSON der Welt; die Felder aus `sim.EconomyOf`, die `stateOf` (`engine/net/protocol.go`) oben in den Zustand legt, sind darin nicht enthalten und wurden mit derselben Insel und denselben 1800 Ticks einzeln gemessen (Wegwerf-Test). Ein `snap` wächst durch W5 also um ≈ 0,1 KB (≈ 1 %); die neuen Felder der Welt (`merchant`, `drops`, Berufe) standen schon vorher im `World`-JSON. Für den ganzen Zustand ist keine Grenze beschlossen.

**Bosswelle (K4.2, B-154/AC-05, 2026-10-09, Intel Core Ultra 7 165H):** Kristallhöhle, 4 Spieler am Bau, Endboss in
Phase 2 mit Warnkreis, 1800 Ticks. `go test ./engine/net -run KampfBytes -v` (`kampf_bytes_test.go`, `snap` und
`delta` mit Ereignissen wie `stateData`) und `go test -bench Island -run '^$' ./engine/sim`
(`BenchmarkIslandStepBoss4Players`, `World`-JSON):

| je Stufe und Tick | Mittel | p99 |
|---|---|---|
| `events` | 2,9 Byte | 2 Byte |
| ganzer Zustand (`snap`) | 10,2 KB | 10,2 KB |
| `delta` | 913 Byte | 1 534 Byte |

Ereignisse bleiben weit unter dem Budget (Q08: 200 Byte; p99 unter dem Mittel, weil wenige große Ereignisse wie `bossPhase` das Mittel heben); `delta` ≈ 27 KB/s je Client bei 30 Hz.

**Alle Plätze (NT1.2, B-263/AC-01, 2026-10-25, Windows-Entwicklerrechner):** Stufe 0 mit 40 Plätzen (seit W0: Linien
und Hub), 4 Spieler, Seed `bench`, schneller Zyklus mit Nacht, 1800 Ticks; `go test ./engine/net -run
SnapshotBytesAllePlaetze -v` (`sites_bytes_test.go`, `snap` und `delta` wie `stateData`):

| je Stufe und Tick | Mittel | p99 |
|---|---|---|
| `events` | 9,0 Byte | 54 Byte |
| ganzer Zustand (`snap`) | 26,2 KB | 29,5 KB |
| davon `sites` (40 Plätze) | 5,7 KB | – |
| `delta` | 2,5 KB | 3,7 KB |

Im Budget: Ereignisse 9 Byte je Tick (Q08: 200 Byte, der Test prüft es). Für den ganzen Zustand gibt es keine Grenze;
ein `snap` kommt nur nach `level`. Das `delta` braucht ≈ 74 KB/s (≈ 0,6 Mbit/s) je Gerät und Stufe, ≈ 20 % über der
Schätzung der TS-Messung unten (61 KB/s), für WLAN im Heimnetz unkritisch; unveränderte Plätze stehen im `delta` nicht.
Kein Folge-Ticket nötig.

**Je Gerät (S2.4, B-176/AC-04):** Mit mehreren Stufen gilt das Budget **je Gerät**, also für die Summe über seine
Stufen. Geprüft von `TestStufenEreignisBudgetJeGeraet` (`engine/room/stages_bench_test.go`): ein Gerät, zwei Spieler in
Stufe 0 und 1 (Seed `bench`, schneller Zyklus 60, aufgewärmt bis in die Nacht, Eingaben laufen und bezahlen),
1800 Ticks. Ist-Wert (2026-10-05, Intel Core Ultra 7 165H, `go test -bench Stufen -run '^$' ./engine/room`):

| je Tick und Gerät (2 Stufen) | Mittel | p99 |
|---|---|---|
| `events` (beide Stufen) | 10,5 Byte | 54 Byte |
| ganzer Zustand beider Stufen (Obergrenze `snap`) | 23,6 KB | 25,7 KB |

Ereignisse ≈ 0,32 KB/s je Gerät (5 % des Budgets). Der ganze Zustand ist die Obergrenze je Tick (zwei `snap`); die
`delta` danach sind kleiner, das Delta baut erst `engine/net` und wird im Raum nicht gemessen. Die Tabelle unten ist die ältere Messung mit
der TS-Simulation (Historie).

**Messweg:** Wegwerf-Skript (nicht eingecheckt) mit der heutigen TS-Simulation: `createCampaign` mit 4× `joinPlayer`,
Stufe 0 (Wald) und Stufe 1 (Höhle), `cycleSpeed` 8, 5400 Ticks mit `step(…, 1/30)` (3 min, mehrere Tage und Nächte),
wechselnde Eingaben. Je Tick `JSON.stringify` des vollen Zustands und eines Deltas nach der Regel oben.
1 KB = 1000 Byte, 1 MB = 1000 KB.

| 4 Spieler | Stufe 0 | Stufe 1 |
|---|---|---|
| `level` | 3,0 KB | 1,6 KB |
| `snap` (voll) Mittel / Max | 10,7 KB / 13,0 KB | 6,0 KB / 7,8 KB |
| `delta` Mittel / Max | 2,0 KB / 4,0 KB | 1,7 KB / 3,2 KB |

**Bei 30 Hz pro Gerät:** nur `snap` ≈ 320 KB/s (≈ 2,6 Mbit/s), mit `delta` ≈ 61 KB/s (≈ 0,5 Mbit/s), Spitzen
≈ 120 KB/s. Ein Raum mit 4 Geräten sendet mit `delta` ≈ 0,25 MB/s. Für WLAN im Heimnetz reicht JSON mit `delta`; ein
Binärformat ist nicht nötig. Das Delta wird von vielen Nachkommastellen (`x`, `time`) und ganzen geänderten
Einträgen bestimmt; Runden auf 2 Stellen wäre die nächste Stellschraube, falls die Messung am Pi (SP11) es verlangt.

## HTTP: Welten

**Nachgetragen ohne neue Version (BD8.1, B-566):** `GET /api/worlds` (ohne Token, nur lesend) nennt die Welten, die ein neuer
Spielstand wählen darf, als Array `[{ "id": "standard", "name": "Standard" }]`: die Standard-Welt immer zuerst, im Dev-Mode
dazu jede gültige Welt-Datei aus `K3C_WORLDS_DIR` nach ID sortiert (ungültige Dateien fehlen). Andere Methoden → `405`.
Die Lobby wählt daraus die Welt für `create.world`; die Regel „andere Welt nur im Dev-Mode“ bleibt. Das WebSocket-Protokoll
und seine Version (8) ändern sich nicht.

## HTTP: Spielstände

`GET /api/saves` (ohne Token, nur lesend wie `GET /api/save`) listet alle Spielstände in `saves/`, nach Name sortiert;
Sicherungen fehlen. Die Antwort ist immer ein Array. Je Eintrag: `name`, `savedAt`, `version`, `day`, `phase` und
`depths` (die Tiefen der Spieler aus `players[].depth`, aufsteigend, jede einmal). Felder, die im Stand fehlen (etwa
`day` und `phase` vor Version 4), fehlen auch im Eintrag; eine unlesbare Datei steht mit `"error": "ungültig"` in der
Liste. Andere Methoden → `405`. Das WebSocket-Protokoll ändert sich dadurch nicht.

**Nachgetragen ohne neue Version (BD5.1, B-506):** Jeder Eintrag nennt zusätzlich `world` (Welt-ID des Stands ab
Spielstand-Version 8; fehlt bei älteren Ständen, dann gilt `standard`). `DELETE /api/save?slot=NAME` (ohne Token wie
`POST`) nimmt einen Spielstand aus der Liste: Er wandert in seine rotierenden Sicherungen (`saves/backups/NAME/`, mit
`POST /api/save/restore` wiederherstellbar), ältere Sicherungen bleiben im Rahmen der Rotation (höchstens 5 je Stand, die älteste fällt bei Überlauf weg; Entscheidung B-533). Antworten: `200`
`{"ok": true, "slot": NAME}`; `404` ohne Stand; `400` bei ungültigem Namen; `409` `{"error": "Spielstand ist in einem Raum
offen"}`, solange ein Raum den Stand geöffnet hat (auch ohne verbundenes Gerät). Neu anlegen bleibt `create` mit
`fresh: true`. Das WebSocket-Protokoll und seine Version (8) ändern sich nicht.

```json
[
  { "name": "alt", "savedAt": "2026-10-01T10:00:00Z", "version": 3, "depths": [0] },
  { "name": "familie", "savedAt": "2026-10-04T22:00:00.000Z", "version": 4, "day": 2, "phase": "night", "depths": [0, 1] },
  { "name": "kaputt", "error": "ungültig" }
]
```

## HTTP: Raum schließen

**Neu mit Version 9 (BD9.1, B-581):** `POST /api/room/close?slot=NAME` (ohne Token wie `DELETE /api/save`) schließt den
offenen Raum mit dem Spielstand `NAME`, auch wenn noch Geräte verbunden sind. Ablauf wie das Aufräumen eines leeren
Raums: Der Raum speichert (nicht nach Game Over), schreibt seinen Spielmetrik-Report und schließt; jedes verbundene Gerät
bekommt `room_closed` und danach die Raumliste, seine Verbindung bleibt. Der Code wird frei, der Stand ist danach mit
`DELETE /api/save` löschbar. Antworten: `200` `{"ok": true, "slot": NAME}`; `404` `{"error": "Kein Raum offen"}`, wenn
kein Raum diesen Stand offen hat; `400` bei fehlendem oder ungültigem Namen; andere Methoden → `405`.

## HTTP: Herkunft schreibender Anfragen

**Nachgetragen ohne neue Version (BD10.1, B-613):** Jede Anfrage unter `/api/` mit einer anderen Methode als `GET`,
`HEAD` oder `OPTIONS` (Raum schließen, Spielstand speichern/löschen/wiederherstellen, Bericht, Client-Log, Status-Aktionen,
Dev-Aktionen …) prüft den Header `Origin`: Ist er gesetzt, muss sein Host samt Port gleich dem `Host` der Anfrage sein
(Schema und Groß-/Kleinschreibung zählen nicht), sonst `403` `{"error": "Fremde Herkunft"}`, der Endpunkt läuft nicht
und der Server loggt 🚫. `Origin: null` ist fremd. Ohne `Origin` (Werkzeuge, curl) bleibt alles wie bisher. Die eigene
Seite sendet immer den eigenen Host, also auch über IP oder Namen im Heimnetz (Xbox-Edge) und über den Vite-Dev-Proxy
(5183, reicht `Host` unverändert weiter). Ein Proxy vor dem Server, der `Host` umschreibt, muss das lassen. Lesende
Anfragen prüfen keinen `Origin`; der WebSocket `/ws` prüft die Herkunft beim Handshake selbst.

## HTTP: Dungeon-Master-Seite (B-232)

`/api/dev` dient der Seite `/dm` (der Server liefert `/dm` als `dm.html`). Kein Token, kein Gerät; Lesen geht immer,
Aktionen nur im Dev-Mode (`K3C_DEV`), sonst `403`.

| Aufruf | Antwort |
|---|---|
| `GET /api/dev` | `{"dev": true, "rooms": [Raumliste wie rooms]}` |
| `GET /api/dev?room=CODE` | `{"dev": true, "room": Diagnose}` (wie `/api/status?room=` plus `timescale`, `paused`), `404` ohne Raum |
| `POST /api/dev?room=CODE` | Body wie die Nachricht `dev` ohne `t`, `slot` ist der Index des Monarchen; `{"ok": true, "room": Diagnose}`, `400` bei ungültiger Aktion |

Zusätzlich zu den Aktionen der Nachricht `dev`: `{"action":"wave","slot":0}` startet sofort eine Welle in der Stufe des
Monarchen, `{"action":"phase","phase":"night"}` springt alle Stufen zum Beginn der nächsten Phase `day`, `dusk`,
`night` oder `dawn`; der Wechsel und seine Ereignisse (Nachtwelle, Morgen-Einkommen) folgen im nächsten Schritt.
`{"action":"grade","grade":"hard"}` setzt den Schwierigkeitsgrad des Raums (Name aus `data/difficulty.json`, sonst
`400`); er gilt ab der nächsten Welle, die laufende bleibt (B-080).

Weitere Dev-Aktionen (nur Dev-Mode, wirken auf die Insel des Raums, nichts davon steht im Spielstand; über WebSocket und
`/api/dev` gleich, Felder `on` und `level` stehen auch in der Nachricht `dev`):

| `action` | Felder | Wirkung |
|---|---|---|
| `maxStock` | | Lager-Maximum je Rohstoff und Gold-Maximum je Spieler (Börse) +100 je Aufruf (höchstens +10000, darüber `bad_request`); das wirksame Gold-Maximum steht als `purseMax` im Zustand, solange der Bonus gilt |
| `fillStock` | | alle Rohstoffe der Insel auf das Lager-Maximum, das Gold aller Spieler auf das Gold-Maximum |
| `cheapBuild` | `on` (true/false) | Baukosten (Gebäude, Hub-, Mauer-, Turm-Ausbau, Angebote, Waffen, Rüstung) höchstens 1 je Posten, Schalter |
| `buildAll` | `level` 1 bis 5 | alle Stufen: Hub-Stufe, Mauern/Türme bis Linie `level` gebaut und auf Stufe `level`, freie Plätze bis `level` gebaut (Tore nicht) |
| `timescaleAuto` | `on` | Zeitraffer endet (1x) beim nächsten Tageszeitwechsel, einmalig; `on:false` nimmt es zurück |
| `nextPhase` | | springt zum Beginn der nächsten Tageszeit (day → dusk → night → dawn → day) |
| `castleFall` | `slot` | Stufenverlust in der Stufe des Monarchen wie beim Burgfall mit Niederlage-Modus `stage` (Plätze leer, Ruinen in den Ausgangszustand, Vorrat und Gold −50 %, Truppen außer Landstreichern weg), unabhängig vom Niederlage-Modus des Raums; Beispiel `c2s-dev-castlefall.json` |

Die Diagnose (`GET /api/dev?room=`, Summary) trägt dazu `devCheapBuild`, `devStockBonus`, `devPurseBonus` (gleicher Wert) und `devTimescaleAuto`; das
Lager-Maximum steht im Zustand wie sonst in `economy.stockMax`.

## Diagnose: CPU im Status (B-175)

`GET /api/status` (Token) nennt mit `cpu` die CPU-Last des Server-Prozesses in Prozent einer CPU, gemittelt über das
Intervall seit dem letzten Aufruf (100 = eine volle CPU). Quelle ist `/proc/self/stat` (Linux); wo es sie nicht gibt, fehlt das Feld.

## Diagnose: Verläufe über /api/metrics (B-281)

Kein Teil des WebSocket-Protokolls. `GET /api/metrics?since=<Unix-ms>` liefert die Messreihen und Diagnose-Ereignisse des
Servers (Glossar) mit Zeit **nach** `since`, also nur das Delta seit der letzten Abfrage. Schutz wie `/api/status`:
`Authorization: Bearer <K3C_STATUS_TOKEN>`; ohne gesetztes Token 404, fehlendes oder falsches Token 401, andere Methode
als GET 405. Fehlt `since`, ist es ungültig oder liegt vor dem Start, kommt der ganze Puffer; ein neuer `startedAt`
zeigt einen Neustart an (alte Punkte verwerfen). Kein Push: Die Seite pollt (z. B. alle 5 s mit `since` = `now` der
letzten Antwort).

- **Puffer:** je Reihe 3600 Punkte (1 h bei einem Punkt je Sekunde), älteste fallen raus. Eine Reihe, deren letzter Punkt
  älter als 1 h ist (Raum geschlossen, Gerät weg), verschwindet. Reihen ohne neuen Punkt fehlen in der Antwort.
- **`server`:** je Sekunde `heapMB`, `gcPauseMs` (Summe der GC-Pausen im Intervall), `goroutines`, `cpu` (Prozent einer
  CPU, `-1` = unbekannt, nur Linux misst), `saveMs` (längste Speicherung eines Spielstands im Intervall, 0 = keine).
- **`rooms`:** je Raum-Code die Tick-Dauern des Intervalls: `maxMs`, `p99Ms`, `over` (Ticks länger als ein Takt, 33,3 ms).
  Ein Punkt nur, wenn der Raum im Intervall getickt hat.
- **`devices`:** je Gerät (Kürzel, erste 8 Zeichen der Geräte-ID) `room` (Raum beim letzten Punkt, leer = in keinem Raum) und
  `points` mit `rttMs` (WebSocket-Ping, `-1` = kein Pong innerhalb 1 s), `queue` (wartende Nachrichten) und `dropped`
  (ersetzte Zustände seit dem letzten Punkt).
- **`events`:** die letzten 200 Diagnose-Ereignisse mit `room` (leer = ohne Raum), `kind` (`crash` Absturz, `slow`
  🐢-Tick, höchstens einer je 10 s und Raum, `drop` Trennung, `client` Client-Fehler aus `/api/clientlog`) und `text`
  (höchstens 200 Bytes).
- Zeiten (`startedAt`, `now`, `t`) sind Unix-Millisekunden.

```json
{
  "startedAt": 1791212400000,
  "now": 1791216845000,
  "server": [{ "t": 1791216844000, "heapMB": 6.2, "gcPauseMs": 0.04, "goroutines": 23, "cpu": 3.5, "saveMs": 0 }],
  "rooms": { "KRNZ": [{ "t": 1791216844000, "maxMs": 4.1, "p99Ms": 4.1, "over": 0 }] },
  "devices": {
    "xbox-a1b": { "room": "KRNZ", "points": [{ "t": 1791216844310, "rttMs": 12.4, "queue": 0, "dropped": 0 }] },
    "handy-7f": { "room": "KRNZ", "points": [{ "t": 1791216844702, "rttMs": 41.0, "queue": 1, "dropped": 2 }] }
  },
  "events": [{ "t": 1791216843120, "room": "KRNZ", "kind": "drop", "text": "handy-7f" }]
}
```

## Spielmetrik-Report (B-150)

Kein Teil des WebSocket-Protokolls. Endet ein Raumlauf (Aufräumen nach `EmptyFor` oder Herunterfahren des Servers),
schreibt der Server einen Report nach `reports/session-<UTC-Zeit>.json` (neue Datei, nie überschrieben). Ein Raum ohne
Tick schreibt keinen, ein abgestürzter auch nicht (Zustand unsicher). Der Sammler liest nach jedem Schritt nur Ereignisse,
Zyklus, Zeit und Gold; er ändert den Spielverlauf nicht (`TestMetrikAendertSpielverlaufNicht`). Scheitert das Schreiben,
steht der Fehler im Log und der Raum schließt trotzdem. **Keine Namen:** kein Spielstand-Name, keine `campaignId`,
Monarchen nur mit Index, Geräte nur mit Kürzel (die ersten 8 Zeichen der Geräte-ID).

Schema 1 (`engine/room/metrics.go`):

| Feld | Bedeutung |
|---|---|
| `schema` | Version des Reports, 1; ein neues oder geändertes Feld erhöht sie |
| `room` | Raum-Code |
| `startedAt`, `endedAt` | Wanduhr bei Erstellen und Ende des Raums (ISO 8601, UTC) |
| `playSeconds` | gerechnete Ticks ÷ 30 (ohne Pausen, Zeitraffer zählt je Tick einmal) |
| `grade`, `goal`, `defeat` | Optionen der Insel |
| `monarchs` | höchste Zahl Monarchen im Lauf |
| `devices[]` | Kürzel der Geräte, die beigetreten sind, sortiert |
| `reached` | `day` (höchster Tag), `maxDepth` (tiefste Stufe mit einem Monarchen) |
| `nights[]` | je beendete Nacht `day` und `survived` (false, wenn in einer Stufe `castleFallen` kam); eine bei Raumende laufende Nacht fehlt |
| `deaths[]` | je `crownFallen`: `monarch` (Index), `day`, `phase`, `depth`, `cause` (Gegnerart oder `other`, B-182) |
| `firstBuildSeconds` | simulierte Sekunden bis zum ersten `built`, sonst `null` |
| `goldPerDay[]` | bei jedem `dawn` (Beginn des Morgengrauens): `day` (der neue Tag) und `gold[]` je Monarch-Index |
| `goldEnd[]` | Gold je Monarch-Index bei Raumende |
| `disconnects[]` | je Gerät mit Abbrüchen `device` (Kürzel) und `count`, sortiert |

```json
{
  "schema": 1, "room": "KRNZ", "startedAt": "2026-10-01T12:00:00.000Z", "endedAt": "2026-10-01T12:40:00.000Z",
  "playSeconds": 2400, "grade": "normal", "goal": "endboss", "defeat": "stage", "monarchs": 2,
  "devices": ["handy-ki", "xbox-woh"], "reached": { "day": 2, "maxDepth": 0 },
  "nights": [{ "day": 1, "survived": true }],
  "deaths": [{ "monarch": 1, "day": 1, "phase": "night", "depth": 0, "cause": "goblin" }],
  "firstBuildSeconds": 95.5, "goldPerDay": [{ "day": 2, "gold": [100, 5] }], "goldEnd": [100, 5],
  "disconnects": [{ "device": "handy-ki", "count": 1 }]
}
```

Die Rotation in `reports/` (B-142) erfasst bisher nur `gamepad-*.json`; die Spielmetrik-Reports folgen mit B-272.

## Auslesen im Dev-Mode: /api/dev/status, /log, /logs, /reports (RX1, B-770)

Kein Teil des WebSocket-Protokolls. Vier Lese-Endpunkte, nur `GET`, **ohne Token, aber nur mit Dev-Mode** (`K3C_DEV`, Standard an; sonst 403; andere Methode 405). Sie dienen dazu, einen entfernten Server (Raspberry Pi) von der Entwicklungsmaschine aus zu lesen.

- `/api/dev/status`: derselbe Zustand wie `/api/status` (Speicher, Version, Laufzeit, CPU, Räume, Abstürze) plus `log: {on, files}` (ob ein Log-Ordner gesetzt ist und welche Dateien es gibt, nur Namen).
- `/api/dev/logs`: die abrufbaren Log-Dateien als Text, eine Zeile je Datei: Name (`server`, `client`, `client.1`), Bytes, Zeit. Ohne Log-Ordner 404 mit Hinweis auf `K3C_LOG_DIR` (der Pi braucht diese Variable, sonst gibt es kein Log).
- `/api/dev/log?file=<server|client|client.1>&since=<Cursor>&pattern=<regex>&limit=<1–1000>&mib=<1–8>`: aus den letzten `mib` MiB der Datei `file` (Standard `server` = `k3c-server.jsonl`, `client` = `k3c-client.jsonl`, `client.1` = dessen alte Generation; anderer Wert 400, nie ein Pfad) die letzten `limit` Zeilen, die `pattern` treffen (RE2, ohne Groß-/Kleinschreibung, bis 200 Zeichen), ältere zuerst, als `text/plain`, höchstens 1 MiB. Kopfzeilen `X-Log-Size` (nächster Cursor: Bytes der Datei, mit `since` das Byte nach der letzten vollständigen Zeile), `X-Log-Matched`, `X-Log-Partial: 1` (`limit` oder das `mib`-Fenster haben ältere Zeilen weggelassen, der Cursor wandert trotzdem ans Ende). Mit `since=<Bytes>` kommen nur Zeilen ab diesem Cursor; liegt er hinter dem Dateiende (Datei rotiert), beginnt die Antwort von vorn und `X-Log-Truncated: 1` steht im Kopf. Ungültige Parameter 400, ohne Log 404.
- `/api/dev/reports`: Liste der `*.json` im Berichte-Ordner (Name, Bytes, Zeit), neueste zuerst; mit `?name=<datei>.json` der Inhalt. Der Name ist ein reiner Dateiname (Pfade, Punkt am Anfang, fremde Endungen 400; fehlende Datei 404; über 2 MiB 413).
