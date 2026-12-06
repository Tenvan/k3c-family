# SN1 · CLI · Sound-Nachlauf aus SND

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

SND ist geschlossen. Offen sind das Klangbild (B-935) und die ruhigere Musik (B-936). Die Slots in `data/sounds.json` nutzen viele Kenney-Kandidaten mit Piep-Charakter (`digital-audio`, `interface-sounds`, z. B. `sfx:warn`); die Musik ist für Couch-Abende zu schnell. Die Abnahme-Läufe und Hörproben von SND (B-1288) liegen in NW1.

## Ziel

Das Klangbild ist schriftlich festgelegt (warm, akustisch, Holz, Stoff, Glocken, gedämpft, langsam), kein Slot nutzt mehr einen konsoligen Kandidaten, und für die Musik liegt ein Variantenvergleich mit Empfehlung vor. Am Ende sichtbar: Klangbild-Regel, grüner Test über `data/sounds.json`, Variantenvergleich im Ticket B-936.

## Beteiligte und Zielgruppen

Spieler am Couch-Abend; Claude setzt um; 🧑 hört am TV ab (B-935/AC-03) und entscheidet den Musik-Weg (B-936).

## Anforderungen

B-935 › Akzeptanzkriterien und B-936 › Akzeptanzkriterien (ohne Hörproben 🧑), dazu:

- Geplante Sessions: SN1.1 Klangbild schriftlich und Bestandsaufnahme der Slots (B-935/AC-01); SN1.2 Slots ersetzen und Test über `data/sounds.json` (B-935/AC-02); SN1.3 Musik: Variantenvergleich mit Empfehlung (B-936/AC-01); SN1.4 Review.
- Neue Stücke und Kandidaten sind nur mit geklärter Lizenz erlaubt; die Lizenzangaben stehen im Rust-Paket (`rust/paket/**`).
- Eine neue Abhängigkeit (z. B. FluidSynth oder eine DAW) braucht die Zustimmung von 🧑; der Variantenvergleich nennt sie.

## Nicht-Ziele

Den Musik-Austausch selbst (B-936/AC-02) vor der Entscheidung von 🧑; Mischung und Lautstärke-Balancing; neue Sound-Slots ohne Spielbezug.

## Regeln und Einschränkungen

Sound nur über `data/sounds.json` und `public/audio/**`; der Sound-Atlas wird mit `task gen:soundatlas` neu erzeugt. Jede Änderung bleibt ohne Sim, Balance und Gen (B-742).

- **Bereich:** `data/sounds.json`, `public/audio/**`, `tools/soundatlas/**`, `docs/rules/**`, `rust/paket/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (Hörprobe am TV), Entscheidung (Musik-Weg 1 bis 4, B-936)
- **Sperre:** –

## Beispiele

`sfx:warn` nutzt heute einen Piep-Ton aus `digital-audio` → nach SN1.2 ein gedämpfter Glocken- oder Holzklang aus einer erlaubten Kategorie.

## Ausnahme- und Fehlerfälle

Für einen Slot gibt es keinen passenden ruhigen Kandidaten → der Slot bleibt, steht mit Grund in der Liste der Ausnahmen und bekommt ein Ticket. Lizenz unklar → der Kandidat wird nicht verwendet.

## Akzeptanzkriterien

- **AC-01** Das Klangbild steht schriftlich unter `docs/rules/` (B-935/AC-01).
- **AC-02** Kein Slot in `data/sounds.json` nutzt einen Kandidaten aus den ausgeschlossenen Kategorien; ein Test prüft das (B-935/AC-02).
- **AC-03** Der Variantenvergleich zu den Musik-Wegen mit Empfehlung, Lizenz- und Abhängigkeits-Hinweis steht im Ticket B-936 (B-936/AC-01); entschieden wird durch 🧑.
- **AC-04** `task check:diff` grün.

## Offene Fragen

Welcher Musik-Weg (B-936)? Entscheidet 🧑 nach dem Variantenvergleich; bis dahin kein Austausch. Autonom entschieden: Der Sprint schließt auch ohne diese Entscheidung, B-936 wandert dann mit Grund nach NW1.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| SN1.1 | `SN1.1-klangbild-nachweis.md` | Umsetzung | autonom | fertig |
| SN1.2 | `SN1.2-musik-variantenvergleich.md` | Umsetzung | autonom | fertig |
| SN1.3 | `SN1.3-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01 und AC-02 bestanden schon (`klang.md`, `klang_tests.rs` grün, kein Slot zu ersetzen), AC-03 Variantenvergleich steht in B-936, AC-04 `check:diff` grün. Offen (🧑): Hörprobe B-935/AC-03 und die Wahl des Musik-Wegs (B-936); beide Tickets liegen deshalb in NW1. Neue Tickets: keine; Sim, Balance, Gen nicht berührt (kein Abnahme-Ticket nötig).
