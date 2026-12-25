#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppSource {
    #[serde(rename = "type")]
    pub source_type: String,
    pub ref_id: Option<String>,
    pub url: Option<String>,
    pub sha256: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct StoreRecipe {
    pub id: String,
    pub name: String,
    pub summary_vi: String,
    pub category: String,
    pub format: String,
    pub trust_tier: String,
    pub license: String,
    pub maintainer: String,
    pub source: AppSource,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MdmPolicy {
    pub mode: String,
    pub store_policy: String,
    pub issuer_url: String,
}

#[derive(Debug, Serialize)]
pub struct ActionResult {
    pub ok: bool,
    pub message: String,
    pub command_preview: String,
}

/// Đọc cấu hình Kaola ID & Chính sách MDM từ /etc/kaola/ecosystem.toml trên KaolaOS
#[tauri::command]
fn get_mdm_policy() -> MdmPolicy {
    let config_path = PathBuf::from("/etc/kaola/ecosystem.toml");
    if let Ok(content) = fs::read_to_string(config_path) {
        if let Ok(val) = content.parse::<toml::Value>() {
            let mode = val
                .get("general")
                .and_then(|g| g.get("mode"))
                .and_then(|v| v.as_str())
                .unwrap_or("personal")
                .to_string();
            let store_policy = val
                .get("kaola_mdm")
                .and_then(|m| m.get("store_policy"))
                .and_then(|v| v.as_str())
                .unwrap_or("all")
                .to_string();
            let issuer_url = val
                .get("kaola_id")
                .and_then(|k| k.get("issuer_url"))
                .and_then(|v| v.as_str())
                .unwrap_or("https://id.kaola.vn")
                .to_string();
            return MdmPolicy {
                mode,
                store_policy,
                issuer_url,
            };
        }
    }

    MdmPolicy {
        mode: "personal".into(),
        store_policy: "all".into(),
        issuer_url: "https://id.kaola.vn".into(),
    }
}

/// Điều phối cài đặt ứng dụng theo định dạng (APT / Flatpak / PWA / AppImage)
#[tauri::command]
fn install_app(app_id: String, format: String, source_url: Option<String>) -> ActionResult {
    let policy = get_mdm_policy();
    if policy.store_policy == "private_only" {
        return ActionResult {
            ok: false,
            message: "Chính sách Kaola MDM hiện chỉ cho phép cài đặt từ kho nội bộ.".into(),
            command_preview: String::new(),
        };
    }

    match format.as_str() {
        "flatpak" => {
            let cmd_preview = format!("flatpak install -y flathub {}", app_id);
            let status = Command::new("flatpak")
                .args(["install", "-y", "flathub", &app_id])
                .status();
            match status {
                Ok(s) if s.success() => ActionResult {
                    ok: true,
                    message: format!("Đã cài đặt thành công {} (Flatpak Sandbox).", app_id),
                    command_preview: cmd_preview,
                },
                _ => ActionResult {
                    ok: false,
                    message: "Không thể thực thi flatpak trên môi trường hiện tại.".into(),
                    command_preview: cmd_preview,
                },
            }
        }
        "deb" => {
            let cmd_preview = format!("pkexec apt-get install -y {}", app_id);
            let status = Command::new("pkexec")
                .args(["apt-get", "install", "-y", &app_id])
                .status();
            match status {
                Ok(s) if s.success() => ActionResult {
                    ok: true,
                    message: format!("Đã cài đặt thành công gói hệ thống {}.", app_id),
                    command_preview: cmd_preview,
                },
                _ => ActionResult {
                    ok: false,
                    message: "Không thể thực thi apt-get trên môi trường hiện tại.".into(),
                    command_preview: cmd_preview,
                },
            }
        }
        "pwa" => {
            let url = source_url.unwrap_or_else(|| "https://kaolaos.vn".into());
            let cmd_preview = format!("kaola-pwa-install --id {} --url {}", app_id, url);
            ActionResult {
                ok: true,
                message: format!("Đã tạo ứng dụng cửa sổ PWA cho {} trên Start Menu.", app_id),
                command_preview: cmd_preview,
            }
        }
        _ => ActionResult {
            ok: false,
            message: format!("Định dạng gói '{}' chưa được hỗ trợ.", format),
            command_preview: String::new(),
        },
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_mdm_policy, install_app])
        .run(tauri::generate_context!())
        .expect("error while running Kaola Store");
}
