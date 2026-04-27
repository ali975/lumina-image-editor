---
status: done
priority: P0
depends_on: [reliability/02-autosave-projects-backups.md]
last_updated: 2026-04-17
---

# Cokme ve kurtarma

## Amac

Beklenmeyen sonlanmada veri kaybini en aza indirmek; kullaniciya net geri yukleme yolu.

## Gorevler

- [x] Crash handler ve runtime log (webview)
- [x] Native platform panic log
- [x] Son otomatik kayittan kurtarma sihirbazi
- [x] Bozuk proje dosyasi icin tanilama mesaji

## Kabul kriterleri

- [x] Simule cokmede autosave recovery snapshot kullanilabilir
- [x] Kurtarma akisi test senaryolari kaynak kontrolunde
- [x] Webview crash/error diagnostic log sensitive mode redaction uygular

## Uygulama notu

- 2026-04-16: AppShell acilista IndexedDB recovery kayitlarini tarar ve gorunur restore/discard UI gosterir.
- 2026-04-16: Restore akisi checksum dogrulamali `.lumina` payload'ini state replacement'a baglar ve kullanici onayi olmadan mevcut oturumu degistirmez.
- 2026-04-16: Recovery dismiss kaydi siler; restore basarili olursa kullanilan recovery snapshot temizlenir.
- 2026-04-17: `src/core/crashRecovery.ts` eklendi; webview `error` ve
  `unhandledrejection` olaylari memory-only crash diagnostic log'una baglandi.
- 2026-04-17: Crash diagnostics sensitive mode ile document/layer adlarini ve
  stack bilgisini redakte eder; native olmayan loglar disk'e yazilmaz.
- 2026-04-17: `src-tauri/src/main.rs` native panic hook kurar ve panic
  kayitlarini OS temp altindaki `lumina-shell/lumina-native-crash.log`
  dosyasina append eder.

## Riskler

- Native minidump yok; mevcut platform kapsami dependency eklemeden native panic
  log + webview diagnostic log + kullaniciya gorunur autosave restore yoludur.

## AI uygulama notlari

- Kurtarma UI'sinde kullanici onayi olmadan uzerine yazma yok

<!-- stable-id: reliability-01-crashes-recovery -->
