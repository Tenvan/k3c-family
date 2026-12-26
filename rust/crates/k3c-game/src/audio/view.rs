//! Was die Musik von der Welt sieht.

use k3c_sim::state::World;

use super::danger::Watch;
use super::music::MusicView;
use crate::view::frame::{Frame, Scenery};

/// Die Tageszeit der Welt ("" ohne Welt).
pub fn phase_of(w: Option<&World>) -> &str {
    w.map_or("", |w| w.cycle.phase.as_str())
}

/// Der Auszug für die Musik über alle Stufen mit lokalen Spielern: Ohne Stufe und in seiner Kulisse läuft das Menü (Lobby);
/// die Gefahr und der Boss kommen aus `Watch` (im Startfilm entscheidet über den Boss allein `Frame::tone`), Tiefe zählt nur, wenn alle Spieler unter Tage stehen,
/// dann gilt die flachste Ebene; die Tageszeit der ersten Stufe gilt
/// (der Zyklus läuft auf der Insel gemeinsam).
pub fn view_of<'a>(f: &'a Frame, watch: &Watch) -> MusicView<'a> {
    if f.scenery == Scenery::Menu || f.stages.is_empty() {
        return MusicView {
            lobby: true,
            ..MusicView::default()
        };
    }
    let mut v = MusicView {
        depth: -1,
        danger: watch.danger,
        sighted: watch.sighted,
        cleared: watch.cleared,
        boss: watch.boss && f.scenery == Scenery::None,
        film: f.scenery == Scenery::Film,
        tone: f.tone,
        ..MusicView::default()
    };
    for st in &f.stages {
        let Some(w) = st.world.as_deref() else { continue };
        if v.phase.is_empty() {
            v.phase = w.cycle.phase.as_str();
        }
        if v.festival.is_empty()
            && let Some(fs) = w.festival.as_ref()
        {
            v.festival = fs.effect.as_str();
        }
        if v.depth < 0 || st.depth < v.depth {
            (v.depth, v.biome) = (st.depth, w.biome.id.as_str());
        }
    }
    v.depth = v.depth.max(0);
    v
}
