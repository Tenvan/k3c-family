//! Aufrufe der Einstellungsseite „Lokale Modelle“ (B-1297); die Logik liegt in [`crate::localmodels`].

use k3c_kit::uikit;
use serde_json::Value;

use super::App;
use super::rpc::encode;

pub(super) fn status(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    encode(app.models.status())
}

pub(super) fn standard(app: &App, args: &[Value]) -> Result<Value, String> {
    let (path,): (String,) = uikit::args(args.to_vec())?;
    encode(app.models.set_standard(&path)?)
}

pub(super) fn delete(app: &App, args: &[Value]) -> Result<Value, String> {
    let (path, confirm): (String, bool) = uikit::args(args.to_vec())?;
    encode(app.models.delete(&path, confirm)?)
}

pub(super) fn add(app: &App, args: &[Value]) -> Result<Value, String> {
    let (source,): (String,) = uikit::args(args.to_vec())?;
    encode(app.models.add(&source)?)
}

pub(super) fn open_folder(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    encode(app.models.open_folder()?)
}

pub(super) fn test(app: &App, args: &[Value]) -> Result<Value, String> {
    uikit::args::<()>(args.to_vec())?;
    encode(app.models.test()?)
}

pub(super) fn download(app: &App, args: &[Value]) -> Result<Value, String> {
    let (id,): (String,) = uikit::args(args.to_vec())?;
    encode(app.models.download(&id)?)
}

/// Anderer Modell-Ordner, alles zieht mit um (B-1309); leer heißt zurück nach `models/`.
pub(super) fn folder(app: &App, args: &[Value]) -> Result<Value, String> {
    let (dir,): (String,) = uikit::args(args.to_vec())?;
    encode(app.models.set_folder(&dir)?)
}

pub(super) fn pause(app: &App, args: &[Value]) -> Result<Value, String> {
    let (id,): (String,) = uikit::args(args.to_vec())?;
    app.models.pause(&id);
    encode(())
}

pub(super) fn cancel(app: &App, args: &[Value]) -> Result<Value, String> {
    let (id,): (String,) = uikit::args(args.to_vec())?;
    encode(app.models.cancel(&id)?)
}
