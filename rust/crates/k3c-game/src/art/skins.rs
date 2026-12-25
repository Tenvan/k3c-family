//! Welt-Skins im Spiel (B-994, WN2.5): Die Welt nennt in `WorldValues::skins` je Basis-Asset ein Ersatz-Asset
//! (`gruppe/id`, docs/rules/welten.md § 2.3). Die Fachmodule (`actors`, `props`) lösen die Tabelle einmal je Welt auf
//! (`follow` aus `AssetSource::assets` und im Takt), nie beim Zeichnen: Ein Ersatz gilt nur, wenn er gemalt vorliegt (B-1383)
//! und jede Animation des Basis-Assets und die geforderten (`Rules::need`) hat; sonst bleibt das Basis-Asset, ein Log je
//! Paar. Varianten einer Art (`Rules::variants`, z. B. Baum-Höhen) erben den Skin der Art, solange die Welt keinen eigenen
//! nennt.
//!
//! Zeichnen fragt nur `active` (gehört die Auflösung zur Tabelle der Welt?) und `get` (ohne Allokation).

use std::cell::RefCell;
use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::sync::Mutex;

use k3c_sim::state::World;
use serde::Deserialize;

use super::painted_files::DIR;
use super::{Config, Library, Painted};

/// `Probe` sagt, was an Grafik da ist (Datei-Zugriff nur beim Auflösen).
pub trait Probe {
    /// Animationen des Sheets `gruppe/id`; `None`: nicht vollständig ladbar (Manifest, PNG).
    fn anims(&self, asset: &str) -> Option<BTreeSet<String>>;
    /// Ob es zum Asset `gruppe/id` ein Rig gibt.
    fn rig(&self, _asset: &str) -> bool {
        false
    }
}

/// `FileProbe` prüft die gemalten Blätter der Bibliothek (`public/grafik/gemalt`); Papierblätter und Rigs zählen nicht.
pub struct FileProbe {
    pub painted: PathBuf,
}

impl FileProbe {
    pub fn of(cfg: &Config) -> FileProbe {
        FileProbe {
            painted: cfg.grafik_dir.join(DIR),
        }
    }
}

/// Was die Prüfung aus dem Manifest eines gemalten Blatts braucht.
#[derive(Deserialize)]
struct SheetRow {
    animationen: BTreeMap<String, ImageRow>,
}

#[derive(Deserialize)]
struct ImageRow {
    datei: String,
}

impl Probe for FileProbe {
    fn anims(&self, asset: &str) -> Option<BTreeSet<String>> {
        let dir = self.painted.join(asset);
        let raw = std::fs::read_to_string(dir.join("manifest.json")).ok()?;
        let rows = serde_json::from_str::<SheetRow>(&raw).ok()?.animationen;
        let whole = !rows.is_empty() && rows.values().all(|r| dir.join(&r.datei).is_file());
        whole.then(|| rows.into_keys().collect())
    }
}

/// `Rules` sind die Regeln eines Fachmoduls für seine Ersatz-Assets.
pub struct Rules<'a> {
    pub probe: &'a dyn Probe,
    /// Basis-Assets, die das Fachmodul zeichnet; die anderen Paare gehören einem anderen
    pub takes: fn(&str) -> bool,
    /// Varianten eines Basis-Assets, die seinen Skin erben (ohne das Asset selbst)
    pub variants: fn(&str) -> Vec<String>,
    /// Animationen, die jedes Ersatz-Sheet zusätzlich zu denen der Basis braucht
    pub need: &'a [&'a str],
    /// Ein Ersatz mit Rig gilt auch ohne Sheet (Figuren)
    pub rigs: bool,
}

/// Jedes Basis-Asset.
pub fn takes_all(_base: &str) -> bool {
    true
}

/// Ob `base` eine Figur ist (Gruppen `gegner`, `bosse`).
pub fn is_figure(base: &str) -> bool {
    base.starts_with("gegner/") || base.starts_with("bosse/")
}

/// Ohne Varianten.
pub fn no_variants(_base: &str) -> Vec<String> {
    Vec::new()
}

/// `Target` ist ein angenommenes Ersatz-Asset: Name (einmal angelegt, `'static` für die Looks der Bauten) und ob es als
/// Sheet gezeichnet wird (kein Rig).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Target {
    pub asset: &'static str,
    pub sheet: bool,
}

/// `Skins` ist die aufgelöste Tabelle der aktiven Welt samt der Tabelle, aus der sie stammt.
#[derive(Debug, Default)]
pub struct Skins {
    raw: BTreeMap<String, String>,
    map: BTreeMap<String, Target>,
}

impl Skins {
    /// Löst `raw` auf, wenn es nicht schon die aufgelöste Tabelle ist (Weltwechsel tauscht alles, nichts bleibt hängen).
    pub fn prepare(&mut self, raw: &BTreeMap<String, String>, rules: &Rules) {
        if self.raw == *raw {
            return;
        }
        self.raw = raw.clone();
        self.map = resolve(raw, rules);
    }

    /// Löst die Tabelle der laufenden Welt gegen die gemalten Blätter von `lib` auf; alle Stufen teilen eine Tabelle, darum
    /// zählt die erste Welt mit Wertesatz. Ohne eine solche Welt oder bei gleicher Tabelle bleibt alles stehen, ohne
    /// Allokation.
    pub fn follow<'w>(
        &mut self,
        worlds: impl IntoIterator<Item = &'w World>,
        lib: &RefCell<Library>,
        rules: fn(&dyn Probe) -> Rules<'_>,
    ) {
        let Some(w) = worlds.into_iter().find(|w| w.vals.is_some()) else {
            return;
        };
        if self.raw != *world_skins(w) {
            let probe = FileProbe::of(lib.borrow().config());
            self.prepare(world_skins(w), &rules(&probe));
        }
    }

    /// Ob die Auflösung zur Tabelle `raw` der Welt gehört; sonst zeichnet das Spiel die Basis-Assets.
    pub fn active(&self, raw: &BTreeMap<String, String>) -> bool {
        !self.map.is_empty() && self.raw == *raw
    }

    /// Ersatz für das Basis-Asset `base` (`None`: Basis bleibt).
    pub fn get(&self, base: &str) -> Option<Target> {
        self.map.get(base).copied()
    }

    /// Alle angenommenen Paare Basis → Ersatz (sortiert).
    pub fn pairs(&self) -> impl Iterator<Item = (&str, Target)> {
        self.map.iter().map(|(k, v)| (k.as_str(), *v))
    }
}

/// Die Skin-Tabelle einer Welt (`WorldValues::skins`); ohne Werte eine leere Tabelle.
pub fn world_skins(w: &World) -> &BTreeMap<String, String> {
    static EMPTY: BTreeMap<String, String> = BTreeMap::new();
    w.vals.as_ref().map_or(&EMPTY, |v| &v.skins)
}

/// Der gemalte Turm; eine Welt kann ihn durch ihren Bau ersetzen (Pagode in Sengoku).
pub const TOWER: &str = "gebaeude-paper/turm";

/// Das Turmblatt der Welt `w`: ihr Ersatz, wenn er gemalt und geladen ist, sonst der Steinturm.
pub fn tower_sheet<'a>(w: &'a World, art: &Painted) -> &'a str {
    let own = world_skins(w).get(TOWER).map(String::as_str);
    own.filter(|id| art.clip(id, "stand").is_some()).unwrap_or(TOWER)
}

/// `resolve` prüft jedes Paar und nimmt nur passende Ersatz-Assets an; Varianten erben den Skin ihrer Art.
pub fn resolve(raw: &BTreeMap<String, String>, rules: &Rules) -> BTreeMap<String, Target> {
    let mut out = BTreeMap::new();
    for (base, to) in raw.iter().filter(|(base, _)| (rules.takes)(base)) {
        let Some(t) = check(base, to, rules) else {
            continue;
        };
        out.insert(base.clone(), t);
        for v in (rules.variants)(base) {
            if !raw.contains_key(&v) && check(&v, to, rules).is_some() {
                out.insert(v, t);
            }
        }
    }
    out
}

/// `check`: das Ersatz-Asset `to` für `base`, wenn es passt; sonst `None` und ein Log.
fn check(base: &str, to: &str, rules: &Rules) -> Option<Target> {
    if rules.rigs && rules.probe.rig(to) {
        return Some(Target {
            asset: intern(to),
            sheet: false,
        });
    }
    let Some(have) = rules.probe.anims(to) else {
        report(base, to, "Ersatz-Asset fehlt oder ist nicht ladbar");
        return None;
    };
    let mut need = rules.probe.anims(base).unwrap_or_default();
    need.extend(rules.need.iter().map(|a| (*a).to_string()));
    if let Some(miss) = need.iter().find(|a| !have.contains(*a)) {
        report(base, to, &format!("Ersatz-Asset ohne Animation „{miss}“"));
        return None;
    }
    Some(Target {
        asset: intern(to),
        sheet: true,
    })
}

/// Meldet einen Rückfall einmal je Paar (mehrere Fachmodule lösen dieselbe Tabelle auf).
fn report(base: &str, to: &str, why: &str) {
    static SEEN: Mutex<BTreeSet<(String, String)>> = Mutex::new(BTreeSet::new());
    let mut seen = SEEN.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    if seen.insert((base.to_string(), to.to_string())) {
        k3c_platform::log::error(
            "❌ Welt-Skin nicht nutzbar, Basis-Asset bleibt",
            &[("basis", &base), ("ersatz", &to), ("grund", &why)],
        );
    }
}

/// Ein Asset-Name als `'static`: jeder Name wird einmal angelegt (höchstens so viele wie Assets), danach nachgeschlagen.
pub fn intern(s: &str) -> &'static str {
    static POOL: Mutex<BTreeMap<String, &'static str>> = Mutex::new(BTreeMap::new());
    let mut pool = POOL.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    if let Some(v) = pool.get(s) {
        return v;
    }
    let leaked: &'static str = Box::leak(s.to_string().into_boxed_str());
    pool.insert(s.to_string(), leaked);
    leaked
}

#[cfg(test)]
#[path = "skins_tests.rs"]
pub mod skins_tests;
