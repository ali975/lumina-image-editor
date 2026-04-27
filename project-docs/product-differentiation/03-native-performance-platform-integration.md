---
status: completed
priority: P1
depends_on: [performance/02-cpu-gpu-hybrid-strategy.md]
last_updated: 2026-04-17
---

# Yerel performans ve platform entegrasyonu

## Amac

Native shell entegrasyonunu gercek runtime davranisina baglamak: file dialog/save/open-external/close interception mevcut bridge tarafindan desteklenir; file association, open-with, native menu ve multi-window henuz claim edilmez.

## Gorevler

- [x] Platform UX yonergeleri (Windows / macOS / Linux)
- [x] Dosya iliskilendirme ve Open with kapsam karari
- [x] Enerji modu (laptop) icin GPU dusurme policy baslangici
- [x] Smoke checklist ve fixture kapsami

## Runtime sozlesmesi

- `src/core/nativePlatformPolicy.ts` Windows/macOS/Linux hedeflerini, shell capability matrix'ini, platform guideline'larini, smoke checklist'i ve energy-mode kararini merkezilestirir.
- `src/native/desktopBridge.ts` native bridge'in gercek kapsam notunu tutar: file pick/save, HTTPS external open ve close interception var; file associations/open-with/native menu/multi-window yok.
- Energy downgrade henuz OS battery API okumaz; `resolveNativePerformanceMode(...)` kullanici battery preference veya gelecekteki native sinyal icin CPU-preview tercihini deterministik cozer.
- MenuBar Help diagnostics ve StatusBar native platform durumunu ayni copy/policy kaynagindan gosterir.

## Kabul kriterleri

- [x] Her hedef platform icin smoke checklist policy icinde tekrar calistirilabilir fixture'a baglandi.
- [x] Yerel menu ve shortcut claim'i durust: native menu yok; mevcut shortcut resolver uygulama icinde gecerlidir.
- [x] File association/open-with desteklenmiyor; runtime diagnostics bunu acik tutar.

## Riskler

- Gercek installer/file association ve native menu entegrasyonu henuz yok.
- OS battery saver algilama henuz bridge'e bagli degil; policy manual/future-signal seviyesinde.
- Coklu pencere native modeli henuz yok.

## AI uygulama notlari

- Platforma ozel kod izole modulde kalmali.
- Yeni native capability eklendiginde once `nativePlatformPolicy`, sonra desktop bridge ve fixtures birlikte guncellenmeli.

<!-- stable-id: product-03-native-integration -->
