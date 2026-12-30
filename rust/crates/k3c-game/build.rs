//! B-1118: bettet unter Windows Symbol (`icon/icon.ico`) und Manifest (`K3C.Game`, DPI je Monitor v2, lange Pfade) in
//! die EXE ein. Auf anderen Zielen tut das Skript nichts.

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed=icon/icon.ico");
    #[cfg(windows)]
    windows::embed();
}

#[cfg(windows)]
mod windows {
    const ICON: &str = "icon/icon.ico";

    /// Das Manifest; `tools/rustpaket/pruefen.ts` verlangt Name, DPI-Bewusstsein und lange Pfade in der EXE.
    const MANIFEST: &str = r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity type="win32" name="K3C.Game" version="1.0.0.0" processorArchitecture="*"/>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">permonitorv2,permonitor</dpiAwareness>
      <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
    </windowsSettings>
  </application>
</assembly>
"#;

    pub fn embed() {
        if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
            return;
        }
        assert!(
            std::path::Path::new(ICON).is_file(),
            "Spiel-Symbol fehlt: rust/crates/k3c-game/{ICON} (erzeugt von icon/make_icon.py)"
        );
        let mut res = winresource::WindowsResource::new();
        res.set_icon(ICON).set_manifest(MANIFEST);
        let compiled = res.compile().map_err(|e| e.to_string());
        assert_eq!(compiled, Ok(()), "Symbol und Manifest nicht eingebettet");
    }
}
