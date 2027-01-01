//! Spielstand anwenden (Port von `engine/sim/save.go`, `applyHub` und Hilfen): legt einen gespeicherten Hub auf eine frisch
//! erzeugte Stufe.

use std::collections::BTreeMap;

use super::links::{apply_guards, apply_portals, hub_steps, values};
use super::node_mark::apply_marked_by;
use super::save::{HubSave, SiteSave, counted, key, take_one};
use super::save_economy::{apply_craft, apply_plots, apply_troops, apply_vagrants, site_by_key};
use super::{Site, World};
use crate::island::house_move::{house_on_side, unpark_all};
use crate::island::houses::is_house;
use crate::unit::camp_guard::restore_fallen;

/// Go: `applyHub`: legt einen gespeicherten Hub auf eine frisch erzeugte Stufe.
pub fn apply_hub(w: &mut World, h: &HubSave) {
    w.castle.hp = h.castle_hp;
    w.stock = h.stock.clone();
    w.wave = h.wave;
    if w.aggression.is_some() && h.aggression.is_some() {
        w.aggression = h.aggression;
    }
    w.armor_level = h.armor_level;
    w.special.clone_from(&h.special);
    if let Some(g) = w.mount_gate.as_mut() {
        g.left.clone_from(&h.mounts_left); // B-1579: schon gegen den Katalog geprüft
    }
    unpark_all(w); // B-1437: Jedes gespeicherte Haus findet seinen Platz, danach verteilt `settle` sie neu
    w.fallen.clone_from(&h.fallen);
    restore_fallen(w, h);
    for saved in &h.sites {
        apply_site(w, saved);
    }
    apply_hub_level(w, h);
    // Start-Truppen durch die gespeicherten ersetzen; Landstreicher nur, wenn der Stand sie führt (B-1246)
    w.troops.retain(|t| t.is_wild());
    apply_vagrants(w, h);
    apply_troops(w, h);
    apply_removed(w, h);
    apply_guards(w, h);
    apply_portals(w, h);
    apply_founding(w, h);
    apply_plots(w, h); // nach den Knoten: die Bäume der Plantage kommen dazu
}

/// Nimmt Abgebautes und Aufgehobenes weg und setzt die Markierungen. Mit nativen Regeln zählt jeder Eintrag genau ein
/// Vorkommen (B-1407), sonst wie in Go alle mit diesem Schlüssel.
fn apply_removed(w: &mut World, h: &HubSave) {
    let native = values(w).native_rules;
    let hit = |counts: &mut BTreeMap<String, usize>, k: &str| {
        if native {
            take_one(counts, k)
        } else {
            counts.contains_key(k)
        }
    };
    let (mut gone, mut marked) = (counted(&h.nodes_gone), counted(&h.nodes_marked));
    w.nodes.retain_mut(|n| {
        let k = key(&n.kind, n.x);
        if hit(&mut gone, &k) {
            return false;
        }
        n.marked = hit(&mut marked, &k) || n.marked;
        apply_marked_by(n, &h.nodes_marked_by);
        true
    });
    let mut taken = counted(&h.pickups_taken);
    w.pickups.retain(|p| !hit(&mut taken, &key(&p.kind, p.x)));
}

/// Der Platz eines gespeicherten Bauplatzes: gleiche Art und Lage; ein Haus hat mit nativen Regeln keinen festen Platz und
/// zählt je Seite (B-1437).
fn place_of(w: &World, saved: &SiteSave) -> Option<usize> {
    site_by_key(w, &key(&saved.kind, saved.x)).or_else(|| house_on_side(w, &saved.kind, saved.x))
}

/// Go: `applySite`: legt einen gespeicherten Bauplatz auf seinen Platz (`place_of`); gibt es ihn in dieser Version nicht
/// mehr, passiert nichts.
pub fn apply_site(w: &mut World, saved: &SiteSave) {
    let Some(si) = place_of(w, saved) else {
        return;
    };
    let state = match saved.state.as_str() {
        st @ ("waitingWorker" | "waitingMaterial" | "built" | crate::hermit::BUILDING_STATE) => st.to_string(),
        _ => "unpaid".to_string(),
    };
    let v = values(w);
    let s = &mut w.sites[si];
    if v.native_rules && is_house(&s.kind) {
        s.x = saved.x; // Aufträge und Gäste des Stands kennen das Haus an seinem Ort (`kind@x`)
    }
    s.state = state.clone();
    s.paid_gold = saved.paid_gold;
    s.fallen = saved.fallen;
    s.build_progress = saved.build_progress;
    s.hp = saved.hp;
    s.bows = saved.bows;
    s.bow_paid_gold = saved.bow_paid_gold;
    s.worker_id = None;
    let levels = v
        .buildings
        .get(&s.kind)
        .map(|b| b.levels.as_slice())
        .unwrap_or_default();
    if state == "built" && saved.level > 1 && saved.level <= levels.len() as i64 {
        s.level = saved.level;
        s.max_hp = levels[(saved.level - 1) as usize].hp;
    }
    if state == "built" {
        apply_upgrade(s, saved);
        apply_craft(&v, s, saved.craft.as_ref());
    }
}

/// B-1469: Startkapital am Platz und, solange nicht gegründet, das Bauschild statt Burg und Bauplätzen.
pub fn apply_founding(w: &mut World, h: &HubSave) {
    let Some(f) = &h.founding else {
        return;
    };
    (w.gold_pile, w.wood_pile, w.heap_left) = (f.gold, f.wood, f.allowance);
    (w.castle_gold, w.spill) = (f.castle, f.spill);
    crate::island::founding::drop_hammers(w, f.hammers);
    if f.unfounded {
        crate::island::founding::set_aside(w);
        if let Some(s) = w.sites.first_mut() {
            s.paid_gold = f.paid;
        }
    }
}

/// Go: `applyHubLevel`: übernimmt Hub-Stufe, Ausbauschritt (1 bis Schrittzahl der Stufe) und laufenden Hub-Ausbau.
pub fn apply_hub_level(w: &mut World, h: &HubSave) {
    w.hub_level = h.hub_level.max(1);
    w.hub_step = h.hub_step.max(1).min(hub_steps(w).max(1));
    if let (Some(u), Some(hub_site)) = (h.hub_upgrade.as_ref(), w.hub_site.as_mut()) {
        apply_upgrade(hub_site, u);
    }
}

/// Go: `applyUpgrade`: übernimmt einen laufenden Ausbau eines gebauten Platzes.
pub fn apply_upgrade(s: &mut Site, saved: &SiteSave) {
    if saved.upgrade == "waitingMaterial" || saved.upgrade == "waitingWorker" {
        s.upgrade = saved.upgrade.clone();
        s.build_progress = saved.build_progress;
    }
    s.upgrade_paid = saved.upgrade_paid;
}
