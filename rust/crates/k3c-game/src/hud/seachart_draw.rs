//! Zeichnen der gemalten Seekarte „Lebendes Meer“ (B-1382, NW8.3) in einer Zelle. In gemalten Welten ersetzt sie die
//! Papierkarte (`drawsea.rs`); fehlen ihre Blätter, steht dieselbe Karte aus Flächen und bleibt bedienbar.

use k3c_platform::Canvas;

use super::Hud;
use super::layout::Rect;
use super::paint::Z_CONTENT;
use super::seachart_back::Scene;
use super::seachart_state::ChartSeat;
use super::seachart_view::{ChartView, Sheets};
use super::seekarte::SeaView;
use crate::art::{Clip, Font, STAND};

/// Schriften der Karte: Fließtext und Titel.
pub(super) type Fonts<'a> = (Option<&'a mut Font>, Option<&'a mut Font>);

/// Die Zeilen der Hinweisschilder: Warten auf Mitspieler (zuerst, damit es seinen Platz behält), Meldung, Chronik der Insel (`memo`: Abschlusszeile, Zahlen).
/// Leere entfallen; sind es mehr als `max`, weicht zuerst die Abschlusszeile.
pub(super) fn notice_lines<'a>(waiting: &'a str, report: &'a str, memo: [&'a str; 2], max: usize) -> [&'a str; 3] {
    let [done, numbers] = memo;
    let all = [waiting, report, done, numbers];
    let crowded = all.iter().filter(|l| !l.is_empty()).count() > max;
    let mut out = [""; 3];
    let kept = all
        .iter()
        .enumerate()
        .filter(|(i, l)| !l.is_empty() && !(crowded && *i == 2));
    for (slot, (_, line)) in out.iter_mut().take(max).zip(kept) {
        *slot = line;
    }
    out
}

impl Hud {
    /// Ob die Karten gemalt sind: Die Zeichenfläche kann es und die gemalte Grafik ist geladen.
    pub(super) fn painted_maps(&self) -> bool {
        let lib = self.lib.as_ref().and_then(|l| l.try_borrow().ok());
        self.can_paint && lib.is_some_and(|l| l.painted.is_some())
    }

    /// Fragt Kartenpaket und Trophäe der Welt an (vor dem Ausleihen der Bibliothek). `trophy`: Ein Andenken steht an.
    pub(super) fn chart_request(&mut self, dst: &mut dyn Canvas, trophy: bool) -> Option<Clip> {
        let mut lib = self.lib.as_ref()?.try_borrow_mut().ok()?;
        lib.chart_request(dst);
        if !trophy {
            return None;
        }
        let id = &crate::art::WorldViews::shared().of(&self.chart.world)?.trophy;
        if id.is_empty() || !lib.still(id, dst) {
            return None;
        }
        lib.still_clip(id, STAND)
    }

    /// Die offene Karte `view` des Spielers in `cell`.
    pub(super) fn draw_chart(
        &mut self,
        dst: &mut dyn Canvas,
        seat: &mut ChartSeat,
        view: &SeaView,
        cell: Rect,
        fonts: Fonts,
        (art, trophy, report): (Sheets, Option<Clip>, &str),
    ) {
        let Ok(rule) = k3c_data::scenes_sea::sea_chart() else {
            return;
        };
        #[cfg(test)]
        crate::art::asked::show("Seekarte");
        let (mut font, mut title) = fonts;
        let cv = ChartView::of(rule, cell);
        seat.model.sync(rule, view, &self.chart.world, cv.squash);
        seat.footer
            .sync(&self.lang, &view.shown.profile, view.ring.len() > 1, view.manual);
        let now = self.now.unwrap_or(0.0);
        let cam = seat.glide(&rule.camera, now, self.chart.paused, cv.width);
        let s = Scene {
            rule,
            view: cv,
            art,
            cam,
            t: seat.time,
        };
        dst.layer(Z_CONTENT);
        s.back(dst);
        s.routes(dst, &seat.model);
        s.isles(dst, &seat.model, trophy);
        self.chart_names(dst, &s, title.as_deref_mut(), &seat.model);
        s.clouds(dst, false);
        s.frame(dst);
        self.chart_more(dst, &s, seat.model.bounds);
        self.chart_title(dst, &s, title);
        let memo = seat.model.isles.iter().find(|i| i.pointed);
        let waiting = std::mem::take(&mut self.chart.waiting);
        let memo = memo.map_or(["", ""], |i| [i.done_line.as_str(), i.numbers.as_str()]);
        let missing = if view.shown.missing { waiting.as_str() } else { "" };
        // In der Bildhälfte ist neben der Fußzeile Platz für zwei Schilder
        let lines = notice_lines(missing, report, memo, if s.view.squash < 1.0 { 2 } else { 3 });
        self.chart_notice(dst, &s, font.as_deref_mut(), lines);
        self.chart.waiting = waiting;
        self.chart_footer(dst, &s, font, &mut seat.footer);
    }
}
