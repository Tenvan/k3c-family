//! Konsole des Aufrufers und Meldungsfenster für die Release-EXE des Spiels (NW5.7, B-1141, B-1445): Sie ist ohne Konsolenfenster gebaut, Meldungen
//! erscheinen beim Start aus einer Konsole trotzdem dort. Eigenes Crate, weil die Aufrufe `unsafe` brauchen.
#![cfg(windows)]
#![allow(unsafe_code)]

pub mod joystick;

use windows::Win32::Foundation::HANDLE;
use windows::Win32::System::Console::{
    ATTACH_PARENT_PROCESS, AttachConsole, GetStdHandle, STD_ERROR_HANDLE, STD_HANDLE, STD_OUTPUT_HANDLE, SetStdHandle,
};
use windows::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MB_OK, MB_SETFOREGROUND, MessageBoxW};
use windows::core::HSTRING;

/// Das Ziel einer Standard-Ausgabe; `None`, wenn es keins gibt.
fn target(which: STD_HANDLE) -> Option<HANDLE> {
    // SAFETY: Aufruf ohne Zeiger; ein fehlendes Ziel meldet der Rückgabewert.
    unsafe { GetStdHandle(which) }.ok()
}

/// Hängt den Prozess an die Konsole des Aufrufers, wenn stdout oder stderr kein Ziel hat. Umgeleitete Ausgaben (Datei,
/// Pipe) bleiben, wie sie sind: `k3c-game licenses > datei` füllt die Datei, Fehler stehen in der Konsole. Beim
/// Doppelklick gibt es keine Konsole, dann ändert sich nichts. Meldet, ob danach eine der beiden Ausgaben ein Ziel hat.
pub fn attach_parent() -> bool {
    let kept = [STD_OUTPUT_HANDLE, STD_ERROR_HANDLE].map(|which| (which, target(which)));
    if kept.iter().all(|(_, handle)| handle.is_some()) {
        return true;
    }
    // SAFETY: Aufruf ohne Zeiger; scheitert er (keine Konsole beim Aufrufer), ändert sich nichts.
    if unsafe { AttachConsole(ATTACH_PARENT_PROCESS) }.is_err() {
        return kept.iter().any(|(_, handle)| handle.is_some());
    }
    for (which, handle) in kept {
        if let Some(handle) = handle {
            // SAFETY: Das Handle gehört dem Prozess seit dem Start und ist offen; AttachConsole kann es ersetzt haben.
            let _ = unsafe { SetStdHandle(which, handle) };
        }
    }
    true
}

/// Zeigt `text` als Fehler in einem Meldungsfenster und wartet, bis es geschlossen ist.
pub fn show_error(title: &str, text: &str) {
    let (title, text) = (HSTRING::from(title), HSTRING::from(text));
    // SAFETY: Beide Zeichenketten sind nullterminiert und überleben den Aufruf; ein Elternfenster gibt es nicht.
    unsafe { MessageBoxW(None, &text, &title, MB_OK | MB_ICONERROR | MB_SETFOREGROUND) };
}
