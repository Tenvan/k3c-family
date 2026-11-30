// B-1297/AC-02: Download mit lokalem Testserver: fertig, angehalten und fortgesetzt, falsche Summe, fremder Host,
// zu wenig Platz.

use std::sync::atomic::Ordering;

use axum::Router;
use axum::http::{HeaderMap, StatusCode, header};
use axum::routing::get;

use super::{ModelSource, Outcome, Progress, download_model, part_path};
use crate::net::{test_download_client, testing};

const BODY: &[u8] = b"0123456789";
const SHA: &str = "84d89877f0d4041efb6bf91a16f0248f2fd573e6af05c19f96bedb9f882f7882";

async fn serve(headers: HeaderMap) -> (StatusCode, Vec<u8>) {
    let from = headers
        .get(header::RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("bytes=")?.strip_suffix('-')?.parse::<usize>().ok());
    match from {
        Some(from) => (StatusCode::PARTIAL_CONTENT, BODY[from..].to_vec()),
        None => (StatusCode::OK, BODY.to_vec()),
    }
}

async fn server() -> String {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let origin = format!("http://{}", listener.local_addr().unwrap());
    let app = Router::new().route("/m.gguf", get(serve)).route(
        "/weg",
        get(|| async { (StatusCode::FOUND, [(header::LOCATION, "http://example.invalid/m")]) }),
    );
    tokio::spawn(async move { axum::serve(listener, app).await });
    testing::allow(&origin);
    origin
}

async fn load(url: &str, sha: &str, free: u64, dest: &std::path::Path, progress: &Progress) -> Result<Outcome, String> {
    let source = ModelSource {
        url,
        size: BODY.len() as u64,
        sha256: sha,
    };
    download_model(&test_download_client(), &source, dest, free, progress)
        .await
        .map_err(|e| e.to_string())
}

#[tokio::test(flavor = "multi_thread")]
async fn laedt_prueft_und_benennt_um() {
    let url = format!("{}/m.gguf", server().await);
    let dir = tempfile::tempdir().unwrap();
    let dest = dir.path().join("m.gguf");
    let progress = Progress::default();
    assert_eq!(load(&url, SHA, 100, &dest, &progress).await, Ok(Outcome::Done));
    assert_eq!(std::fs::read(&dest).unwrap(), BODY);
    assert_eq!(progress.done.load(Ordering::Relaxed), 10);
    assert!(!part_path(&dest).exists());
}

#[tokio::test(flavor = "multi_thread")]
async fn haelt_an_und_setzt_fort() {
    let url = format!("{}/m.gguf", server().await);
    let dir = tempfile::tempdir().unwrap();
    let dest = dir.path().join("m.gguf");
    let progress = Progress::default();
    progress.stop.store(true, Ordering::Relaxed);
    assert_eq!(load(&url, SHA, 100, &dest, &progress).await, Ok(Outcome::Stopped));
    assert!(!dest.exists());
    std::fs::write(part_path(&dest), &BODY[..4]).unwrap();
    // Nur der Rest braucht Platz.
    assert_eq!(load(&url, SHA, 6, &dest, &Progress::default()).await, Ok(Outcome::Done));
    assert_eq!(std::fs::read(&dest).unwrap(), BODY);
}

// B-1308/AC-04: GitHub-Releases und ihre Auslieferung sind erlaubt, nur über https und ohne Port oder Nutzer.
#[test]
fn erlaubt_github_releases() {
    for (url, ok) in [
        ("https://github.com/ggml-org/llama.cpp/releases/download/b1/x.zip", true),
        ("https://release-assets.githubusercontent.com/x", true),
        ("https://huggingface.co/x", true),
        ("http://github.com/x", false),
        ("https://github.com:8443/x", false),
        ("https://user@github.com/x", false),
        ("https://github.com.evil.com/x", false),
    ] {
        let parsed = crate::net::parse_with_host(url).unwrap();
        assert_eq!(super::allowed(&parsed).is_ok(), ok, "{url}");
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn lehnt_ab_ohne_fertige_datei() {
    let origin = server().await;
    let url = format!("{origin}/m.gguf");
    let dir = tempfile::tempdir().unwrap();
    let dest = dir.path().join("m.gguf");
    let wrong = "0".repeat(64);
    for (url, sha, free, grund) in [
        (url.as_str(), wrong.as_str(), 100, "Prüfsumme"),
        (url.as_str(), SHA, 3, "Platz"),
        ("https://example.invalid/m", SHA, 100, "Adresse abgelehnt"),
        ("http://huggingface.co/m", SHA, 100, "Adresse abgelehnt"),
        ("https://evilhf.co/m", SHA, 100, "Adresse abgelehnt"),
        ("https://evilgithub.com/m", SHA, 100, "Adresse abgelehnt"),
        ("http://github.com/m", SHA, 100, "Adresse abgelehnt"),
        (&format!("{origin}/weg"), SHA, 100, "Adresse abgelehnt"),
    ] {
        let err = load(url, sha, free, &dest, &Progress::default()).await.unwrap_err();
        assert!(err.contains(grund), "{url}: {err}");
        assert!(!dest.exists() && !part_path(&dest).exists(), "{url}");
    }
}
