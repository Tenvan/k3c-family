//! Unterer Teil der Skill-Seite (`drawskills.rs`): die Zeilen zur Auswahl und die Tastenzeile mit dem Zurücksetzen.

use super::Hud;
use super::draw::space_w;
use super::drawlean::Pen;
use super::drawskills::{HEADS, MEDAL_UNITS, SkillArt, look_of};
use super::keyline::{KeyLine, LINE_SEGS};
use super::paint::TextSlot;
use super::skillmenu::{MenuEntry, RESPEC_ID};
use super::skillpage::{Fact, SkillPage, bloom_of};
use super::skillplace::{Look, Plan};
use crate::art::gilt::{self, GILT};

// Gemessene Texte nach den Überschriften (`TextSlot::page`), zuletzt die Tasten des Fußes
const NAME: usize = HEADS;
const TAG: usize = HEADS + 1;
const TEXT: usize = HEADS + 2;
const FACT: usize = HEADS + 3;
const KEY: usize = HEADS + 7;
const RESPEC: usize = HEADS + 9;
const FOOT: usize = HEADS + 10;

impl Hud {
    /// Zeilen zur Auswahl: großes Medaillon, Name mit Linie und Zustand, der Satz und die Werte.
    #[allow(clippy::too_many_arguments)] // Lage, Maße, Texte und Auswahl gehören zusammen
    pub(super) fn skill_detail(
        &mut self,
        pen: &mut Pen,
        plan: &Plan,
        l: &Look,
        page: &SkillPage,
        (entry, cursor): (Option<&MenuEntry>, i64),
        art: &SkillArt,
        a: f64,
    ) {
        let (k, d) = (pen.k, plan.detail);
        gilt::rule(
            pen.dst,
            (d.x, d.x + d.w),
            d.y,
            (1.6 * k).max(1.0),
            (true, true),
            0.8 * a,
        );
        gilt::gem(pen.dst, d.x + d.w / 2.0, d.y + 0.8 * k, 5.0 * k, a);
        let (mut x, r) = (d.x, l.big * k);
        if let (Some(e), Ok(i)) = (entry.filter(|e| e.id != RESPEC_ID), usize::try_from(cursor)) {
            let (mid, unit) = ((x + r, d.y + d.h / 2.0 + 4.0 * k), 0.94 * r / MEDAL_UNITS);
            self.paint.glow(pen.dst, mid, 1.7 * r, look_of(&e.line).1, 0.32 * a);
            self.skill_medal(pen, (art, i, bloom_of(e)), mid, unit, a);
            x += 2.0 * r + 34.0 * k;
        }
        let y = d.y + if l.beside { 12.0 } else { 18.0 } * k;
        let (px, slot) = (l.name_px * k, TextSlot::page(NAME));
        let (w, h) = self
            .paint
            .measure_text(pen.title.as_deref(), pen.p, slot, &page.name, px);
        pen.metal(GILT, &page.name, (x, y), px, a);
        let small = l.tag_px * k;
        let (_, th) = self
            .paint
            .measure_text(pen.f.as_deref(), pen.p, TextSlot::page(TAG), &page.tag, small);
        // Zeile und Name stehen auf derselben Grundlinie
        pen.ink(
            &self.paint,
            &page.tag,
            (x + w + 26.0 * k, y + 0.74 * h - 0.72 * th),
            small,
            0.85 * a,
        );
        let line = y + h + if l.beside { 0.0 } else { 4.0 } * k;
        let right = if l.beside {
            self.skill_facts(pen, l, page, (d.x + d.w, y + 8.0 * k), a)
        } else {
            d.x + d.w
        };
        let room = right - x - 20.0 * k;
        let (w, h) = self.measured_text(pen, &page.text, l.text_px * k);
        let px = l.text_px * k * (room / w.max(1.0)).min(1.0);
        pen.ink(&self.paint, &page.text, (x, line), px, a);
        if !l.beside {
            self.skill_facts(pen, l, page, (x, line + h + 14.0 * k), a);
        }
    }

    fn measured_text(&mut self, pen: &Pen, s: &str, px: f64) -> (f64, f64) {
        self.paint
            .measure_text(pen.f.as_deref(), pen.p, TextSlot::page(TEXT), s, px)
    }

    /// Abklingzeit, Reichweite und Taste nebeneinander ab `x`; neben dem Satz (`beside`) enden sie bei `x`. Liefert die
    /// linke Kante.
    fn skill_facts(&mut self, pen: &mut Pen, l: &Look, page: &SkillPage, (x, y): (f64, f64), a: f64) -> f64 {
        let k = pen.k;
        let facts = [page.cooldown.as_ref(), page.range.as_ref()];
        let mut wide = [0.0; 3];
        for (i, f) in facts.iter().enumerate() {
            if let Some(f) = f {
                wide[i] = self.fact_width(pen, l, f, i);
            }
        }
        let keyed = !page.key.label.is_empty();
        if keyed {
            let f = pen.f.as_deref();
            let small = l.label_px * k;
            let (w, _) = self
                .paint
                .measure_text(f, pen.p, TextSlot::page(KEY), &page.key_label, small);
            wide[2] = w + 12.0 * k + self.key_width(f, pen.p, TextSlot::page(KEY + 1), &page.key, l.key_h * k);
        }
        let gap = 44.0 * k;
        let shown = wide.iter().filter(|w| **w > 0.0).count();
        let from = if l.beside {
            x - wide.iter().sum::<f64>() - gap * shown.saturating_sub(1) as f64
        } else {
            x
        };
        let mut x = from;
        for (i, f) in facts.iter().enumerate() {
            if let Some(f) = f {
                self.skill_fact(pen, l, f, (x, y, wide[i]), a);
                x += wide[i] + gap;
            }
        }
        if keyed {
            let (h, small) = (l.value_px * 1.2 * k, l.label_px * k);
            pen.ink(
                &self.paint,
                &page.key_label,
                (x, y + (h - 1.2 * small) / 2.0),
                small,
                0.8 * a,
            );
            let w = self.key_width(pen.f.as_deref(), pen.p, TextSlot::page(KEY + 1), &page.key, l.key_h * k);
            let mid = (x + wide[2] - w / 2.0, y + h / 2.0);
            self.gold_key(pen, TextSlot::page(KEY + 1), &page.key, mid, (w, l.key_h * k), 1.0, a);
        }
        from
    }

    fn fact_width(&mut self, pen: &Pen, l: &Look, f: &Fact, i: usize) -> f64 {
        let (k, slot) = (pen.k, FACT + 2 * i);
        let (w, _) = self
            .paint
            .measure_text(pen.f.as_deref(), pen.p, TextSlot::page(slot), &f.label, l.label_px * k);
        let title = pen.title.as_deref();
        let (v, _) = self
            .paint
            .measure_text(title, pen.p, TextSlot::page(slot + 1), &f.value, l.value_px * k);
        w + 12.0 * k + v
    }

    /// Ein Wert: Beschriftung in Papierweiß, die Zahl in Gold rechtsbündig dahinter.
    fn skill_fact(&mut self, pen: &mut Pen, l: &Look, f: &Fact, (x, y, w): (f64, f64, f64), a: f64) {
        let (h, small, px) = (l.value_px * 1.2 * pen.k, l.label_px * pen.k, l.value_px * pen.k);
        pen.ink(&self.paint, &f.label, (x, y + (h - 1.2 * small) / 2.0), small, 0.8 * a);
        let v = pen.title.as_deref().map_or(0.0, |t| t.measure(&f.value, px).0);
        pen.metal(GILT, &f.value, (x + w - v, y), px, a);
    }

    /// Fuß: Bedienhinweis links, das Zurücksetzen als letzter Eintrag rechts.
    pub(super) fn skill_foot(
        &mut self,
        pen: &mut Pen,
        plan: &Plan,
        l: &Look,
        line: &mut KeyLine,
        (respec, chosen): (&str, bool),
        a: f64,
    ) {
        let (k, px) = (pen.k, l.foot_px * pen.k);
        let (mut x, h) = (plan.detail.x, l.key_h * 0.9 * k);
        let mid = plan.foot + 0.6 * px;
        if let Some(f) = pen.f.as_deref() {
            line.measure(f);
        }
        for i in 0..line.n.min(LINE_SEGS) {
            let g = &line.segs[i].g;
            if g.key.is_empty() {
                let w = pen.f.as_deref().map_or(0.0, |f| line.seg_width(i, f, px, h).0);
                pen.ink(&self.paint, &g.label, (x, plan.foot), px, 0.75 * a);
                x += w + space_w(px);
                continue;
            }
            let slot = TextSlot::page(FOOT + i.min(7));
            let w = self.key_width(pen.f.as_deref(), pen.p, slot, g, h);
            self.gold_key(pen, slot, g, (x + w / 2.0, mid), (w, h), 1.0, a);
            x += w + space_w(px);
        }
        if respec.is_empty() {
            return;
        }
        let right = plan.detail.x + plan.detail.w;
        let (w, _) = self
            .paint
            .measure_text(pen.f.as_deref(), pen.p, TextSlot::page(RESPEC), respec, px);
        let at = (right - w - 24.0 * k, plan.foot);
        if chosen {
            pen.metal_text(GILT, respec, at, px, a);
            for x in [at.0 - 16.0 * k, right - 8.0 * k] {
                self.paint.glow(pen.dst, (x, mid), 26.0 * k, 0xffc860, 0.7 * a);
                gilt::gem(pen.dst, x, mid, 7.0 * k, a);
            }
        } else {
            pen.ink(&self.paint, respec, at, px, 0.75 * a);
        }
    }
}
