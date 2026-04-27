---
status: completed
priority: P2
depends_on: [formats/01-format-support-policy.md]
last_updated: 2026-04-17
---

# XCF (GIMP) destegi

## Amac

XCF destegini mevcut urun gercegine uygun bicimde sinirlamak: bu alpha surumde GIMP XCF import/export yoktur ve UI/runtime bunu acikca soyler.

## Gorevler

- [x] Oncelik seviyesi urun karari
- [x] Ozellik alt kumesi listesi
- [x] Test dosyalari kaynagi (acik lisansli ornekler)
- [x] Unsupported import davranisi runtime guard ve fixture ile dogrulandi

## Runtime sozlesmesi

- `FORMAT_SUPPORT_MATRIX` icinde XCF `unsupported` / `unsupported workflow` olarak kalir.
- `src/core/xcfSupportPolicy.ts` XCF icin P2 optional urun kararini, gelecek minimum alt kumeyi, acik lisans corpus beklentisini ve desteklenmeyen ozellikleri tek kaynaktan raporlar.
- XCF dosyalari editable layer, pixel decode, metadata shell veya export olarak sessizce kabul edilmez.
- `rejectXcfImport(...)` unsupported import guard'ini dosya boyutu siniriyle birlikte calistirir; fuzz harness XCF hedefini de tekrar kosar.
- MenuBar Help diagnostics, StatusBar ve StartScreen format ozeti XCF'nin desteklenmedigini gorunur tutar.

## Kabul kriterleri

- [x] Desteklenmiyorsa kullaniciya net mesaj: GIMP'te kaynak `.xcf` korunmali, Lumina icin flattened PNG/WebP export edilmeli.
- [x] XCF parser/demosaic/layer import claim'i yok.
- [x] Fixture ve fuzz kapsami unsupported kararinin guvenli ve deterministik kaldigini dogrular.

## Riskler

- Gercek XCF import icin henuz parser, referans corpus ve security review yok.
- Gelecekteki support kapsaminda layer tree, masks/channels/parasites ve GIMP effect semantics ayrica ele alinmali.

## AI uygulama notlari

- Native XCF support baslamadan once acik lisansli fixture kaynagi, parser hardening ve format support matrix birlikte guncellenmeli.
- Bilinmeyen XCF bloklarini editable layer'a sessizce cevirmek yasak.

<!-- stable-id: formats-03-xcf -->
