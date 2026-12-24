//! Die langen Stimmen des Geräts (Musikstücke, Schleifen der Umgebung): starten, nachführen, beenden (aus `output`
//! ausgelagert, B-1351).

use k3c_platform::{AudioOut, Echo, SoundId, VoiceId};

use super::output::f32v;
use super::store::Store;

/// Eine lange Stimme (Musikstück oder Schleife der Umgebung).
pub struct Track {
    /// Nummer des Musikeinsatzes bzw. Schlüssel der Schleife
    pub key: i64,
    /// `None`, solange der Klang noch lädt oder der Pegel 0 ist
    pub p: Option<VoiceId>,
    /// der Klang kam erst nach dem Einsatz: weich einblenden
    pub late: bool,
    /// Takte seit dem Start der Stimme
    age: u32,
}

/// Was eine lange Stimme gerade spielen soll.
pub struct Want<'a> {
    pub key: i64,
    pub file: &'a str,
    pub volume: f64,
    pub once: bool,
    pub echo: Option<Echo>,
}

/// Takte, über die ein verspätet geladener Klang einblendet (1 s).
const LATE_TICKS: u32 = 30;

/// Hält genau die verlangten Stimmen offen: neue starten, fehlende enden, laufende bekommen ihre Lautstärke. Eine Schleife,
/// die nicht mehr klingt, startet neu; ein einmaliges Stück bleibt nach seinem Ende still. Ein stummes Stück (Pause vor dem
/// Einsatz, Musik abgestellt) lädt schon, belegt aber keine Stimme.
pub fn follow<'a>(
    list: &mut Vec<Track>,
    wants: impl Iterator<Item = Want<'a>> + Clone,
    store: &mut Store,
    ctx: &mut dyn AudioOut,
) {
    list.retain(|t| {
        let keep = wants.clone().any(|w| w.key == t.key);
        if let (false, Some(p)) = (keep, t.p) {
            ctx.stop(p);
        }
        keep
    });
    for w in wants {
        let i = list.iter().position(|t| t.key == w.key).unwrap_or_else(|| {
            list.push(Track {
                key: w.key,
                p: None,
                late: false,
                age: 0,
            });
            list.len() - 1
        });
        let sound = store.get(w.file);
        serve(&mut list[i], &w, sound, ctx);
    }
}

/// Bringt eine Stimme auf Stand.
fn serve(t: &mut Track, w: &Want<'_>, sound: Option<SoundId>, ctx: &mut dyn AudioOut) {
    if let Some(p) = t.p {
        t.age = t.age.saturating_add(1);
        let volume = if t.late {
            w.volume * f64::from(t.age.min(LATE_TICKS)) / f64::from(LATE_TICKS)
        } else {
            w.volume
        };
        if ctx.playing(p) {
            ctx.set_volume(p, f32v(volume));
        } else if !w.once {
            ctx.stop(p);
            t.p = None;
        }
    }
    if t.p.is_some() || w.volume <= 0.0 {
        return;
    }
    let Some(sound) = sound else {
        t.late = true;
        return;
    };
    let volume = f32v(if t.late { 0.0 } else { w.volume });
    t.age = 0;
    t.p = ctx.play_in(sound, volume, !w.once, w.echo);
    // Abgewiesen: der nächste Takt versucht es wieder; eine Schleife blendet dann ein, ein einmaliges Stück setzt voll ein.
    t.late |= t.p.is_none() && !w.once;
}
