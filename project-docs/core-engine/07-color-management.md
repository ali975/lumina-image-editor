---
status: completed
priority: P0
depends_on: [foundation/adr/ADR-002-color-pipeline.md]
last_updated: 2026-04-17
---

# Renk yonetimi

## Amac

ICC profilleri, proofing ve export'ta tutarli renk davranisini once durust runtime policy olarak sabitlemek, sonra gercek profil transformlarina genisletmek.

## Gorevler

- [x] Mevcut calisma renk uzayi varsayimini runtime policy olarak yayinla.
- [x] Ekran profili override shape'ini UI/store/runtime hattina bagla.
- [x] Soft-proof UI contract: target profile ve rendering intent gorunur, transform yoksa blocked.
- [x] Export'ta source ICC profilinin kopyalanmadigini guard et.
- [x] Import/export diagnostics tarafinda sRGB/browser-managed varsayimi tutarli.
- [x] Histogram/ornekleme icin mevcut sRGB composited RGBA varsayimini merkezi policy'ye bagla.
- [x] DeltaE/golden fixture tabanli sRGB-to-Lab dogrulamasini tekrar kosulabilir yap.

## Uygulama

- `src/core/colorManagement.ts` runtime capability matrix, display override state shape, soft-proof blocked contract, diagnostics ve DeltaE hesaplarini tutar.
- Store `colorManagement` state'i tasir; StatusBar display override'i `browser-managed -> srgb-reference -> display-p3-reference` olarak donguleyebilir.
- Soft proof request StatusBar uzerinden `generic-cmyk` target ve `relative-colorimetric` intent ile istenir; ICC transform olmadigi icin preview degismez ve durum `blocked` olarak gosterilir.
- Raster import `colorDiagnostics` uretir; raster export `assertExportProfilePolicySafe()` ve diagnostics guard ile source ICC kopyalamayi engeller.
- `tests/fixtures/color-management-fixtures.json` ve `npm run fixtures:color-management` sRGB-to-Lab DeltaE golden dogrulamasini tekrar kosulabilir yapar.

## Kabul kriterleri

- [x] Export'ta gomulu/source profil politikasinin yazili ve testlenebilir olmasi.
- [x] Runtime UI'da mevcut sRGB/browser-managed varsayiminin gorunmesi.
- [x] Display profile override shape'in store/UI/runtime tarafinda bulunmasi.
- [x] Soft-proof contract'in gorunur olmasi ve gercek transform yoksa sahte proof iddiasi yapmamasi.
- [x] Bilinen sRGB fixture'lari ile DeltaE/golden validation.

## Riskler

- Gercek ICC profil donusumu henuz yok; CMYK/high-bit-depth/soft-proof preview iddiasi yok.
- Browser canvas codec ve display color management davranisi platforma gore degisebilir.
- DeltaE fixture sistemi su an sRGB D65 Lab referansini korur; embedded ICC transform parity'si icin daha sonra gercek profil corpus'u gerekir.

## AI uygulama notlari

- Filtre yazarken calisma alani varsayimi acikca belirtilmeli.
- ICC transform eklenmeden source profile copy davranisi acilmamali.
- Soft proof request state'i preview transformu gibi gosterilmemeli; transform yoksa blocked kalmali.

<!-- stable-id: core-engine-07-color-management -->
