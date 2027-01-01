# Regelwerk: Bedienung (Pause, Schriftgröße, Verbindung, Sprache, Radar)

Beschlossen von 🧑 am 2026-10-03 im Chat (Quelle: [`../fragenkatalog.md`](../fragenkatalog.md) › Beschlüsse, Q01, Q03, Q04, Q05).
**Bestätigt von 🧑 am 2026-10-03** im Workshop F1.4: alle Vorschläge aus F1.1 unverändert übernommen (Pause, Schrift für 2–4 Spieler und Nebeninfo, Verhalten nach der Frist, Latenz p95).
Je Regel: **Regel · Begründung · Verweis auf Code oder Daten**. Jede Regel gilt für 2–4 Spieler, auf einem Gerät (Split-Screen) und auf mehreren Geräten (online).
Reserviert bleiben (`CLAUDE.md`): **B** ist unbelegt, **View + Menu** gemeinsam heißt „zurück zur Landingpage“.

## 1. Pause

| Regel | Begründung | Verweis |
|---|---|---|
| **Taste:** Menu kurz drücken (losgelassen nach < 600 ms, ohne View) öffnet das Pause-Menü; Esc an der Tastatur. Menu zusammen mit View bleibt „zurück zur Landingpage“ und öffnet keine Pause. | Menu allein und die reservierte Kombi lassen sich nur über die Zeit trennen. | Aktion `pause` in `src/input/playerInput.ts` (heute ohne Szene), Pause-Szene in S5 |
| **Hält der Raum an?** Sitzen alle Spieler des Raums an **einem** Gerät (Couch-Raum), hält die Simulation des Raums an. Sind **mehrere Geräte** im Raum (online), pausiert nur das Gerät: Sein Menü öffnet sich, der Raum läuft weiter, die Monarchen dieses Geräts stehen still und sind geschützt (unverwundbar). | Online darf ein Gerät die anderen nicht anhalten; auf der Couch stört niemand. | Beschluss Q01 |
| **Wer darf pausieren?** Jeder Spieler eines Geräts; die Pause gilt dann für alle Spieler dieses Geräts (Split-Screen). | Ein Bildschirm, ein Menü; wer weg muss, soll nicht fragen müssen. | bestätigt (F1.4) |
| **Wer setzt fort?** Jeder Spieler des pausierten Geräts (Menu oder „Weiter“ im Menü). | Wie beim Pausieren; kein Warten auf eine bestimmte Person. | bestätigt (F1.4) |
| **Höchstdauer:** Couch-Raum **unbegrenzt**. Online schützt die lokale Pause die Monarchen höchstens **60 s** (wie die Frist bei Verbindungsverlust, § 3); danach bleibt das Menü offen, die Monarchen stehen weiter still, sind aber verwundbar. | Ohne Mitspieler an anderen Geräten schadet eine lange Pause niemandem; online soll die Pause kein dauerhafter Schutz in der Nacht sein. | bestätigt (F1.4); Frist = `WaitFor` in `engine/room/room.go` |

## 2. Schriftgröße

Alle Größen in px bezogen auf die Spielfläche **1920 × 1080** (`GAME_WIDTH`, `GAME_HEIGHT` in `src/core/constants.ts`), gemessen **nach** der Skalierung der Zelle des Layouts (`src/scenes/layout.ts`). **Pflicht-Info** sind Gold, Vorrat, HP, Warnungen und Meldungen in der Mitte; **Nebeninfo** sind Hinweise, Tastenhilfen und Debug-Zeilen. Kontrast Text zu Hintergrund **≥ 4,5 : 1** (beschlossen). Bei 3–4 Spielern wird Text gekürzt, nicht verkleinert (beschlossen).

| Layout | Ansicht je Spieler (px) | Pflicht-Info mindestens | Nebeninfo mindestens |
|---|---|---|---|
| 1 Spieler | 1920 × 1080 (Vollbild; mit Partner-Ansicht 1920 × 720) | **28 px** (beschlossen) | 24 px (bestätigt) |
| 2 Spieler | 1920 × 540 (zwei Streifen) | 28 px (bestätigt: volle Breite, Abstand zum TV wie beim Vollbild) | 24 px (bestätigt) |
| 3 Spieler | 960 × 540 oben, 1920 × 540 unten | **24 px** in den Vierteln (beschlossen), 28 px im breiten Streifen (bestätigt) | 20 px (bestätigt) |
| 4 Spieler | 960 × 540 (2 × 2) | **24 px** (beschlossen) | 20 px (bestätigt) |

**Mitspieler-Zelle** (oben 1920 × 360, wenn ein Mitspieler eines anderen Geräts mitspielt): Die Texte der Stufe (Preisschilder, Beutel, Bürger-Labels, Ausgangsschild) sind dort **ausgeblendet**, es gilt keine Mindestgröße (beschlossen 🧑 2026-10-12, B-197); `minFontPx` liefert für diese Zelle `null`. Der Platzhaltertext „Stufe n wird geladen“ (Rolle `placeholder`, Nebeninfo, 32 px) bleibt in jeder Zelle sichtbar. Welt-Meldungen für alle gehören ins globale Band oben (Ticket B-414).

**Prüfverfahren:** Für jede Textanzeige gilt Fontgröße × Skalierung der Zelle ≥ Mindestgröße der Tabelle; das prüft ein Test je Layout in S4 (B-106), die Lesbarkeit am TV nimmt 🧑 in der Abnahme von S4 per Sichtprüfung ab.
Heute liegen Hinweise und Info-Zeile bei 20 px (`src/scenes/HudScene.ts`), die Anpassung ist Teil von S4.

## 3. Verbindung

| Regel | Begründung | Verweis |
|---|---|---|
| **Reservierung 60 s:** Bricht die Verbindung eines Geräts ab, bleiben seine Plätze 60 s für dasselbe Gerät reserviert (Zustand `waiting`); kommt es binnen 60 s zurück, steuert es seine Monarchen weiter. | Kurze WLAN-Aussetzer kosten nichts. | `WaitFor` = 60 s in `engine/room/room.go`, `docs/protocol.md` › Wiederverbinden |
| **Monarch während der Frist, bei Tag und Nacht gleich:** unverwundbar und ausgeblendet, er steht still. | Ein getrennter Spieler soll nachts nicht schutzlos sterben; ausgeblendet, damit niemand auf ihn wartet. | Beschluss Q04 |
| **Nach der Frist:** Der Platz ist frei (Zustand `free`), ein anderes Gerät kann den Monarchen übernehmen; bis dahin bleibt er ausgeblendet und unverwundbar. | Der Raum bleibt für Neue offen, ohne dass ein verwaister Monarch stirbt. | „frei“ beschlossen (Q04); Verhalten bis zur Übernahme bestätigt (F1.4) |
| **Latenz Eingabe → Bild** im Heim-WLAN: Mittel **≤ 100 ms** (beschlossen), p95 **≤ 150 ms** (bestätigt in F1.4: Spielraum für einzelne WLAN-Spitzen bei 30 Hz). | Ohne Vorhersage des eigenen Monarchen spürt man mehr als 100 ms im Mittel. | Beschluss Q04 |
| **Messweg:** 🧑 bzw. der Agent der Session misst am Gerät mit dem Debug-Overlay (`src/scenes/debug/debugOverlay.ts`) über mindestens 60 s Spiel mit 2 Spielern; die Anzeige der Latenz fehlt dort noch (B-181). | Messung dort, wo gespielt wird, nicht am Server. | B-181 |

## 4. Sprache

| Regel | Begründung | Verweis |
|---|---|---|
| **Deutsch und Englisch** (entschieden am 2026-10-03), Auswahl in den Optionen. | Familie spielt deutsch, ein späteres Release auf itch.io (Q21) braucht Englisch. | Beschluss Q05, B-172 (S5) |
| **Neue Texte nur aus der zentralen Textquelle,** hart kodierte Texte sind für neuen Code nicht mehr erlaubt; bestehende Texte ziehen mit B-172 in S5 um. | Zwei Sprachen lassen sich nur pflegen, wenn alle Texte an einem Ort stehen. | B-172 |

## 5. Radar

Ansage 🧑 2026-12-24 (B-1387): Das Radar liegt unten im Fluss, in jeder Bildhälfte über deren ganze Breite.

| Regel | Begründung | Verweis |
|---|---|---|
| **Inhalt:** die Ebene des eigenen Königs von links nach rechts mit Burg, Portalen, offenem Ausgang, Treppen (hinauf und hinab), Hafen, Adern je Material, Gegnern, Bossen und Königen (gestürzte ohne Krone). Ein Lichtschein zeigt den Ausschnitt der Kamera, ein Lichtring den eigenen König. Verdeckt oder erst zu entdecken ist nichts; andere Ebenen zeigt es nicht. | Orientierung ohne Karte. | `hud/radar.rs` |
| **Vorrang:** König vor Boss vor Burg vor Portal, Treppe, Ausgang und Hafen vor Gegnern vor Adern. Liegen Orte zu dicht, rückt der nachrangige daneben; nur eine Ader darf wegfallen. Hinter einem König verblassen Orte, die Burg bleibt. | Lesbar auch, wenn am Hub alles beieinanderliegt. | `hud/radar_plan.rs` |
| **Schar:** Gegner dicht beieinander werden ein Zeichen, eine lange Kolonne mehrere. Zeichen gleiten an einen neuen Platz und wechseln an der Grenze nicht hin und her. | Eine Welle hat Dutzende Gegner; das Radar bleibt ruhig. | `hud/radar_plan.rs` |
| **Platz:** Hinweise, Meldungen, Medaillons und „gesichert“ beginnen über dem Radar. Unter Seekarte, Skill-Seite und Pause sowie hinter der Ladeblende steht es nicht. | Nichts liegt übereinander. | `hud/leanplace.rs`, `hud/radar_draw.rs` |

## 6. Hinweise am Ort

| Regel | Zweck | Umsetzung |
|---|---|---|
| **Taste nur, wo sie wirkt:** Vor dem Hinweis steht die Taste nur, wenn sie an dieser Stelle etwas bewirkt. Ein fehlender Schritt steht ohne Taste da. | Niemand drückt vergeblich. | `hud/hints.rs` › `HintKind::acts` |
| **Turm und Mauer:** Sperrt die Hub-Stufe den nächsten Ausbau, steht dort „Nächster Ausbau ab Hub-Stufe n“. Auf der höchsten Stufe und während eines Ausbaus steht nichts. | Man weiß, dass zuerst die Burg dran ist. | `hub/level.rs` › `locked_by_hub` |
| **Schiff:** Tippen öffnet die Seekarte, Halten (ab rund 0,27 s) bezahlt den Laderaum. Der Hinweis nennt beide Wege, solange der Laderaum zu bezahlen ist; sonst öffnet jeder Druck sofort. | Karte und Laderaum teilen sich eine Taste. | `hud/seekarte_input.rs` › `hold_open` |
| **Fehlender Schritt:** Er erscheint nur im Stand und in Zahl-Reichweite. Gibt es mehrere Orte, gilt der nächste. Welche Schritte das Horn nennt, steht in `kampf.md` § 3.5. | Beim Vorbeireiten blitzt nichts auf. | `hud/sitehints.rs` |

## 7. Gamepad-Tasten

Ansage 🧑 2026-12-31 (B-1575, B-1580, B-1583).

| Regel | Begründung | Verweis |
|---|---|---|
| **Aufschrift zählt:** Am Switch Pro Controller wirkt die Taste mit dem Buchstaben, den das Spiel nennt. | Der Hinweis „A“ meint die Taste A. | `k3c-platform` › `backend/switchpad.rs` |
| **Tauschen:** Optionen › Steuerung › „A/B und X/Y vertauscht“ tauscht A mit B und X mit Y auf jedem Gamepad, in Menü und Spiel, sofort und dauerhaft. Standard aus; die Hinweise nennen weiter die Taste der Grundbelegung. | Wer die Lage vom Xbox-Controller gewohnt ist, stellt sie sich ein. | `input/source.rs` › `swap_faces`, `menu/controls.rs` |
| **Controller-Info:** Optionen › Controller-Info zeigt je Gamepad Bauart, gedrückte Tasten, Sticks und die ausgelöste Aktion, bis zu vier zugleich. Tasten ohne Xbox-Namen stehen darunter mit der Nummer, die Windows nennt. B leuchtet kurz und geht dann zurück, jede andere Taste zeigt die Seite nur an. | So lässt sich jede Taste prüfen, und B geht trotzdem in jedem Menü zurück. | `menu/padinfo.rs` (B-1583) |
| **Umlegen:** Beim Umschalten gehaltene Tasten wirken erst nach dem Loslassen. | A wird im selben Moment zu B und schlösse sonst die Seite. | `input/source.rs` |

## 8. Tageszeit: Uhr und Licht

Ansage 🧑 2026-12-31 (B-1576, B-1581).

| Regel | Begründung | Verweis |
|---|---|---|
| **Uhr:** Oben rechts steht ein Himmelskreis, Mittag oben, Abend rechts, Mitternacht unten, Morgen links. Ein Edelstein wandert im Uhrzeigersinn auf dem Reif. | Ein Blick zeigt, wie viel Zeit bleibt. | `hud/dayclock.rs` |
| **Licht:** Die Helligkeit wandert mit dem Edelstein. Es wird schon am späten Tag dunkler und schon vor dem Morgengrauen heller; am Wechsel selbst springt nichts. | Der Abend kommt, statt umzuschlagen. | `world/painted/dayflow.rs` |
| **Wechsel:** Meldung, Wellen und alle Regeln hängen weiter am Beginn der Tageszeit, nicht am Licht. | Das Licht kündigt an, die Meldung gilt. | `k3c-sim` › `world/cycle.rs` |
