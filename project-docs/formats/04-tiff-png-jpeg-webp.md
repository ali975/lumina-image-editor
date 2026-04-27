---
status: completed
priority: P0
depends_on: [formats/01-format-support-policy.md, core-engine/07-color-management.md]
last_updated: 2026-04-17
---

# TIFF, PNG, JPEG, WebP

## Amac

Yaygin raster formatlarda kullaniciya dogru destek seviyesini gostermek ve import/export davranisini merkezi policy ile sinirlamak.

## Gorevler

- [x] ICC gomme / koruma politikasi: mevcut runtime source ICC'yi document model'e tasimaz ve export'ta kaynak metadata kopyalamaz.
- [x] TIFF cok sayfali / buyuk dosya: TIFF metadata importer bounded IFD traversal ile page summary uretir.
- [x] WebP animasyon kapsam karari: browser raster path flatten eder; animasyon korunmaz ve animated export yoktur.
- [x] EXIF/XMP/location metadata strip davranisi runtime policy ve export guard ile acik.

## Uygulama

- `RASTER_METADATA_POLICY` raster import/export icin kaynak EXIF/XMP/ICC kopyalamama ve animasyon flatten kararlarini merkezi hale getirir.
- `exportDocumentAsPng` raster export oncesi metadata policy'nin kaynak metadata kopyalamadigini guard eder.
- Start screen metadata policy ozetini gosterir.
- `readTiffFile` ilk IFD disinda bounded multipage traversal yapar, page count ve ilk sayfa ozetlerini shell dokumanina tasir.
- Regression testleri multipage TIFF fixture, raster metadata policy, WebP/GIF animation scope ve export policy wiring'ini dogrular.

## Kabul kriterleri

- [x] Roundtrip/property altyapisi PSD/TIFF metadata ve project/psdlite yollarini kapsiyor.
- [x] Export kalite/hiz ornekleri `EXPORT_ENCODING_POLICY` ve file-I/O benchmark guard'lariyla calisiyor.
- [x] Raster metadata davranisi UI ve runtime policy tarafinda gorunur.

## Riskler

- Tam ICC transform, soft proof ve ekran profili algilama `core-engine/07-color-management.md` icinde hala ayri P0 calisma olarak duruyor.
- Browser image codec davranisi platforma gore degisebilir; AVIF/WebP bu yuzden policy'de browser-codec path olarak etiketlenir.

## AI uygulama notlari

- Export'ta kaynak metadata kopyalama varsayilan olarak kapali kalacak.
- Gercek ICC pipeline eklendiginde bu dosyadaki "ICC korunmaz" karari runtime policy ile birlikte revize edilmeli.

<!-- stable-id: formats-04-raster-common -->
