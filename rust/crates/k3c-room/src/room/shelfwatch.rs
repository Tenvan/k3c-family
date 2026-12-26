//! B-1452: Liegt ein Hammer im Regal, während ein freier Bürger ihn nicht holt, hält das Protokoll fest, was jeder Bürger
//! gerade tut. Die Aufträge stehen in keinem Spielstand, ohne diese Zeile ist der Fall nicht nachzustellen.

use k3c_sim::state::World;

/// Die Bürger der Stufe als Text, `None`, wenn kein Hammer liegt oder jeder freie Bürger ihn schon holt.
pub fn stalled_hammer(w: &World) -> Option<String> {
    let stock: i64 = w.sites.iter().map(|s| s.hammers).sum();
    let free = |t: &&k3c_sim::state::Troop| t.serving() && !t.hammer && t.profession.is_empty();
    let fetching = |t: &k3c_sim::state::Troop| t.job.as_ref().is_some_and(|j| j.r#type == "fetchHammer");
    if stock == 0 || !w.troops.iter().filter(free).any(|t| !fetching(t)) {
        return None;
    }
    let list: Vec<String> = w
        .troops
        .iter()
        .filter(|t| t.kind == "citizen" && !t.wild)
        .map(|t| {
            let job = t.job.as_ref().map_or("-", |j| j.r#type.as_str());
            let (x, hammer, fleeing) = (t.x.round(), t.hammer, t.fleeing);
            format!(
                "x={x} auftrag={job} guertel={hammer} beruf={:?} flieht={fleeing} feind={}",
                t.profession, t.near_foe
            )
        })
        .collect();
    Some(format!("regal={stock}; {}", list.join("; ")))
}
