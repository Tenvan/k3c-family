//! Tests des GPU-Backends ohne Adapter: Ausschnitt.

use super::*;

#[test]
fn ausschnitt_wird_auf_surface_gestreckt_und_begrenzt() {
    assert_eq!(scissor(None, 1280, 720), Some((0, 0, 1280, 720)));
    let right = Rect::new(960.0, 0.0, 960.0, 1080.0);
    assert_eq!(scissor(Some(right), 1280, 720), Some((640, 0, 640, 720)));
    assert_eq!(
        scissor(Some(Rect::new(-100.0, -5.0, 3000.0, 2000.0)), 640, 360),
        Some((0, 0, 640, 360))
    );
    assert_eq!(scissor(Some(Rect::new(2000.0, 0.0, 10.0, 10.0)), 640, 360), None);
}
