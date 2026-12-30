# B-1571 · Überholte Bilder, Fassungen und Skizzen der Vorschau sind gelöscht

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** NW23
- **Projekt:** NAC
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 🧑 Auftrag in der Sitzung, Details autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

386 alte Fassungen (1,5 GB), 908 automatische Arbeitsskizzen und verworfene Stilproben belegen mehrere GB.

## Ziel

Nur noch Gültiges liegt herum.

## Beteiligte und Zielgruppen

Ralf sieht an, jeder Rechner und jeder Agent baut nach.

## Anforderungen

- Erst sichern (B-1570), dann löschen: alte Fassungen, Arbeitsskizzen, Stilproben Pixel und Papier.
- Überholte Stücke bekommen kein Rezept und werden abgelegt, der Code bleibt vergeben.

## Nicht-Ziele

Eingecheckte Dateien des Spiels löschen.

## Regeln und Einschränkungen

Entscheidung 015. Codes ändern sich nie.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** B-1569, B-1570
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Frisch geklontes Repo, `task vorschau:bauen`, `task vorschau`: dieselben Codes mit heutigem Inhalt.

## Ausnahme- und Fehlerfälle

Scheitert ein Rezept, nennt der Lauf den Code und baut die übrigen weiter.

## Akzeptanzkriterien

- **AC-01** `.preview/` enthält je Stück nur die aktuelle Fassung.
- **AC-02** Die Liste des Gelöschten steht in den Notizen.

## Offene Fragen

keine

## Notizen

Löschen freigegeben 🧑 2026-12-30 im Dialog: „Ja, nach Sichtung löschen“, am Abend bestätigt: „Ja, löschen“.

Gelöscht am 2026-12-30, zusammen 4,1 GB: 1004 abgelöste Fassungen von 639 Stücken, 908 Arbeitsskizzen (E501 bis E1408) und die Stilproben Pixel und Papier. Mehr als die geschätzten 386 Fassungen, weil die Neuaufnahme viele weitere abgelöst hat. Vorher alle Stücke durchgesehen; die wichtigen Skizzen samt Mal-Quellen liegen in `tools/preview/sketches/` (B-1570). `.preview/` schrumpft von 5,6 auf 1,3 GB.

Nicht gelöscht: 48 abgelegte Codes ohne Rezept und die Mal-Entwürfe (2,9 GB, jetzt `.work/mal-entwuerfe`, damit der Server sie nicht wieder als Skizzen einsammelt).

Stücke mit gelöschten Fassungen (in Klammern die Zahl, wenn mehr als eine): S1 (6), S2 (4), S3 (4), F4 (2), F5 (2), F6 (2), F7 (2), F9 (2), K10 (3), K11 (3), K12 (3), K13 (2), K14 (5), K15 (4), K16 (2), K17, K18, K19, K20, K21, K22, K23, K24, K25, K26, K27, K28, K29, K30, K31, Z32 (3), Z33 (4), F34 (3), Z35 (4), F36 (2), F37 (4), F38 (4), Z39 (2), K40 (3), Z41 (3), Z42 (3), Z43 (2), Z44 (2), F45 (3), K46 (2), K47 (3), K48, K49, K51 (3), Z52 (2), S53 (2), F54 (2), Z55 (4), F56, S57 (2), F58 (2), S59 (3), F60, F61 (2), F62 (2), F63, F64, F65 (3), L66 (2), F67 (2), F68 (2), F69, F70, F71 (2), Z72 (2), Z73, F74, F75, Z76 (3), Z77, L78, L79, L80, L81, L82, B83, B84 (2), B85 (2), B86 (2), B87 (3), B88 (3), S89 (3), S90 (2), S91 (2), S92 (2), B93 (2), F94 (2), F95 (2), F96 (2), F97, B98 (2), B99, B100 (3), B101, B103, S102 (2), F104, F105, F106, F107 (2), B108, B109, B110 (2), B111, B112 (2), B113, B114, B115, B116, F117 (2), B118, F119 (3), F120 (3), B121 (2), B122 (2), B123, F124, F125 (2), F126 (2), S127 (2), S128 (2), F129 (2), F130, F131, F132, F133, F134 (2), B135, B136 (2), B137 (2), B138, B139 (2), B140, B141, F142, F143, B144 (2), F145, F146, B147, B148, B149, B150, B151, F152, F153, B154, M155 (2), M156, M157, M158, M159 (2), S160 (4), S161 (5), S162 (3), S163 (5), K164, K165 (3), K166, K167, K168, K169, K170 (2), K171, K172, K173, K174, K175, K176, K177, S178, S179, S180, S181 (2), S182, S183, S184, S185 (2), S186, S187, S188 (2), S189, S190 (2), F191, F192, F193, F194, F195, F196, F197, F198, F199, F200, F201, F202, F203, F204, F205, F206, S207, S208 (4), S209, S210 (2), S211, S212 (3), S215, S216, S217 (2), S218 (2), K219, K220, K221 (3), K222 (3), K223 (4), K224 (2), K225 (2), K226 (4), K227 (2), K228, K229, K230, K231, K232, K233, S234, S235, K236, S237, S238 (2), S239, S240, S241, S242, S243, S244, S245, S246, S247, S248, S249, S250, S251, S252, S253, S254, S255, S256 (2), S257 (2), S258 (4), S259 (2), S260 (4), S261 (2), S262 (2), S263 (2), S264 (2), S265 (2), K266, K267, K268, K269, K270, K271, K272, K273, K274, K275, K276, K277, L278 (3), L279 (2), L280 (2), L281 (2), L282 (2), L283 (2), L284 (2), L285 (3), L286 (3), K287 (2), K288, S289 (2), S290 (2), S291 (2), S292 (2), S293 (2), S294 (2), S295 (2), S296, S297 (2), S298 (2), S299 (2), S300 (2), S301 (2), S302, L303, L304, F305, F306, F307, F308, F309, F310, F311, F312, F313, F314, S315 (4), S316 (4), S317 (2), S318, S319, S320 (2), L321, L322, L323, L324, L325, L326, L327, L328, S329, S330, S331, S332, S333, S334 (2), S335 (2), S336 (2), S337 (2), S338 (2), S339 (2), S340 (2), S341 (2), L342 (2), L343 (2), L344 (2), L345 (2), L346 (2), L347 (2), S348, S349, S350, L351, F352, F353, F354, F355, F356, F357, F358, F359, F360, F361, S362, S363 (2), S364, S365, S366, S367 (2), S368, S369, S370, S371, S372, S373, S374, S375, S376, S377, S378, S379, S380, S381, S382, S383, S384, S385, S386, S387, S388, S389, S395, S396, S397, S398, S399, S405, L406, L407, L408, L409, L410, S411, S412 (2), S413 (2), K414, K416, K417, K418, K419, K420, K421, K422, K423, K424, K425, K427 (3), K428 (3), K429 (3), K430 (3), K431, K432, S435, S438, S439 (2), S440, S441, S442, S443, S444, S445, S446, L447, L448 (2), L449, L450 (2), S451, S452 (2), S453, S454, S455, F456, F457 (2), F458 (2), F459, F460, F461 (2), F462 (2), S463 (2), S464 (2), S465 (2), S466 (2), S467, S468, S469 (2), S470 (2), S471 (2), S472 (2), S473 (2), S474 (2), S475 (2), S476 (2), S477 (2), S478 (2), S479 (2), S480, S481, S482, S483, S484, S485, S486, S487, S488, S489, S490, S491, S492, S493, B495, B498, L500 (4), L501 (4), L502 (4), L503 (3), S505 (2), S506 (2), S507 (2), S508, S509 (2), L510, L511, B512, B513, B514, B515, B516, B517 (2), B518, B519, B520, B521, B522, B523, B524, B525, B526, B527, B528, B529, B530, B531, S532, S533 (2), L534, L535, B536, B537, B538, B539, B540, B541, B542, B543, B544, B545, B546, B547 (2), B548, B549, B550, B551, F552, F553 (2), F554, F555, F556, B557, S558, B559, B560, S561, L562, L563, S564, B565, B566, B567, B568, B569, B570, B571, B572, B573, B574, B575, B576, B577, B578, B579, B580, B581, B582, B583, B584, L585 (2), L586 (3), L587 (3), L588 (3), L589 (3), L590 (3), L591 (3), S592, L593 (5), S594 (3), S595 (3), S596 (3), S597 (3), S598 (4), S599, S600, S601, L602, B603, B604, F605, F606 (2), F607 (2), F608 (2), F609 (2), F610 (2), F611 (2), F612 (2), F613 (2), L614 (3), L615 (3), F616 (2), F617 (2), F618 (2), F619 (2), F620 (2), F621 (2), F622 (2), F623 (2), F624 (2), F625 (2), F626 (2), F627 (3), F628 (2), F629 (3), F630 (2), F631 (3), F632 (2), F633 (2), F634, S635, K638, K641, K642, K643 (2), K644 (2), K645 (2), K646 (2), K647 (2), K648 (2), K649, B650 (2), B651 (2), B652 (2), K653, B656 (2), B657 (2), B658 (2), B659 (2), B660 (2), B661 (2), B662 (2), S663 (2), S664, S665 (3), S666 (2), S667, S669, S670, S671
