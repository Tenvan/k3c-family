//! Port von `tools_world_skins_test.go`. B-1266: `world_set` trägt `endBoss` und `skins` bis `world_get` durch.
//! B-1260: `world_override_set` schaltet ein Welt-Event über die Datei `welt-events` ein (B-1318: der Lader nimmt sie).

use serde_json::json;

use super::tests::World;

/// B-1260/AC-01: Der Wert lässt sich setzen, steht in der Welt-Datei und `world_check` bleibt ohne Fehler.
#[tokio::test(flavor = "multi_thread")]
async fn world_tools_welt_events_override() {
    let Some(mut w) = World::start().await else { return };
    let create = json!({"id": "hanse", "name": "Hanse", "extends": "standard"});
    w.ok("world_create", create, &[]).await;
    let set = json!({"id": "hanse", "file": "welt-events", "path": ["events", "raid", "everyNights"], "value": 4});
    let done = "Override welt-events › events.raid.everyNights der Welt hanse gesetzt";
    w.ok("world_override_set", set, &[done]).await;
    let wants = ["\"welt-events\"", "\"everyNights\": 4"];
    w.ok("world_get", json!({"id": "hanse"}), &wants).await;
    w.ok("world_check", json!({"id": "hanse"}), &["ist gültig"]).await;
    w.stop().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn world_tools_end_boss_skins_roundtrip() {
    let Some(mut w) = World::start().await else { return };
    let create = json!({"id": "hanse", "name": "Hanse", "extends": "standard"});
    w.ok("world_create", create, &[]).await;
    let patch = json!({"skins": {"gegner/wolf": "gegner/ninja"},
        "islands": [{"id": "island1", "endBoss": "forestChieftain"}]});
    w.ok("world_set", json!({"id": "hanse", "patch": patch}), &[]).await;
    let wants = ["\"endBoss\": \"forestChieftain\"", "\"gegner/ninja\""];
    w.ok("world_get", json!({"id": "hanse"}), &wants).await;
    w.stop().await;
}
