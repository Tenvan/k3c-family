//! Download eines lokalen Modells aus der geprüften Liste (B-1297) und der Laufzeit llama.cpp (B-1308): nur https, nur
//! Hugging Face und GitHub, jede Weiterleitung geprüft, erst `<ziel>.part`, nach geprüfter Größe und SHA-256
//! umbenennen. Ein angehaltener Download setzt dort wieder an.

use std::fs;
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};

use reqwest::{Method, StatusCode};
use sha2::{Digest, Sha256};
use url::Url;

use crate::error::{Error, Result};
use crate::net::{DownloadClient, bounded, is_test_origin, parse_with_host, send_following_from};

#[cfg(test)]
#[path = "model_download_tests.rs"]
mod tests;

/// Erlaubte Hosts samt Unterdomänen: Hugging Face und GitHub, je mit Auslieferungsnetz (Releases leiten nach
/// `*.githubusercontent.com` weiter).
const MODEL_HOSTS: &[&str] = &["huggingface.co", "hf.co", "github.com", "githubusercontent.com"];
const MAX_HOPS: usize = 5;

/// Was ein Download lädt.
pub struct ModelSource<'a> {
    pub url: &'a str,
    pub size: u64,
    pub sha256: &'a str,
}

/// Stand eines laufenden Downloads; `stop` hält ihn an (die Teildatei bleibt).
#[derive(Debug, Default)]
pub struct Progress {
    pub done: AtomicU64,
    pub stop: AtomicBool,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Outcome {
    Done,
    Stopped,
}

/// Die Teildatei zu `dest`.
pub fn part_path(dest: &Path) -> PathBuf {
    let mut name = dest.as_os_str().to_owned();
    name.push(".part");
    PathBuf::from(name)
}

fn msg(text: impl Into<String>) -> Error {
    Error::Msg(text.into())
}

fn io_msg(e: io::Error) -> Error {
    msg(format!("Datei: {e}"))
}

fn allowed(url: &Url) -> Result<()> {
    if is_test_origin(url) {
        return Ok(());
    }
    let host = url.host_str().unwrap_or_default();
    let known = MODEL_HOSTS
        .iter()
        .any(|h| host == *h || host.strip_suffix(h).is_some_and(|rest| rest.ends_with('.')));
    let plain = url.username().is_empty() && url.password().is_none() && url.port().is_none();
    if url.scheme() != "https" || !known || !plain {
        return Err(msg(format!(
            "Adresse abgelehnt: nur https von {}",
            MODEL_HOSTS.join(", ")
        )));
    }
    Ok(())
}

/// Lädt `source` nach `dest`. `free` ist der freie Platz in Bytes. `client` darf nicht selbst weiterleiten.
pub async fn download_model(
    client: &DownloadClient,
    source: &ModelSource<'_>,
    dest: &Path,
    free: u64,
    progress: &Progress,
) -> Result<Outcome> {
    let url = parse_with_host(source.url).ok_or_else(|| msg("Adresse ungültig"))?;
    allowed(&url)?;
    let part = part_path(dest);
    let mut have = fs::metadata(&part).map_or(0, |m| m.len());
    if have > source.size {
        fs::remove_file(&part).map_err(io_msg)?;
        have = 0;
    }
    if source.size - have > free {
        return Err(msg("zu wenig freier Platz"));
    }
    progress.done.store(have, Ordering::Relaxed);
    if have < source.size && fetch(client, &url, source.size, &part, have, progress).await? == Outcome::Stopped {
        return Ok(Outcome::Stopped);
    }
    if let Err(e) = verify(&part, source) {
        let _ = fs::remove_file(&part);
        return Err(e);
    }
    fs::rename(&part, dest).map_err(io_msg)?;
    Ok(Outcome::Done)
}

async fn fetch(
    client: &DownloadClient,
    url: &Url,
    size: u64,
    part: &Path,
    from: u64,
    progress: &Progress,
) -> Result<Outcome> {
    let check = |next: &Url, _| allowed(next);
    let mut response = send_following_from(client, Method::GET, url, MAX_HOPS, from, check).await?;
    // 206 setzt fort; ein Server ohne Range antwortet 200 und beginnt von vorn.
    let (append, mut have) = match response.status() {
        StatusCode::PARTIAL_CONTENT if from > 0 => (true, from),
        StatusCode::OK => (false, 0),
        status => return Err(msg(format!("Server antwortet {status}"))),
    };
    let mut file = fs::OpenOptions::new()
        .create(true)
        .write(true)
        .append(append)
        .truncate(!append)
        .open(part)
        .map_err(io_msg)?;
    progress.done.store(have, Ordering::Relaxed);
    loop {
        if progress.stop.load(Ordering::Relaxed) {
            return Ok(Outcome::Stopped);
        }
        let Some(chunk) = bounded(response.chunk()).await? else {
            return Ok(Outcome::Done);
        };
        have += chunk.len() as u64;
        if have > size {
            drop(file);
            let _ = fs::remove_file(part);
            return Err(msg("Datei größer als in der Liste"));
        }
        file.write_all(&chunk).map_err(io_msg)?;
        progress.done.store(have, Ordering::Relaxed);
    }
}

fn verify(part: &Path, source: &ModelSource<'_>) -> Result<()> {
    let mut file = fs::File::open(part).map_err(io_msg)?;
    let mut hash = Sha256::new();
    let mut buffer = vec![0_u8; 1 << 20];
    let mut size = 0_u64;
    loop {
        let n = file.read(&mut buffer).map_err(io_msg)?;
        if n == 0 {
            break;
        }
        hash.update(&buffer[..n]);
        size += n as u64;
    }
    if size != source.size {
        return Err(msg("Datei unvollständig"));
    }
    let hex: String = hash.finalize().iter().map(|b| format!("{b:02x}")).collect();
    if !hex.eq_ignore_ascii_case(source.sha256) {
        return Err(msg("Prüfsumme stimmt nicht, Datei verworfen"));
    }
    Ok(())
}
