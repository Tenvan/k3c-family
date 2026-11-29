//! Aufrufe von „Neu zeichnen“ (B-1298); die Logik liegt in [`crate::revise`]. Sie blockieren nur kurz, der Modelllauf
//! läuft im Hintergrund.

use k3c_kit::uikit;
use serde_json::Value;

use super::App;
use super::rpc::encode;
use crate::revise::Anfrage;

pub(super) fn start(app: &App, args: &[Value]) -> Result<Value, String> {
    let (id, teil, text, vorbilder, hinweis): (String, String, String, Vec<String>, String) =
        uikit::args(args.to_vec())?;
    app.wait();
    let anfrage = Anfrage {
        id,
        teil,
        text,
        vorbilder,
        hinweis,
    };
    encode(app.revise.start(&app.models, anfrage)?)
}

pub(super) fn status(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    encode(app.revise.stand())
}

pub(super) fn cancel(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    app.revise.cancel();
    encode(())
}

pub(super) fn frame(app: &App, args: &[Value]) -> Result<Value, String> {
    let (lauf, animation, frame): (u64, String, i64) = uikit::args(args.to_vec())?;
    encode(app.revise.frame(lauf, &animation, frame)?)
}

pub(super) fn apply(app: &App, args: &[Value]) -> Result<Value, String> {
    let (lauf,): (u64,) = uikit::args(args.to_vec())?;
    encode(app.revise.apply(lauf)?)
}

pub(super) fn discard(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    encode(app.revise.discard()?)
}
