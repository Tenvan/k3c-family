# light.json

- **Zweck:** Versätze der Fackel-Plätze je Gebäudeart. Farben, Helligkeit der Nacht und Stärke des Feuers stehen je Ebene in `data/painted/<ebene>.json`.
- **Gelesen von:** Simulation (`rust/crates/k3c-sim/src/state/torches.rs`), Spiel (`rust/crates/k3c-game/src/world/light.rs`, Darstellung und Klang)
- **Wichtigste Werte:** `torches`
- **Regeln:** B-472

## Aufbau

| Pfad | Typ | Einheit | Bedeutung | Typische Werte |
|---|---|---|---|---|
| `torches` | Objekt | Units | Versätze der Fackel-Plätze je Gebäudeart | wall, tower |

## Wirkung auf das Balancing

Keine. Die Fackel-Versätze lädt die Simulation nur als Position der Plätze.

## Beispiele für Varianten

Nicht als Variante nutzbar: `sim.UseData` lädt diese Datei bei einer Variante nicht neu.
