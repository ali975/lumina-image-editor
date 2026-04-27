---
status: completed
priority: P0
depends_on: [foundation/adr/ADR-004-file-format-strategy.md]
last_updated: 2026-04-17
---

# Format destek politikasi

## Amac

Hangi formatlarin tam destekli, sinirli destekli, metadata-only veya unsupported oldugunu runtime davranisina baglamak.

## Gorevler

- [x] Destek matrisi (import / export / ozellikler)
- [x] Kullaniciya gorunur sinirli/metadata-only/unsupported etiketleri
- [x] Hata mesaji standardi (desteklenmeyen format veya yanlis importer)
- [x] Import/export yollarinda merkezi capability enforcement
- [x] UI ve diagnostics tarafinda ayni policy kaynagindan uretilen gorunur ozet

## Uygulama

- `src/core/formatSupportPolicy.ts` runtime capability matrix olarak yasiyor.
- `.lumina`, `.psdlite`, PNG/JPEG/WebP/AVIF/GIF/BMP/SVG, PSD/PSB, TIFF, XCF ve RAW kararlarini tek kaynaktan cozuyor.
- Menu picker accept listeleri artik workflow seviyesinde degil format kimligi seviyesinde ayriliyor: `.lumina`, `.psdlite`, PSD/PSB ve TIFF yanlis importer'a dusmuyor.
- Raster export `RASTER_METADATA_POLICY` ile kaynak EXIF/XMP/location metadata kopyalamama politikasini guard ediyor.
- Start screen format support ve metadata policy ozetini ayni runtime kaynagindan gosteriyor.

## Kabul kriterleri

- [x] Politika uygulama icinde gorunur ve testlenebilir.
- [x] Import/export runtime guard'lari desteklenmeyen veya yanlis workflow formatlarini durduruyor.
- [x] Regression testleri UI copy, import policy, export policy ve diagnostics baglantilarini dogruluyor.

## Riskler

- ICC transform ve tam renk yonetimi henuz `core-engine/07-color-management.md` kapsamina bagli.
- Browser codec davranisi AVIF/WebP gibi formatlarda platforma gore degisebilir; policy bunu sinirli/browser-codec path olarak acik etiketliyor.

## AI uygulama notlari

- Yeni codec eklemeden once lisans ve patent notu korunacak.
- Yeni import/export yolu once `FORMAT_SUPPORT_MATRIX` uzerinden capability ve mesaj semantigine baglanacak.

<!-- stable-id: formats-01-support-policy -->
