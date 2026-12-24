//! Der Hall eines Raums (B-1351): Sechzehn Verzögerungen füttern sich über eine Mischung ohne Verlust gegenseitig, jede
//! Runde verliert so viel, dass der Klang nach `Room::seconds` verklungen ist, die Höhen früher. Er liefert nur den Nachklang;
//! der direkte Klang läuft unverzögert daran vorbei. Reine Rechnung ohne Gerät: Soundkarte und Tonband hören dasselbe.

/// Ein Raum, in den Stimmen einen Anteil schicken ([`crate::AudioOut::play_in`]).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Room {
    /// Nachhallzeit in Sekunden (bis -60 dB)
    pub seconds: f32,
    /// Sekunden bis zum ersten Rückwurf
    pub before: f32,
    /// Oberhalb dieser Frequenz (Hz) schlucken die Wände spürbar
    pub tone: f32,
}

const LINES: usize = 16;
/// Laufzeiten in Sekunden für einen Raum mit 3 s Nachhall, ohne gemeinsame Teiler; kleine Räume haben kürzere.
const TIMES: [f32; LINES] = [
    0.0297, 0.0331, 0.0371, 0.0411, 0.0437, 0.0478, 0.0530, 0.0571, 0.0599, 0.0643, 0.0677, 0.0713, 0.0761, 0.0797,
    0.0839, 0.0887,
];
/// Darunter bleibt der Raum still: Grollen verschmiert den Klang nur.
const LOW_HZ: f32 = 140.0;
/// Hält die Rechnung aus dem Bereich winziger Zahlen, in dem der Prozessor langsam wird (-400 dB).
const DUST: f32 = 1e-20;

/// Rechnet den Nachklang Zeitpunkt für Zeitpunkt.
pub struct Hall {
    /// eine Zeile je Zeitpunkt; Länge eine Zweierpotenz
    rows: Vec<[f32; LINES]>,
    reach: [usize; LINES],
    keep: [f32; LINES],
    soft: [f32; LINES],
    /// Anteil des neuen Werts im Tiefpass
    open: f32,
    before: Vec<f32>,
    low: f32,
    low_step: f32,
    gain: f32,
    now: usize,
    /// Zeitpunkte ohne Eingang, und ab wann nichts mehr klingt
    quiet: usize,
    end: usize,
}

/// Mischt die Leitungen ohne Verlust (Hadamard): Jede hört danach alle anderen.
fn mingle(v: &mut [f32; LINES]) {
    for half in [8, 4, 2, 1] {
        for block in v.chunks_exact_mut(2 * half) {
            let (a, b) = block.split_at_mut(half);
            for (x, y) in a.iter_mut().zip(b) {
                (*x, *y) = (*x + *y, *x - *y);
            }
        }
    }
    for x in v {
        *x *= 0.25; // 1 / √16
    }
}

#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_precision_loss,
    clippy::cast_sign_loss
)]
impl Hall {
    pub fn new(room: &Room, rate: u32) -> Hall {
        let rate = rate.max(1) as f32;
        let seconds = room.seconds.clamp(0.1, 12.0);
        let size = (seconds / 3.0).clamp(0.35, 1.3);
        let reach = TIMES.map(|t| ((t * size * rate) as usize).max(1));
        let keep = reach.map(|n| 10f32.powf(-3.0 * n as f32 / (seconds * rate)));
        // Mittlere Leistung je Leitung bei Rauschen mit Leistung 1: So bleibt der Raum gleich laut, ob er kurz oder lang klingt.
        let power = keep.iter().map(|g| g * g / (1.0 - g * g)).sum::<f32>() / LINES as f32;
        let one_pole = |hz: f32| 1.0 - (-std::f32::consts::TAU * hz / rate).exp();
        let longest = reach.iter().copied().max().unwrap_or(1);
        let before = ((room.before.max(0.0) * rate) as usize).max(1);
        Hall {
            rows: vec![[0.0; LINES]; (longest + 1).next_power_of_two()],
            reach,
            keep,
            soft: [0.0; LINES],
            open: one_pole(room.tone.clamp(200.0, 0.45 * rate)),
            before: vec![0.0; before],
            low: 0.0,
            low_step: one_pole(LOW_HZ),
            gain: 1.0 / (power * LINES as f32 / 2.0).sqrt().max(1e-3),
            now: 0,
            quiet: usize::MAX,
            end: before + (1.5 * seconds * rate) as usize,
        }
    }

    /// Nimmt einen Zeitpunkt auf und gibt den Nachklang für links und rechts. Belegt keinen Speicher; ein verklungener Raum
    /// kostet nichts.
    pub fn frame(&mut self, input: f32) -> [f32; 2] {
        self.quiet = if input == 0.0 { self.quiet.saturating_add(1) } else { 0 };
        if self.quiet > self.end {
            return [0.0; 2];
        }
        let at = self.now % self.before.len();
        let dry = std::mem::replace(&mut self.before[at], input);
        self.low += (dry - self.low) * self.low_step;
        let fed = dry - self.low + DUST;
        let mask = self.rows.len() - 1;
        let mut lines = [0.0; LINES];
        for (i, v) in lines.iter_mut().enumerate() {
            let old = self.rows[self.now.wrapping_sub(self.reach[i]) & mask][i];
            self.soft[i] += (old - self.soft[i]) * self.open;
            *v = self.soft[i] * self.keep[i];
        }
        let mut out = [0.0; 2];
        for (i, v) in lines.iter().enumerate() {
            // Vorzeichen im Wechsel, damit sich beide Seiten unterscheiden
            out[i % 2] += if i % 4 < 2 { *v } else { -*v };
        }
        mingle(&mut lines);
        for v in &mut lines {
            *v += fed;
        }
        self.rows[self.now & mask] = lines;
        self.now = self.now.wrapping_add(1);
        out.map(|v| v * self.gain)
    }
}

#[cfg(test)]
#[path = "hall_tests.rs"]
mod hall_tests;
