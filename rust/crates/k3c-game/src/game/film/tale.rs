//! Das Intro einer Welt (B-1572): eine kurze Geschichte vor einem neuen Spiel. Es zeigt die erste Insel dieser Welt und endet
//! schwarz, danach blendet das Spiel auf. Welches Drehbuch eine Welt hat, steht in `tales`.

use std::sync::Arc;

use k3c_data::Data;
use k3c_platform::log;
use k3c_sim::island::WorldDef;
use k3c_sim::state::World;

use super::set::{self, Set};
use super::{Film, Phase, tales};
use crate::local::worlds::game_data;

/// Jede Welt erzählt immer auf derselben Insel; der Seed bestimmt den Wald.
const SEED: &str = "drei-kronen";

impl Film {
    /// Stellt das Intro der Welt `world` auf; `None`, wenn sie keins hat. Nie läuft das einer fremden Welt.
    pub fn tale(world: &WorldDef) -> Option<Result<Film, String>> {
        let tale = tales::of(&world.id)?;
        let build = |data: Arc<Data>| {
            let mut f = Film::on(data, world, SEED, tale.script)?;
            f.tale = true;
            set::arrange_tale(&mut f.bare.stages[0]);
            Set::new(&mut f.bare, &f.data, f.king).mount(tale.mount);
            f.stage_shot();
            log::info(
                "🚀 Intro der Welt",
                &[("welt", &world.id), ("einstellungen", &tale.script.len())],
            );
            Ok(f)
        };
        Some(game_data().map_err(|e| e.to_string()).and_then(build))
    }

    /// Schluss: schwarz, von hier an blendet das Spiel auf.
    pub(super) fn end(&mut self) {
        (self.phase, self.veil) = (Phase::Over, 1.0);
    }

    /// Lief der Film bis zum Ende?
    #[cfg(test)]
    fn told(&self) -> bool {
        self.told
    }

    /// Die Welt im Bild; ihre Reiter müssen geladen sein.
    pub fn world(&self) -> &World {
        &self.isl.stages[0]
    }
}

#[cfg(test)]
#[path = "tale_tests.rs"]
pub mod tale_tests;
