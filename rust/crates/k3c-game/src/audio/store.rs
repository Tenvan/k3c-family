//! Vorrat der langen Klänge (Musik, Umgebung; B-1338): lädt und dekodiert in einem eigenen Faden, der Takt übernimmt nur
//! Fertiges. Was eine Weile niemand spielt, gibt der Vorrat wieder frei. Ein Fehler trifft nur seine Datei, auch ein Absturz des
//! Dekodierers; fällt der Ladefaden selbst aus, meldet der Vorrat das einmal und alles Fehlende bleibt stumm.

use std::collections::BTreeMap;
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::mpsc::{Receiver, Sender, TryRecvError, channel};

use k3c_platform::{AudioOut, Pcm, SoundId, decode_audio};

use super::bank::warn;

/// Dekodiert den Inhalt einer Ton-Datei (Tests setzen einen eigenen ein).
pub type Decode = Arc<dyn Fn(&[u8]) -> Result<Pcm, String> + Send + Sync>;

/// Nach so vielen Takten ohne Nutzung gibt der Vorrat einen Klang frei (1 min bei 30 Hz).
pub const IDLE_TICKS: u64 = 1800;

enum State {
    Loading,
    Ready(SoundId),
    /// nicht ladbar: bleibt stumm, einmal gemeldet
    Broken,
}

struct Entry {
    state: State,
    /// Takt der letzten Nutzung
    used: u64,
    /// bleibt immer geladen (muss ohne Verzug einsetzen)
    keep: bool,
}

type Done = (String, Result<Pcm, String>);

/// Der Ladefaden aus Sicht des Takts.
enum Worker {
    /// noch nichts bestellt
    Idle,
    Running {
        jobs: Sender<String>,
        done: Receiver<Done>,
    },
    /// ausgefallen; `Some` = Grund, noch nicht gemeldet
    Lost(Option<String>),
}

/// Klänge je Datei unter `dir`; dieselbe Datei lädt für mehrere Slots nur einmal.
pub struct Store {
    dir: PathBuf,
    decode: Decode,
    entries: BTreeMap<String, Entry>,
    worker: Worker,
    tick: u64,
}

/// Der Ladefaden: endet, sobald der Vorrat verschwindet.
fn work(dir: &std::path::Path, decode: &Decode, jobs: &Receiver<String>, done: &Sender<Done>) {
    for file in jobs {
        let path = dir.join(&file);
        let pcm = std::fs::read(&path)
            .map_err(|e| e.to_string())
            .and_then(|raw| safely(decode, &raw))
            .map_err(|e| format!("{}: {e}", path.display()));
        if done.send((file, pcm)).is_err() {
            return;
        }
    }
}

/// Dekodiert; ein Absturz des Dekodierers wird zum Fehler der Datei und reißt den Ladefaden nicht mit.
fn safely(decode: &Decode, raw: &[u8]) -> Result<Pcm, String> {
    catch_unwind(AssertUnwindSafe(|| decode(raw))).unwrap_or_else(|_| Err("Dekodierer abgestürzt".to_string()))
}

impl Store {
    pub fn new(dir: PathBuf) -> Store {
        Store {
            dir,
            decode: Arc::new(decode_audio),
            entries: BTreeMap::new(),
            worker: Worker::Idle,
            tick: 0,
        }
    }

    /// Setzt den Dekodierer (Tests).
    pub fn set_decode(&mut self, decode: Decode) {
        self.decode = decode;
    }

    /// Lädt die Datei vor und hält sie dauerhaft.
    pub fn keep(&mut self, file: &str) {
        self.get(file);
        if let Some(e) = self.entries.get_mut(file) {
            e.keep = true;
        }
    }

    /// Der Klang der Datei, sobald er geladen ist; der erste Aufruf gibt ihn in Auftrag. Wartet nie.
    pub fn get(&mut self, file: &str) -> Option<SoundId> {
        if let Some(e) = self.entries.get_mut(file) {
            e.used = self.tick;
            return match e.state {
                State::Ready(id) => Some(id),
                State::Loading | State::Broken => None,
            };
        }
        let state = if self.order(file) {
            State::Loading
        } else {
            State::Broken
        };
        self.entries.insert(
            file.to_string(),
            Entry {
                state,
                used: self.tick,
                keep: false,
            },
        );
        None
    }

    /// Gibt die Datei in Auftrag; der erste Auftrag startet den Ladefaden. Falsch, wenn er ausgefallen ist.
    fn order(&mut self, file: &str) -> bool {
        if matches!(self.worker, Worker::Idle) {
            self.worker = self.hire();
        }
        let sent = match &self.worker {
            Worker::Running { jobs, .. } => jobs.send(file.to_string()).is_ok(),
            Worker::Idle | Worker::Lost(_) => return false,
        };
        if !sent {
            self.worker = Worker::Lost(Some("nimmt keine Aufträge mehr an".to_string()));
        }
        sent
    }

    fn hire(&self) -> Worker {
        let (jobs, orders) = channel::<String>();
        let (results, done) = channel::<Done>();
        let (dir, decode) = (self.dir.clone(), Arc::clone(&self.decode));
        let run = move || work(&dir, &decode, &orders, &results);
        match std::thread::Builder::new().name("ton-laden".into()).spawn(run) {
            Ok(_) => Worker::Running { jobs, done },
            Err(e) => Worker::Lost(Some(e.to_string())),
        }
    }

    /// Einmal je Takt: übernimmt fertig dekodierte Klänge, meldet Fehler und gibt Ungenutztes frei.
    pub fn collect(&mut self, ctx: &mut dyn AudioOut, notes: &mut Vec<String>) {
        self.tick += 1;
        if let Worker::Running { done, .. } = &self.worker {
            let end = loop {
                match done.try_recv() {
                    Ok((file, pcm)) => accept(&mut self.entries, file, pcm, ctx, notes),
                    Err(end) => break end,
                }
            };
            if end == TryRecvError::Disconnected {
                self.worker = Worker::Lost(Some("hat sich beendet".to_string()));
            }
        }
        self.mourn(notes);
        let tick = self.tick;
        self.entries.retain(|_, e| match e.state {
            State::Ready(id) if !e.keep && e.used + IDLE_TICKS < tick => {
                ctx.free(id);
                false
            }
            _ => true,
        });
    }

    /// Nach einem Ausfall des Ladefadens: einmal melden, offene Aufträge gelten als fehlgeschlagen. Geladenes klingt weiter.
    fn mourn(&mut self, notes: &mut Vec<String>) {
        let Worker::Lost(reason) = &mut self.worker else { return };
        let Some(why) = reason.take() else { return };
        let mut open = 0;
        for e in self.entries.values_mut().filter(|e| matches!(e.state, State::Loading)) {
            e.state = State::Broken;
            open += 1;
        }
        warn(
            notes,
            "💥 Ladefaden für Ton ausgefallen, nicht Geladenes bleibt stumm",
            &[("grund", &why), ("offen", &open)],
        );
    }

    /// Nimmt alle offenen Aufträge ab (Tests); nach fünf Sekunden ohne Ergebnis schlägt der Test fehl, statt zu hängen.
    #[cfg(test)]
    pub fn finish(&mut self, ctx: &mut dyn AudioOut, notes: &mut Vec<String>) {
        while self.entries.values().any(|e| matches!(e.state, State::Loading)) {
            let Worker::Running { done, .. } = &self.worker else {
                return;
            };
            match done.recv_timeout(std::time::Duration::from_secs(5)) {
                Ok((file, pcm)) => accept(&mut self.entries, file, pcm, ctx, notes),
                Err(e) => panic!("Ladefaden liefert nichts: {e}"),
            }
        }
    }
}

fn accept(
    entries: &mut BTreeMap<String, Entry>,
    file: String,
    pcm: Result<Pcm, String>,
    ctx: &mut dyn AudioOut,
    notes: &mut Vec<String>,
) {
    let Some(e) = entries.get_mut(&file) else { return };
    e.state = match pcm {
        Ok(p) => State::Ready(ctx.add(p)),
        Err(err) => {
            warn(
                notes,
                "❌ Ton nicht abspielbar, Datei bleibt stumm",
                &[("datei", &file), ("err", &err)],
            );
            State::Broken
        }
    };
}

#[cfg(test)]
#[path = "store_tests.rs"]
mod store_tests;
