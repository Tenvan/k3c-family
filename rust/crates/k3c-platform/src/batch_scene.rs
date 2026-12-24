//! Aufrufe der gemalten Szene im Sammler: Beginn, Punktlichter, Stücke, Wasser.

use super::{Body, Frame, SOLID, SceneCall};
use crate::TexId;
use crate::scene::{Art, Lamp, PaintInst, Rgb, Scene, Sky};

impl Frame {
    /// Beginn einer gemalten Szene; Punktlichter danach gehören zu ihr.
    pub(crate) fn push_scene(&mut self, s: &Scene) {
        let at = self.lamps.len() as u32;
        self.scene_at = Some((self.layer, self.clip, s.tones.flat()));
        self.scenes.push(SceneCall {
            scene: *s,
            lamps: at..at,
            width: self.width(),
        });
        self.push(SOLID, Body::Scene(self.scenes.len() as u32 - 1));
    }

    /// Mittleres Licht der gemalten Szene, wenn der nächste Aufruf in ihr liegt und beleuchtet werden soll.
    pub(crate) fn scene_light(&self) -> Option<Rgb> {
        self.scene_at
            .filter(|(z, c, _)| self.shade && (*z, *c) == (self.layer, self.clip))
            .map(|(_, _, l)| l)
    }

    /// Himmel der Szene, solange eine läuft.
    pub(crate) fn running_sky(&self) -> Option<Sky> {
        self.scene_at?;
        self.scenes.last().map(|s| Sky {
            x: s.scene.source.x,
            strength: s.scene.source.strength,
            height: s.scene.source.height,
            side: s.scene.source.side,
            night: s.scene.night,
        })
    }

    pub(crate) fn push_lamp(&mut self, l: &Lamp) {
        self.lamps.push(*l);
    }

    pub(crate) fn push_paint(&mut self, tex: u32, art: Art, inst: PaintInst) {
        self.raw_paints.push(inst);
        self.push(tex, Body::Paint(self.raw_paints.len() as u32 - 1, art));
    }

    pub(crate) fn push_water(&mut self, strokes: TexId) {
        self.push(strokes.0, Body::Water);
    }
}
