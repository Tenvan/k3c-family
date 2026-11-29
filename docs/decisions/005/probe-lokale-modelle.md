# Probe: Was leisten die lokalen Modelle beim Ändern von Specs? (LM2.2, B-1298/AC-08)

Gemessen am 2026-11-29 auf dem Entwicklungsrechner (AMD RX 6700 XT, Vulkan), `llama-completion` mit
`-sysf … -f … -jf <Schema> -cnv -st -ngl 99 -c 8192 -n 700 --temp 0.2 --seed 1`. Jeder Lauf startet das Programm neu
(Dauer samt Modell-Laden). Das Modell antwortet nach JSON-Schema mit Materialtausch (`teil`, `von`, `nach`) und Tönen
(`teil`, `material`, `nach`); Teile und Materialien sind im Schema fest vorgegeben. Gewertet wurde der Materialtausch.

## Aufträge

| Nr | Asset | Auftrag | Vorbild |
|---|---|---|---|
| 1 | priesterin | Die Hakama blau statt rot, der Gürtel am Rumpf bleibt rot. | – |
| 2 | priesterin | Das weiße Gewand (leinen) an beiden Armen soll purpur werden. | – |
| 3 | priesterin | Haare schwarz, nur am Teil zopf. | – |
| 4 | monarch | Der blaue Rock und die blauen Ärmel sollen smaragdgrün werden. | – |
| 5 | schwertschmied | Die schwarze Hose soll braun aus Leder sein, das Katana bleibt. | – |
| 6 | priesterin | Passe die Hose an die Farbe der Hose von @schwertschmied an. | schwertschmied |
| 7 | schwertschmied | Gib dem Kittel an Rumpf und Armen dieselbe Farbe wie der Rock von @monarch. | monarch |
| 8 | priesterin | Die Ärmel sollen aussehen wie die Ärmel von @monarch (nur die Hauptfarbe). | monarch |

## Ergebnis

„richtig“: genau die erwarteten Änderungen. „zu viel“: alles Erwartete, dazu weitere Teile. „teils“: ein Teil davon.

| Nr | Qwen3.5-4B | Dauer | Qwen2.5-VL-3B | Dauer | gemma-4-E4B |
|---|---|---|---|---|---|
| 1 | zu viel (+1) | 7,8 s | ungültig | 11,6 s | Absturz |
| 2 | richtig | 8,2 s | richtig | 4,8 s | Absturz |
| 3 | richtig | 4,7 s | falsch | 3,2 s | Absturz |
| 4 | zu viel (+2) | 8,9 s | teils (4/5) | 5,2 s | Absturz |
| 5 | richtig | 7,9 s | falsch | 3,8 s | Absturz |
| 6 | richtig | 9,3 s | zu viel (+4) | 7,9 s | Absturz |
| 7 | richtig | 7,6 s | teils (4/5) | 5,8 s | Absturz |
| 8 | richtig | 6,9 s | falsch | 7,1 s | Absturz |
| gesamt | 6 richtig, 2 zu viel, 0 ungültig | 5–9 s | 1 richtig, 1 ungültig | 3–12 s | 0 von 8 |

## Folgerungen

- **Qwen3.5-4B reicht** für Material- und Tonänderungen, auch mit Vorbild. Ein größeres Modell ist vorerst nicht nötig.
- Das JSON-Schema wird eingehalten (keine ungültige Antwort bei Qwen3.5-4B).
- Es ändert gelegentlich mehr als verlangt: Vorschau vor dem Speichern und die Begrenzung auf ein Teil sind nötig.
- `--jinja` lässt diese llama.cpp-Version abstürzen (Exit 0xC0000409). `gemma-4-E4B` stürzt auch ohne `--jinja` im
  Chat-Modus ab; ohne Chat-Vorlage liefert es Unsinn. Das Studio muss einen Absturz mit klarer Meldung zeigen.
- Pivot und Formen wurden nicht geprobt; Formen (Pfaddaten) bleiben außerhalb.
- Einen Zielwert für „gut genug“ legt 🧑 fest.
