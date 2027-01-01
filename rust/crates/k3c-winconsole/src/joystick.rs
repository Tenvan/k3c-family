//! Joystick-Schnittstelle von Windows (winmm) für Controller, die kein XInput sprechen (B-1575). Sie liefert auch ohne
//! Fensterfokus Werte (B-1458). Die erste Abfrage dauert rund 100 ms: nur aus einem eigenen Thread aufrufen.

use windows::Win32::Media::Multimedia::{
    JOY_RETURNBUTTONS, JOY_RETURNPOV, JOY_RETURNR, JOY_RETURNU, JOY_RETURNX, JOY_RETURNY, JOYCAPSW, JOYINFOEX,
    joyGetDevCapsW, joyGetPosEx,
};

// SAFETY: Signatur wie in `joystickapi.h`; die Funktion fehlt im Crate `windows`.
#[link(name = "winmm")]
unsafe extern "system" {
    #[link_name = "joyConfigChanged"]
    fn joy_config_changed(flags: u32) -> u32;
}

/// So viele Plätze kennt Windows.
pub const SLOTS: u32 = 16;
const FLAGS: i32 = JOY_RETURNX | JOY_RETURNY | JOY_RETURNR | JOY_RETURNU | JOY_RETURNPOV | JOY_RETURNBUTTONS;

/// Stand eines Controllers: Achsen in 0 … 65535 (links X, Y, rechts X, Y; bei winmm X, Y, U, R), Tasten als Bits, Steuerkreuz in Hundertstel Grad.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Joystick {
    pub axes: [u32; 4],
    pub buttons: u32,
    pub pov: u32,
}

/// Hersteller und Gerät (USB-Kennung) am Platz `slot`; `None`, wenn dort nichts angeschlossen ist.
pub fn device(slot: u32) -> Option<(u16, u16)> {
    let mut caps = JOYCAPSW::default();
    let size = u32::try_from(size_of::<JOYCAPSW>()).ok()?;
    // SAFETY: `caps` lebt über den Aufruf hinaus, und `size` ist genau seine Größe.
    let code = unsafe { joyGetDevCapsW(slot as usize, &raw mut caps, size) };
    let (mid, pid) = (caps.wMid, caps.wPid);
    (code == 0).then_some((mid, pid))
}

/// Aktueller Stand am Platz `slot`; `None`, wenn der Controller nicht antwortet.
pub fn read(slot: u32) -> Option<Joystick> {
    let mut info = JOYINFOEX {
        dwSize: u32::try_from(size_of::<JOYINFOEX>()).ok()?,
        dwFlags: FLAGS.cast_unsigned(),
        ..JOYINFOEX::default()
    };
    // SAFETY: `info` lebt über den Aufruf hinaus und nennt in `dwSize` seine Größe.
    let code = unsafe { joyGetPosEx(slot, &raw mut info) };
    (code == 0).then_some(Joystick {
        axes: [info.dwXpos, info.dwYpos, info.dwUpos, info.dwRpos],
        buttons: info.dwButtons,
        pov: info.dwPOV,
    })
}

/// Lässt Windows neu nachsehen; ohne das bleibt ein später eingeschalteter Controller unbekannt.
pub fn refresh() {
    // SAFETY: Aufruf ohne Zeiger; der einzige erlaubte Wert ist 0.
    unsafe { joy_config_changed(0) };
}
