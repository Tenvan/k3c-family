//! Port des Rests von `native/k3c-game/local/saves.go` (`watchedStore` steht in `watched.rs`): Liste, Löschen, freier Name
//! und Welten. Spielstände liegen wie in Go als `<saves>/<name>.json` im Ordner der Session; Namen (`^[a-z0-9-]{1,32}$`)
//! prüft der Manager des Raums von Hand (`valid_save_name`), das Format bestimmt `k3c_room::store`.
//!
//! Abweichungen von Go: (1) `info` prüft einen Eintrag mit `parse_island_save` und denselben Tabellen wie `Manager::load_in`
//! (Spieldaten, Standardwerte, Standard-Welt), baut die Insel aber nicht auf; die Tabellen entstehen einmal je `list`.
//! (2) Gespeichert wird im Takt oder im Thread (`savethread.rs`); beide Stores melden ihre Ergebnisse über das geteilte
//! `SaveResults`. Liste, freier Name und Löschen warten erst auf das Schreiben (`settle`). (3) Der Ordner der weiteren Welten ist ein `Source`
//! (Datenordner mit `worlds/<id>.json`, `worlds_source`).

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, UNIX_EPOCH};

use k3c_room::room::Log as _;
use k3c_room::store::{SaveInfo as StoreInfo, Saves, Stamp};
use k3c_sim::island::save::SaveTables;
use k3c_sim::island::{STANDARD_WORLD_ID, WorldDef, check_native_version, parse_island_save, standard_world};
use k3c_sim::world::base::base;
use k3c_sim::world::values_room::default_values_from;

use super::error::{UserError, describe, user_err};
use super::route::{load_world_def, route_of_def};
use super::savethread::{JobTime, ThreadWriter};
use super::session::Session;
use super::watched::WatchedStore;
use super::worlds::game_data;
use crate::view::session::{SaveInfo, WorldInfo};

/// Liest `YYYY-MM-DDTHH:MM:SS` (RFC 3339, UTC) als Zeitpunkt; alles andere ist `None`.
fn parse_time(s: &str) -> Option<std::time::SystemTime> {
    let n = |r: std::ops::Range<usize>| s.get(r)?.parse::<i64>().ok();
    let st = Stamp::from_civil(n(0..4)?, n(5..7)?, n(8..10)?, n(11..13)?, n(14..16)?, n(17..19)?, 0);
    Some(UNIX_EPOCH + Duration::from_secs(u64::try_from(st.secs).ok()?))
}

impl Session {
    /// Lässt den Raum des laufenden Spiels seine Spielstände in einem eigenen Thread schreiben (`Config::background`).
    pub(super) fn start_save_thread(&mut self) {
        if !self.background {
            return;
        }
        let (dir, shared) = (self.dir.clone(), Arc::clone(&self.results));
        let writer = ThreadWriter::start(self.log.clone(), move |time| {
            WatchedStore::new(durable_saves(dir, time), shared)
        });
        self.with_room(|r, _| r.saves = Box::new(writer));
    }

    /// Speichert sofort, was nach einem Stufenwechsel noch auf seine Frist wartet (`Config::keep_pending`).
    pub(super) fn save_pending(&mut self) {
        if self.keep_pending {
            self.with_room(|r, env| r.save_pending(env));
        }
    }

    /// Wartet, bis kein Spielstand des laufenden Spiels mehr aussteht; danach stimmen die Dateien im Ordner.
    pub(super) fn settle(&mut self) {
        self.with_room(|r, env| r.flush(env));
    }

    /// Go: `List`: neueste zuerst (gleiche Zeit: nach Name); kaputte und unbekannte Versionen stehen mit `loadable` false
    /// und Grund in der Liste.
    pub(super) fn saves_list(&mut self) -> Result<Vec<SaveInfo>, UserError> {
        self.settle();
        let raw = self.saves.list();
        let checker = SaveChecker::new();
        let mut worlds = HashMap::new(); // Welt-ID → Welt, je Liste einmal gelesen (Vorschau, GS3.8)
        let mut out: Vec<SaveInfo> = raw.into_iter().map(|e| self.info(&checker, e, &mut worlds)).collect();
        out.sort_by_key(|a| std::cmp::Reverse(a.saved_at));
        Ok(out)
    }

    /// Go: `info`: prüft einen Eintrag wie beim Laden (`parse_island_save`), ohne die Insel aufzubauen.
    fn info(
        &self,
        checker: &Result<SaveChecker, String>,
        e: StoreInfo,
        worlds: &mut HashMap<String, Option<WorldDef>>,
    ) -> SaveInfo {
        let mut v = SaveInfo {
            saved_at: parse_time(&e.saved_at),
            day: e.day,
            depths: e.depths.clone(),
            world: e.world.clone(),
            grade: e.grade.clone(),
            name: e.name.clone(),
            ..SaveInfo::default()
        };
        if !e.error.is_empty() {
            v.problem = "Spielstand unlesbar".to_string();
            return v;
        }
        let res = self
            .saves
            .load(&e.name)
            .map_err(|err| err.to_string())
            .and_then(|data| checker.as_ref().map_err(Clone::clone).and_then(|c| c.check(&data)));
        match res {
            Ok(()) => {
                v.loadable = true;
                self.preview(&mut v, e, worlds);
            }
            Err(err) => v.problem = format!("Spielstand nicht ladbar: {err}"),
        }
        v
    }

    /// Füllt die Vorschau eines ladbaren Stands (GS3.8): Inseln der Welt, aktuelle und abgeschlossene Inseln, Chronik. Ist
    /// die Welt nicht lesbar, bleibt die Route leer (keine Vorschau).
    fn preview(&self, v: &mut SaveInfo, e: StoreInfo, worlds: &mut HashMap<String, Option<WorldDef>>) {
        let id = if e.world.is_empty() {
            STANDARD_WORLD_ID
        } else {
            e.world.as_str()
        };
        let def = worlds
            .entry(id.to_string())
            .or_insert_with(|| load_world_def(self.worlds_dir.as_deref(), id).ok());
        let Some(def) = def else { return };
        v.route = route_of_def(def, id);
        (v.island, v.completed, v.chronicle) = (e.island_id, e.completed, e.chronicle);
    }

    /// Go: `Delete`: nimmt den Spielstand in die Sicherungen (`Saves::discard`, B-506); nicht den des laufenden Spiels. Läuft
    /// ein Manager, prüft er Name und offene Räume (`Manager::delete_save`).
    pub(super) fn saves_delete(&mut self, name: &str) -> Result<(), UserError> {
        if self.m.is_some() && name == self.name {
            return Err(user_err(
                "Der Spielstand des laufenden Spiels lässt sich nicht löschen",
                None,
            ));
        }
        self.settle();
        let saves = &mut self.saves;
        let res = match self.m.as_mut() {
            Some(m) => m.delete_save(name, || saves.discard(name)),
            None => saves.discard(name),
        };
        res.map_err(|e| describe(&e, name))?;
        self.log.info("🧹 Spielstand gelöscht", &[("save", &name)]);
        Ok(())
    }

    /// Go: `freeName`: der erste freie Name spiel-1, spiel-2 … im Ordner (vorher `settle`).
    pub(super) fn free_name(&self) -> String {
        let used: Vec<String> = self.saves.list().into_iter().map(|e| e.name).collect();
        (1..)
            .map(|i| format!("spiel-{i}"))
            .find(|n| !used.contains(n))
            .unwrap_or_default()
    }

    /// Go: `WorldList`: Standard-Welt, weitere nur im Dev-Mode des Managers (`Manager::world_list`).
    pub(super) fn saves_world_list(&self) -> Vec<WorldInfo> {
        let list = match &self.m {
            Some(m) => m.world_list(),
            None => match self.manager() {
                Ok(m) => m.world_list(),
                Err(_) => Vec::new(),
            },
        };
        // B-1210: Nur die Welten aus dem Ordner kommen aus dem Repo; die Standard-Welt liefern die Spieldaten.
        list.into_iter()
            .map(|w| WorldInfo {
                repo: self.worlds_repo && w.id != k3c_sim::island::STANDARD_WORLD_ID,
                id: w.id,
                name: w.name,
                error: w.error,
            })
            .collect()
    }

    /// Go: `World`: die Welt-ID des laufenden Spiels (leer ohne Spiel).
    pub(super) fn saves_world(&self) -> String {
        if self.m.is_none() {
            return String::new();
        }
        self.world.clone()
    }
}

impl Session {
    /// Räumt beim Start des Spiels Spielstände weg, die nie mehr laden (B-1449), und nennt jeden im Log. Nur das Spiel im
    /// Fenster ruft das auf. Scheitert das Löschen, startet es trotzdem.
    pub fn remove_unloadable_saves(&mut self) {
        for r in self.saves.remove_unloadable() {
            let grund = if r.damaged {
                "beschädigt"
            } else {
                "aus einer älteren Spielversion"
            };
            let ordner = self.dir.display().to_string();
            let mut fields: Vec<(&str, &dyn std::fmt::Display)> =
                vec![("datei", &r.name), ("grund", &grund), ("ordner", &ordner)];
            if r.error.is_empty() {
                self.log.warn("🧹 Spielstand gelöscht, er lädt nicht mehr", &fields);
            } else {
                fields.push(("err", &r.error));
                self.log.warn("❌ Spielstand nicht gelöscht", &fields);
            }
        }
    }
}

/// Die Spielstände des Schreib-Threads: Er darf auf die Platte warten, jeder Stand übersteht darum einen Stromausfall.
pub(super) fn durable_saves(dir: PathBuf, time: JobTime) -> Saves {
    let mut saves = Saves::new(dir, move || time.get());
    saves.fs.durable();
    saves
}

/// Die Tabellen, mit denen `parse_island_save` einen Spielstand prüft (wie `Manager::load_in_from`).
struct SaveChecker {
    data: Arc<k3c_data::Data>,
    defaults: k3c_sim::state::WorldValues,
    std_world: k3c_sim::island::WorldDef,
}

impl SaveChecker {
    fn new() -> Result<SaveChecker, String> {
        let data = game_data().map_err(|e| e.to_string())?;
        let b = base()?;
        let std_world = standard_world(&data, &b.rules)?;
        let defaults = default_values_from(&data)?;
        Ok(SaveChecker {
            data,
            defaults,
            std_world,
        })
    }

    /// Liest `data` als Spielstand; der Fehler ist sein Text.
    fn check(&self, data: &[u8]) -> Result<(), String> {
        let raw = std::str::from_utf8(data).map_err(|e| format!("spielstand: {e}"))?;
        let tables = SaveTables {
            data: &self.data,
            defaults: &self.defaults,
            standard_world: &self.std_world,
        };
        let save = parse_island_save(raw, &tables).map_err(|e| e.to_string())?;
        check_native_version(&save).map_err(|e| e.to_string()) // B-1448: ältere Stände lädt das Spiel nicht mehr
    }
}
