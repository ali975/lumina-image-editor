# Windows Packaging Setup

Bu proje Windows icin Tauri 2 packaging yoluna hazirlandi. Repo icindeki kontrol akisi:

1. `npm install`
2. `npm run tauri:check`
3. `npm run tauri:build`

## Gerekli araclar

- Node.js ve npm
- Rust stable MSVC toolchain
- `cargo`
- `rustc`
- WebView2 Runtime

## Windows local setup

PowerShell:

```powershell
winget install -e --id Rustlang.Rustup
rustup default stable-x86_64-pc-windows-msvc
rustup target add x86_64-pc-windows-msvc
```

Ardindan proje kokunde:

```powershell
npm install
npm run tauri:check
npm run tauri:build
```

## Repo icinde hazirlanan noktalar

- `src-tauri/build.rs` ile Tauri build pipeline baglandi
- `src-tauri/Cargo.toml` icinde dialog ve fs pluginleri tanimli
- `src-tauri/src/main.rs` native plugin init yapiyor
- `src-tauri/capabilities/default.json` dialog ve fs izinlerini iceriyor
- `src-tauri/tauri.conf.json` Windows bundle icon ve ana pencere etiketi ile guncellendi
- `rust-toolchain.toml` stable MSVC hedefini pinliyor
- `scripts/check-tauri-env.mjs` eksik gereksinimleri acik raporluyor
- `scripts/run-tauri-build.mjs` build oncesi yerel check calistiriyor

## Bilinen dis bagimliliklar

- `cargo` ve `rustc` yoksa `tauri build` baslamaz
- Gercek `.exe` / NSIS uretimi Rust toolchain kurulmadan tamamlanmaz
