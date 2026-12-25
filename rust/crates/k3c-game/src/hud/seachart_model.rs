//! Das Modell der gemalten Seekarte (B-1382, NW8.3): aus den Zeilen der Karte (`seekarte.rs`) werden Inseln in
//! Reisereihenfolge mit Bild, Umriss, Platz und Weg. Neu gebaut wird nur, wenn sich Welt oder Inseln ändern; sonst
//! werden nur die Zustände nachgeführt (keine Belegung je Bild).

use k3c_data::scenes_sea::SeaChart;

use super::seachart_layout::{Place, bounds, links, place};
use super::seekarte::{SeaKind, SeaNode, SeaView};

/// Welt, deren Inselbilder gelten, wenn die eigene nichts nennt.
const STANDARD: &str = "standard";

/// Eine Insel der gemalten Karte.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Isle {
    pub id: String,
    pub name: String,
    /// Stück `seekarte/insel-…`
    pub sheet: String,
    /// [Uferradius x, Uferradius y, Gipfelhöhe]
    pub radius: [f64; 3],
    pub kind: SeaKind,
    pub current: bool,
    pub chosen: bool,
    /// der Zeiger dieses Spielers steht hier
    pub pointed: bool,
    pub done_line: String,
    pub numbers: String,
}

impl Isle {
    fn follow(&mut self, n: &SeaNode) {
        (self.kind, self.current, self.chosen) = (n.kind, n.current, n.chosen);
        self.pointed = n.cursor || n.pointed;
        for (held, new) in [
            (&mut self.name, &n.name),
            (&mut self.done_line, &n.done_line),
            (&mut self.numbers, &n.numbers),
        ] {
            if held != new {
                held.clone_from(new);
            }
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct ChartModel {
    pub world: String,
    pub isles: Vec<Isle>,
    pub places: Vec<Place>,
    pub links: Vec<(usize, usize)>,
    /// Inseln von hinten nach vorn
    pub order: Vec<usize>,
    pub bounds: [f64; 2],
    counts: Vec<usize>,
    squash: f64,
}

fn nodes(view: &SeaView) -> impl Iterator<Item = &SeaNode> {
    view.rows.iter().flat_map(|r| &r.nodes)
}

/// Inselbild der Insel an Stelle `i`: das genannte, sonst reihum eines der Welt, sonst der Standard-Welt.
pub fn picture<'a>(rule: &'a SeaChart, world: &str, id: &str, i: usize) -> &'a str {
    if let Some(named) = rule.islands.get(world).and_then(|w| w.get(id)) {
        return named;
    }
    let list = rule.fallback.get(world).or_else(|| rule.fallback.get(STANDARD));
    list.filter(|l| !l.is_empty())
        .map_or("alpenquelle", |l| l[i % l.len()].as_str())
}

impl ChartModel {
    /// Führt das Modell der Karte `view` in der Welt `world` nach; `squash` staucht die Höhen zum Horizont hin.
    pub fn sync(&mut self, rule: &SeaChart, view: &SeaView, world: &str, squash: f64) {
        let same = self.world == world
            && self.squash.to_bits() == squash.to_bits()
            && self.counts.iter().copied().eq(view.rows.iter().map(|r| r.nodes.len()))
            && self.isles.iter().map(|i| &i.id).eq(nodes(view).map(|n| &n.id));
        if !same {
            self.squash = squash;
            self.build(rule, view, world);
        }
        for (isle, n) in self.isles.iter_mut().zip(nodes(view)) {
            isle.follow(n);
        }
    }

    fn build(&mut self, rule: &SeaChart, view: &SeaView, world: &str) {
        self.world.clear();
        self.world.push_str(world);
        self.counts.clear();
        self.counts.extend(view.rows.iter().map(|r| r.nodes.len()));
        self.isles.clear();
        for (i, n) in nodes(view).enumerate() {
            let art = picture(rule, world, &n.id, i);
            self.isles.push(Isle {
                id: n.id.clone(),
                sheet: format!("seekarte/insel-{art}"),
                radius: rule.radius.get(art).copied().unwrap_or([190.0, 110.0, 200.0]),
                ..Isle::default()
            });
        }
        place(&rule.layout, &self.counts, &mut self.places);
        let horizon = rule.background.horizon;
        for p in &mut self.places {
            p.y = horizon + (p.y - horizon) * self.squash;
        }
        links(&self.places, &mut self.links);
        self.bounds = bounds(&rule.layout, &self.places);
        self.order.clear();
        self.order.extend(0..self.places.len());
        let places = &self.places;
        self.order.sort_by(|&a, &b| places[a].y.total_cmp(&places[b].y));
    }

    /// Platz der Insel, an der das Schiff liegt (ohne Angabe die erste).
    pub fn ship_at(&self) -> usize {
        self.isles.iter().position(|i| i.current).unwrap_or(0)
    }

    /// x der Insel unter dem Zeiger, sonst der des Schiffs.
    pub fn pointed_x(&self) -> f64 {
        let at = self.isles.iter().position(|i| i.pointed).unwrap_or(self.ship_at());
        self.places.get(at).map_or(0.0, |p| p.x)
    }

    pub fn ship_x(&self) -> f64 {
        self.places.get(self.ship_at()).map_or(0.0, |p| p.x)
    }
}
