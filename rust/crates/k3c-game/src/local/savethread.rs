//! Der Schreiber der Spielstände mit eigenem Thread (B-1369): Der Raum baut und kodiert den Stand im Takt, das Schreiben
//! samt Sicherungskopie (gemessen 4 bis 18 ms) läuft hier daneben. Das echte Spiel wählt ihn über `Config::background`;
//! Tests und Aufnahme behalten den `InlineWriter` des Raums.
//!
//! Es wartet höchstens ein Stand, ein neuerer ersetzt ihn; geschrieben wird immer in der Reihenfolge der Takte. Der Thread
//! öffnet seinen `Store` selbst (`Saves` ist nicht `Send`) und meldet ins selbe Log. Der Store des Managers und der des
//! Threads schreiben nie zugleich: Der Raum ruft vor jedem eigenen Schreiben `flush`. Endet der Thread unerwartet, geht
//! kein Stand verloren: Er wandert zurück in die Warteschlange, und ab dann wird wieder im Takt geschrieben.
//!
//! Der Thread sieht selbst nach ([`NAP`]): Weckte ihn der Takt, kostete das dort bis zu 6 ms (gemessen).

use std::cell::Cell;
use std::rc::Rc;
use std::sync::{Arc, Condvar, Mutex, MutexGuard, PoisonError};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

use k3c_room::room::{Env, SaveWriter, Store, write_save, write_to};
use k3c_room::store::Stamp;

use super::config::LogHandle;
use super::watched::lock;

/// Die Zeit des Stands, der gerade geschrieben wird: die Uhr des Stores im Thread (Namen der Sicherungen).
pub type JobTime = Rc<Cell<Stamp>>;

/// So oft sieht der Thread nach einem neuen Stand; so lange liegt dieser höchstens, bevor er geschrieben wird.
const NAP: Duration = Duration::from_millis(50);

/// Ein kodierter Stand mit allem, was `write_to` braucht.
struct Job {
    code: String,
    name: String,
    data: Vec<u8>,
    tick: i64,
    /// Uhr des Managers bei der Übergabe
    at: Stamp,
}

#[derive(Default)]
struct Slot {
    /// der neueste Stand, der noch nicht geschrieben wird
    waiting: Option<Arc<Job>>,
    /// der Stand, den der Thread gerade schreibt
    writing: Option<Arc<Job>>,
    /// seit dem letzten `take_written` gelungen geschrieben
    written: bool,
    /// der Schreiber geht: noch den wartenden Stand schreiben, dann enden
    stop: bool,
    /// der Thread läuft nicht (mehr)
    dead: bool,
}

#[derive(Default)]
struct Shared {
    slot: Mutex<Slot>,
    changed: Condvar,
}

impl Shared {
    fn wait<'a>(&self, slot: MutexGuard<'a, Slot>) -> MutexGuard<'a, Slot> {
        self.changed.wait(slot).unwrap_or_else(PoisonError::into_inner)
    }

    fn nap<'a>(&self, slot: MutexGuard<'a, Slot>) -> MutexGuard<'a, Slot> {
        let woken = self.changed.wait_timeout(slot, NAP);
        woken.unwrap_or_else(PoisonError::into_inner).0
    }
}

/// Merkt das Ende des Threads, auch nach einem Panic: Ein angefangener Stand wartet dann wieder.
struct EndGuard(Arc<Shared>);

impl Drop for EndGuard {
    fn drop(&mut self) {
        let mut slot = lock(&self.0.slot);
        let begun = slot.writing.take();
        slot.waiting = slot.waiting.take().or(begun);
        slot.dead = true;
        self.0.changed.notify_all();
    }
}

/// Schreibt die Stände eines Raums in einem eigenen Thread; beim Fallenlassen schreibt er den wartenden zu Ende.
pub struct ThreadWriter {
    shared: Arc<Shared>,
    thread: Option<JoinHandle<()>>,
    /// Der Ausfall des Threads steht im Log.
    reported: bool,
}

impl ThreadWriter {
    /// Startet den Thread. `open` läuft in ihm und öffnet seinen `Store`; dessen Uhr ist die `JobTime`. Lässt sich kein
    /// Thread starten, schreibt der Schreiber im Takt.
    pub fn start<S: Store>(log: LogHandle, open: impl FnOnce(JobTime) -> S + Send + 'static) -> ThreadWriter {
        let shared = Arc::new(Shared::default());
        let theirs = Arc::clone(&shared);
        let thread = std::thread::Builder::new()
            .name("k3c-save".to_string())
            .spawn(move || {
                let _end = EndGuard(Arc::clone(&theirs));
                let time = JobTime::default();
                let mut store = open(Rc::clone(&time));
                run(&theirs, &mut store, log, &time);
            })
            .ok();
        lock(&shared.slot).dead |= thread.is_none();
        ThreadWriter {
            shared,
            thread,
            reported: false,
        }
    }

    /// Der Thread läuft nicht mehr: den wartenden Stand hier im Takt schreiben.
    fn write_here(&mut self, env: &mut Env) {
        let job = lock(&self.shared.slot).waiting.take();
        if !self.reported {
            self.reported = true;
            env.log.error(
                "💥 Speicher-Thread beendet, gespeichert wird wieder im Takt",
                &[("ns", &"room")],
            );
        }
        if let Some(j) = job
            && write_save(env, &j.code, &j.name, &j.data, j.tick) == Some(true)
        {
            lock(&self.shared.slot).written = true;
        }
    }
}

/// Der Thread: schreibt den jeweils wartenden Stand, bis der Schreiber geht und keiner mehr wartet.
fn run(shared: &Shared, store: &mut dyn Store, mut log: LogHandle, time: &JobTime) {
    loop {
        let job = {
            let mut slot = lock(&shared.slot);
            while slot.waiting.is_none() && !slot.stop {
                slot = shared.nap(slot);
            }
            let Some(job) = slot.waiting.take() else { return };
            slot.writing = Some(Arc::clone(&job));
            job
        };
        time.set(job.at);
        let start = Instant::now();
        let mut clock = || after(job.at, start);
        let res = write_to(store, &mut log, &mut clock, &job.code, &job.name, &job.data, job.tick);
        {
            let mut slot = lock(&shared.slot);
            slot.writing = None;
            slot.written |= res == Some(true);
        }
        shared.changed.notify_all();
    }
}

/// Der Zeitpunkt `at`, weitergelaufen um die Zeit seit `start` (die Uhr des Managers gehört dem Haupt-Thread).
fn after(at: Stamp, start: Instant) -> Stamp {
    let d = start.elapsed();
    let nanos = at.nanos + d.subsec_nanos();
    let secs = at.secs + i64::try_from(d.as_secs()).unwrap_or(0) + i64::from(nanos / 1_000_000_000);
    Stamp::new(secs, nanos % 1_000_000_000)
}

impl SaveWriter for ThreadWriter {
    fn submit(&mut self, env: &mut Env, code: &str, name: &str, data: Vec<u8>, tick: i64) {
        let job = Job {
            code: code.to_string(),
            name: name.to_string(),
            data,
            tick,
            at: env.now,
        };
        let dead = {
            let mut slot = lock(&self.shared.slot);
            slot.waiting = Some(Arc::new(job));
            slot.dead
        };
        if dead {
            self.write_here(env);
        }
    }

    fn flush(&mut self, env: &mut Env) {
        self.shared.changed.notify_all(); // hier wartet der Aufrufer ohnehin
        let left = {
            let mut slot = lock(&self.shared.slot);
            while !slot.dead && (slot.waiting.is_some() || slot.writing.is_some()) {
                slot = self.shared.wait(slot);
            }
            slot.waiting.is_some()
        };
        if left {
            self.write_here(env);
        }
    }

    fn take_written(&mut self) -> bool {
        std::mem::take(&mut lock(&self.shared.slot).written)
    }
}

impl Drop for ThreadWriter {
    fn drop(&mut self) {
        lock(&self.shared.slot).stop = true;
        self.shared.changed.notify_all();
        if let Some(t) = self.thread.take() {
            let _ = t.join(); // ein Panic des Threads steht schon in `Slot::dead`
        }
    }
}
