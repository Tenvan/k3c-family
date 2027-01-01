//! Aufträge der Bauern (Port von `engine/sim/unit_common.go`, ab `findJob`): Auftrag suchen, Bauplatz wählen, Auftrag
//! abgeben, zum Kämpfer befördern.

use super::spot::{Duty, Key, beside};
use super::walk_to;
use super::warrior::weapon_to_fetch;
use crate::hub::level::next_level;
use crate::island::crew::stairs_of;
use crate::island::errand::{ASCEND, built_stairs};
use crate::island::storage::resource_full;
use crate::state::common::{danger_for, is_worker, outer_wall, sign, way_blocked, way_clear};
use crate::state::island_ref::IslandRef;
use crate::state::links::{
    armored_hp, each_site, gather_of, is_vein, node_free, outpost, outpost_job, repair_job, upgrade_job,
};
use crate::state::{Job, Site, World, WorldValues};
use crate::world::vein::vein_blocked;

/// Go: `findJob`: Bogen holen, sonst nächsten wartenden Bauplatz, sonst (ohne Gefahr) die markierte Ressource nächst am
/// Hub. Bei gleichem Abstand gewinnt das frühere Element, wie das stabile `sort(...)[0]` in TS.
pub fn find_job(w: &mut World, v: &WorldValues, ti: usize, mut isl: Option<&mut IslandRef>) -> Option<Job> {
    if let Some(j) = site_job(w, v, ti, isl.as_deref_mut()) {
        return Some(j);
    }
    if danger_for(w, ti) {
        return None;
    }
    let isl = isl.as_deref();
    if let Some(j) = ascend_job(w, ti, isl) {
        return Some(j); // ECO1.7: auch ein Bürger ohne Gürtel, der nicht roden darf, holt Ausrüstung von oben
    }
    if !may_gather(w, v, ti) {
        return None;
    }
    if let Some(j) = crate::island::founding::haul_job(w, ti) {
        return Some(j); // B-1469: das Startkapital zur Burg
    }
    // NW10.5: der nächste Knoten, bei gleichem Abstand der näher am Hub; in Go zählt allein der Abstand zum Hub
    let tx = w.troops[ti].x;
    let way = |x: f64| if v.native_rules { (x - tx).abs() } else { 0.0 };
    let mut best: Option<(i64, (f64, f64))> = None;
    for n in &w.nodes {
        if !n.marked || !node_free(w, n) || vein_blocked(w, v, n) || way_blocked(w, ti, n.x) {
            continue;
        }
        let resource = gather_of(v, &n.kind).map_or("", |g| g.resource.as_str());
        let key = (way(n.x), (n.x - w.hub_x).abs());
        if !resource_full(w, v, isl, resource) && best.is_none_or(|(_, b)| key < b) {
            best = Some((n.id, key));
        }
    }
    let (nid, _) = best?;
    let tid = w.troops[ti].id;
    if let Some(n) = w.node_mut(nid)
        && !is_vein(v, n)
    {
        n.worker_id = Some(tid);
    }
    Some(Job {
        r#type: "gather".into(),
        node_id: nid,
        ..Job::default()
    })
}

/// ECO1.4 (B-1194): Mit nativen Regeln roden und hauen nur Handwerker (Werkzeuggürtel mit Axt und Spitzhacke,
/// `Troop::hammer`); einzige Ausnahme ist der Bergmann (Beruf `miner`), der weiter ohne Gürtel an Fels und Adern arbeitet.
/// Ohne native Regeln (Go-Parität) sammelt jeder Bauer.
fn may_gather(w: &World, v: &WorldValues, ti: usize) -> bool {
    let t = &w.troops[ti];
    !v.native_rules || t.hammer || t.profession == "miner"
}

/// ECO1.7: Ein freier Bürger ohne Hammer und Beruf geht zur Treppe nach oben, wenn dort Ausrüstung im Regal liegt und seine
/// Stufe keine Werkstatt hat (`IslandRef::gear_above`); je Stufe höchstens einer zugleich, ein Bürger auf Besorgung nie.
pub fn ascend_job(w: &World, ti: usize, isl: Option<&IslandRef>) -> Option<Job> {
    let t = &w.troops[ti];
    let taken = t.hammer || !t.profession.is_empty(); // wie in `weapon_to_fetch`
    if !isl.is_some_and(|i| i.gear_above) || !t.serving() || taken || t.errand_from != 0 || t.errand_wait > 0.0 {
        return None;
    }
    let busy = w
        .troops
        .iter()
        .any(|o| o.job.as_ref().is_some_and(|j| j.r#type == ASCEND));
    (!busy).then(|| Job {
        r#type: ASCEND.into(),
        ..Job::default()
    })
}

/// ECO1.7, B-1392: zur gebauten Treppe des Auftrags laufen; angekommen steht `amount` auf 1, den Rest tun `island::errand`
/// und `island::crew`. Wer dort warten muss (Gegner am Ausgang), steht neben den anderen (B-1396).
pub fn to_stairs(w: &mut World, v: &WorldValues, ti: usize, dt: f64) {
    let stairs = w.troops[ti].job.as_ref().and_then(|j| stairs_of(&j.r#type));
    let Some(x) = stairs.and_then(|kind| built_stairs(w, kind)) else {
        w.troops[ti].job = None; // die Treppe gibt es nicht mehr
        return;
    };
    let waits = v.native_rules && w.troops[ti].job.as_ref().is_some_and(|j| j.amount == 1);
    let x = if waits {
        beside(w, ti, Key::new(Duty::Wait), x, f64::INFINITY)
    } else {
        x
    };
    if walk_to(w, v, ti, x, dt)
        && let Some(j) = w.troops[ti].job.as_mut()
    {
        j.amount = 1;
    }
}

/// Go: `siteJob`: Bogen holen, den nächsten wartenden Bauplatz bauen oder (ohne Gefahr) reparieren; `None`, wenn es
/// nichts zu tun gibt.
pub fn site_job(w: &mut World, v: &WorldValues, ti: usize, isl: Option<&mut IslandRef>) -> Option<Job> {
    if let Some(j) = weapon_to_fetch(w, v, ti) {
        return Some(j);
    }
    if let Some(j) = build_job(w, ti) {
        return Some(j);
    }
    repair_job(w, ti, isl).or_else(|| help_job(w, ti))
}

/// B-1539: Mithelfen erst, wenn kein Platz und keine Reparatur wartet. Der Platz bleibt dem ersten gehören.
pub(crate) fn help_job(w: &World, ti: usize) -> Option<Job> {
    if !w.troops[ti].hammer {
        return None;
    }
    help_site(w, ti).map(build_order)
}

fn build_order(sid: i64) -> Job {
    Job {
        r#type: "build".into(),
        site_id: sid,
        ..Job::default()
    }
}

/// NW10.5, nur native Regeln: Ist es für die Truppe `ti` gefährlich und liegt `x` jenseits der äußersten fertigen Mauer?
fn out_in_danger(w: &World, ti: usize, x: f64) -> bool {
    let side = sign(x - w.hub_x);
    danger_for(w, ti) && outer_wall(w, side).is_some_and(|m| (x - m.x) * side > 0.0)
}

/// B-1508: Darf die Truppe `ti` gerade nicht an `x` arbeiten? Handwerker (native Regeln) nur draußen vor der Mauer bei
/// Nacht oder mit einem Gegner in Hörweite des Weges; in der reinen Nacht geht innerhalb der Mauern alles weiter.
pub(crate) fn work_blocked(w: &World, ti: usize, x: f64) -> bool {
    if w.troops[ti].hammer && crate::state::links::values(w).native_rules {
        way_blocked(w, ti, x) || out_in_danger(w, ti, x)
    } else {
        danger_for(w, ti)
    }
}

/// Lässt die Truppe `ti` bei Gefahr ihren Auftrag liegen?
pub(super) fn must_leave(w: &World, v: &WorldValues, ti: usize) -> bool {
    let drops = leave_on_danger(w, w.troops[ti].job.as_ref()) && !stays_at_work(w, ti);
    drops || leave_build(w, v, ti)
}

/// B-1508: Darf die Truppe `ti` an `x` reparieren oder ausbauen? Ein Prädikat fürs Annehmen und Behalten, sonst bezahlte
/// sie jeden Takt neu. Nachts nur hinter einer Mauer, Vorposten nur ohne Gefahr.
pub(crate) fn may_work(w: &World, ti: usize, x: f64) -> bool {
    if work_blocked(w, ti, x) || (danger_for(w, ti) && outpost(w, x)) {
        return false;
    }
    w.cycle.phase != "night" || outer_wall(w, sign(x - w.hub_x)).is_some()
}

/// B-1508: Behält die Truppe `ti` trotz Nacht ihre Reparatur oder ihren Ausbau, weil der Platz innerhalb liegt?
fn stays_at_work(w: &World, ti: usize) -> bool {
    let t = &w.troops[ti];
    let job = t
        .job
        .as_ref()
        .filter(|j| matches!(j.r#type.as_str(), "build" | "repair"));
    job.and_then(|j| w.site(j.site_id))
        .is_some_and(|s| may_work(w, ti, s.x))
}

/// Lässt die Truppe `ti` bei Gefahr ihren Bauauftrag liegen (NW10.5)? Vor der Mauer immer, im Hof nur, wenn vor ihr ein
/// Gegner in Hörweite des Weges ist; einer hinter ihr hält sie nicht auf. Der Platz bleibt bezahlt und wartet.
pub(super) fn leave_build(w: &World, v: &WorldValues, ti: usize) -> bool {
    let t = &w.troops[ti];
    let build = t.job.as_ref().filter(|j| v.native_rules && j.r#type == "build");
    let Some(x) = build.and_then(|j| w.site(j.site_id)).map(|s| s.x) else {
        return false;
    };
    let hearing = v.troops.get("peasant").map_or(0.0, |d| d.fetch_enemy_distance);
    let ahead = t.x + (x - t.x).clamp(-hearing, hearing);
    out_in_danger(w, ti, x) || !way_clear(w, ahead, x)
}

/// Go: `buildJob`: nächster wartender Bauplatz ohne Bauer, Ausbauten und Vorposten nur ohne Gefahr; `None`, wenn es
/// keinen gibt.
pub fn build_job(w: &mut World, ti: usize) -> Option<Job> {
    if !w.troops[ti].hammer {
        return None; // nur Handwerker bauen (B-950)
    }
    let tid = w.troops[ti].id;
    let sid = open_site(w, ti)?;
    if let Some(s) = w.site_mut(sid) {
        s.worker_id = Some(tid);
    }
    Some(build_order(sid))
}

/// Der nächste wartende Bauplatz ohne Bauer, den die Truppe `ti` gerade annehmen darf.
pub(crate) fn open_site(w: &World, ti: usize) -> Option<i64> {
    let tx = w.troops[ti].x;
    let native = crate::state::links::values(w).native_rules;
    let danger = danger_for(w, ti);
    let mut best: Option<(i64, f64)> = None;
    each_site(w, &mut |s| {
        // Ausbau und Vorposten bleiben bei Gefahr liegen, auch bei Gefahr am Weg dorthin (B-1253)
        let stop = work_blocked(w, ti, s.x) || way_blocked(w, ti, s.x);
        let waiting = (s.state == "waitingWorker" || (s.upgrade == "waitingWorker" && !stop))
            && !((stop || danger) && outpost(w, s.x));
        let waiting = waiting && !(native && (way_blocked(w, ti, s.x) || out_in_danger(w, ti, s.x)));
        if waiting && !is_worker(w, s.worker_id) && best.is_none_or(|(_, bx)| (s.x - tx).abs() < (bx - tx).abs()) {
            best = Some((s.id, s.x));
        }
    });
    best.map(|(sid, _)| sid)
}

/// B-1539: Der nächste Bau, an dem noch ein Helfer fehlt; große Bauten nehmen bis zu drei Handwerker. Der Platz bleibt
/// dem ersten gehören, der Helfer trägt nur den Auftrag.
fn help_site(w: &World, ti: usize) -> Option<i64> {
    let v = crate::state::links::values(w);
    if !v.native_rules {
        return None;
    }
    let tx = w.troops[ti].x;
    let mut best: Option<(i64, f64)> = None;
    each_site(w, &mut |s| {
        let waiting = s.state == "waitingWorker" || s.upgrade == "waitingWorker";
        if !waiting || !is_worker(w, s.worker_id) || best.is_some_and(|(_, bx)| (s.x - tx).abs() >= (bx - tx).abs()) {
            return;
        }
        if work_blocked(w, ti, s.x) || way_blocked(w, ti, s.x) || out_in_danger(w, ti, s.x) {
            return;
        }
        let seconds = build_time(w, &v, s);
        let e = &v.economy;
        let crew = 1
            + usize::from(e.second_builder_seconds > 0.0 && seconds >= e.second_builder_seconds)
            + usize::from(e.third_builder_seconds > 0.0 && seconds >= e.third_builder_seconds);
        let builds =
            |t: &&crate::state::Troop| t.job.as_ref().is_some_and(|j| j.r#type == "build" && j.site_id == s.id);
        if w.troops.iter().filter(builds).count() < crew {
            best = Some((s.id, s.x));
        }
    });
    best.map(|(sid, _)| sid)
}

/// B-1539: Ein Helfer geht, sobald anderswo ein Platz ganz ohne Bauer wartet.
pub(super) fn helper_leaves(w: &World, v: &WorldValues, ti: usize, site: &Site) -> bool {
    let helps = site.worker_id != Some(w.troops[ti].id) && is_worker(w, site.worker_id);
    v.native_rules && helps && open_site(w, ti).is_some()
}

/// Bauzeit des Platzes: beim Ausbau die der nächsten Stufe (der Dev-Preis `cheap` ändert sie nicht).
pub(crate) fn build_time(w: &World, v: &WorldValues, site: &Site) -> f64 {
    if site.upgrade == "waitingWorker" {
        return next_level(w, None, site).map_or(0.0, |l| l.build_seconds);
    }
    v.buildings.get(site.kind.as_str()).map_or(0.0, |b| b.build_seconds)
}

/// Go: `releaseJob`: gibt den Auftrag ab und den Knoten oder Platz frei, den diese Truppe belegt hatte.
pub fn release_job(w: &mut World, ti: usize) {
    let tid = w.troops[ti].id;
    let Some(job) = w.troops[ti].job.take() else {
        return;
    };
    if job.r#type == "gather"
        && let Some(n) = w.node_mut(job.node_id)
        && n.worker_id == Some(tid)
    {
        n.worker_id = None;
    }
    if (job.r#type == "build" || job.r#type == "repair")
        && let Some(s) = w.site_mut(job.site_id)
        && s.worker_id == Some(tid)
    {
        s.worker_id = None;
    }
}

/// Go: `makeArcher` befördert zum Bogenschützen.
pub fn make_archer(w: &mut World, ti: usize) {
    make_fighter(w, ti, "archer");
}

/// Die Seite (-1 links, 1 rechts), auf der weniger Kämpfer der Art `kind` stehen, `except` nicht mitgezählt.
pub(crate) fn weaker_side(w: &World, kind: &str, except: Option<usize>) -> f64 {
    let (mut left, mut right) = (0, 0);
    for (oi, o) in w.troops.iter().enumerate() {
        if Some(oi) == except || o.kind != kind {
            continue;
        }
        if o.anchor_x < w.hub_x {
            left += 1;
        } else {
            right += 1;
        }
    }
    if left <= right { -1.0 } else { 1.0 }
}

/// Go: `makeFighter` befördert zur Figur `kind` (Werte aus troops.json). Die Seite wird so gewählt, dass beide Seiten mit
/// dieser Figur gleich stark besetzt sind (Krieger zählen für sich, Q38).
pub fn make_fighter(w: &mut World, ti: usize, kind: &str) {
    let side = weaker_side(w, kind, Some(ti));
    let hero = crate::building::round_table::hp_factor(&crate::state::links::values(w), &w.troops[ti]); // B-1418
    let hp = armored_hp(w, kind) * hero; // mit der Rüstung des Hubs (building_upgrades.go)
    let anchor = w.hub_x + side;
    let t = &mut w.troops[ti];
    t.kind = kind.to_string();
    t.hp = hp;
    t.max_hp = hp;
    t.cooldown = 0.0;
    t.job = None;
    t.anchor_x = anchor;
    t.profession.clear();
    t.work_site = 0;
}

/// Go: `leaveOnDanger`: Sammeln, Reparatur, Ausbau, der Weg zur Treppe und jeder Auftrag an einem Vorposten (building_outpost.go) bleiben bei
/// Gefahr liegen.
pub fn leave_on_danger(w: &World, j: Option<&Job>) -> bool {
    j.is_some_and(|j| {
        let typ = j.r#type.as_str();
        typ == "gather"
            || typ == "repair"
            || typ == "haulWood"
            || typ == "haulGold"
            || stairs_of(typ).is_some()
            || upgrade_job(w, j)
            || outpost_job(w, j)
    })
}
