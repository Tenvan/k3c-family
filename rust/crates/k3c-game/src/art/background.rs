//! Arbeit in Hintergrundfäden: wenige Fäden nehmen sich Aufträge der Reihe nach, die Ergebnisse holt der Hauptfaden ab.
//! Der Kanal fasst nur wenige Ergebnisse ([`READY`]), damit entpackte Bilder nicht den Speicher füllen. Ist er voll, sehen die Fäden
//! selbst wieder nach: Müsste der Hauptfaden sie wecken, kostete ihn jedes Abholen 1 bis 6 ms (gemessen, B-1347).

use std::sync::mpsc::{Receiver, SyncSender, TryRecvError, TrySendError, sync_channel};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

/// So lange schläft ein Faden vor dem vollen Kanal.
const NAP: Duration = Duration::from_millis(2);

/// So viele Ergebnisse warten höchstens. Mit nur einem je Faden bekam das Hochladen je Bild oft zu wenig, und eine Ebene
/// brauchte bis zu 40 % länger (gemessen, NW8.7).
const READY: usize = 8;

/// Was [`Background::next`] bringt.
#[derive(Debug, PartialEq, Eq)]
pub enum Next<T> {
    /// Auftrag und Ergebnis
    Got(usize, T),
    /// noch nichts fertig
    Later,
    /// alles abgeholt
    End,
    /// ein Faden brach ab, der Rest kommt nicht mehr
    Lost,
}

/// Laufende Aufträge; Fallenlassen bricht sie nach dem gerade bearbeiteten ab.
#[derive(Debug)]
pub struct Background<T> {
    rx: Receiver<(usize, T)>,
    left: usize,
}

impl<T: Send + 'static> Background<T> {
    /// Rechnet `work(0)` bis `work(count - 1)` in höchstens `threads` Fäden.
    pub fn start(count: usize, threads: usize, work: impl Fn(usize) -> T + Send + Sync + 'static) -> Self {
        let threads = threads.min(count);
        let (tx, rx) = sync_channel(READY);
        let (queue, work) = (Arc::new(Mutex::new(0..count)), Arc::new(work));
        for _ in 0..threads {
            let (tx, queue, work) = (tx.clone(), Arc::clone(&queue), Arc::clone(&work));
            std::thread::spawn(move || {
                loop {
                    let next = queue.lock().unwrap_or_else(PoisonError::into_inner).next();
                    let Some(i) = next else { return };
                    if !put(&tx, (i, work(i))) {
                        return; // niemand wartet mehr
                    }
                }
            });
        }
        Self { rx, left: count }
    }

    /// Das nächste fertige Ergebnis; mit `wait` wartet der Aufruf darauf.
    pub fn next(&mut self, wait: bool) -> Next<T> {
        if self.left == 0 {
            return Next::End;
        }
        let got = if wait {
            self.rx.recv().map_err(|_| true)
        } else {
            self.rx.try_recv().map_err(|e| e == TryRecvError::Disconnected)
        };
        match got {
            Ok((i, t)) => {
                self.left -= 1;
                Next::Got(i, t)
            }
            Err(false) => Next::Later,
            Err(true) => {
                self.left = 0;
                Next::Lost
            }
        }
    }
}

/// Legt `item` in den Kanal, sobald Platz ist; `false`, wenn ihn niemand mehr liest.
fn put<T>(tx: &SyncSender<T>, mut item: T) -> bool {
    loop {
        match tx.try_send(item) {
            Ok(()) => return true,
            Err(TrySendError::Disconnected(_)) => return false,
            Err(TrySendError::Full(back)) => item = back,
        }
        std::thread::sleep(NAP);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn jeder_auftrag_kommt_genau_einmal() {
        let mut b = Background::start(40, 3, |i| i * 2);
        let mut got = Vec::new();
        while let Next::Got(i, v) = b.next(true) {
            assert_eq!(v, i * 2);
            got.push(i);
        }
        got.sort_unstable();
        assert_eq!(got, (0..40).collect::<Vec<_>>());
        assert_eq!(b.next(true), Next::End);
    }

    #[test]
    fn abbruch_eines_fadens_haelt_niemanden_auf() {
        let mut b = Background::start(3, 1, |i| assert!(i != 1, "gewollt"));
        assert_eq!(
            [b.next(true), b.next(true), b.next(true)],
            [Next::Got(0, ()), Next::Lost, Next::End]
        );
    }

    /// Volle Kanäle halten die Fäden nur auf: Wer spät und ohne Warten abholt, bekommt trotzdem alles, wer aufhört, hält keinen.
    #[test]
    fn voller_kanal_verliert_nichts() {
        let mut b = Background::start(12, 2, |i| i);
        let mut got = Vec::new();
        while got.len() < 12 {
            std::thread::sleep(Duration::from_millis(3));
            match b.next(false) {
                Next::Got(i, _) => got.push(i),
                other => assert_eq!(other, Next::Later),
            }
        }
        got.sort_unstable();
        assert_eq!((got, b.next(false)), ((0..12).collect(), Next::End));
        let (tx, rx) = sync_channel(1);
        assert!(put(&tx, 1));
        drop(rx);
        assert!(!put(&tx, 2));
    }

    /// Bis zu [`READY`] Ergebnisse liegen bereit, auch mit weniger Fäden: So füllt ein Bild seinen Anteil am Hochladen.
    #[test]
    fn mehr_ergebnisse_als_faeden_liegen_bereit() {
        let done = Arc::new(Mutex::new(0));
        let seen = Arc::clone(&done);
        let _b = Background::start(100, 2, move |_| *seen.lock().unwrap() += 1);
        let end = std::time::Instant::now() + Duration::from_secs(20);
        while *done.lock().unwrap() < READY && std::time::Instant::now() < end {
            std::thread::sleep(Duration::from_millis(1));
        }
        std::thread::sleep(Duration::from_millis(30));
        let n = *done.lock().unwrap();
        assert!((READY..=READY + 2).contains(&n), "{n}");
    }

    /// Wer den Leser fallen lässt, hält die Fäden an: Sie rechnen nicht alle Aufträge zu Ende.
    #[test]
    fn fallenlassen_bricht_ab() {
        let done = Arc::new(Mutex::new(0));
        let seen = Arc::clone(&done);
        drop(Background::start(1000, 2, move |_| {
            std::thread::sleep(Duration::from_millis(1));
            *seen.lock().unwrap() += 1;
        }));
        std::thread::sleep(Duration::from_millis(60));
        assert!(*done.lock().unwrap() < 20);
    }
}
