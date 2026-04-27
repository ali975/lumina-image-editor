---
status: completed
priority: P0
depends_on: [formats/01-format-support-policy.md, parity/01-parity-matrix-methodology.md]
last_updated: 2026-04-17
---

# PSD / PSB destegi

## Amac

PSD/PSB dosyalarini mevcut urun kapsaminda durustce acmak: native layer/pixel decode iddiasi yok, guvenli metadata shell var.

## Gorevler

- [x] Katman turleri ayrimi: native layer records metadata-only olarak raporlanir; editable Lumina layer'a sessiz cevrim yapilmaz.
- [x] Buyuk PSB ve bellek stratejisi: PSB version 2, 64-bit offset okumasi, metadata file cap, runtime timeout/memory guard.
- [x] Uyari diyalogu metinleri: PSD/PSB import metadata-only oldugunu ve pixel/layer/effect decode olmadigini kullaniciya bildirir.
- [x] PSD/PSB importer yanlis TIFF/project/raster dosyasini kabul etmez.

## Uygulama

- `readPsdFile` PSD ve PSB dosyalarini `FORMAT_SUPPORT_MATRIX` uzerinden metadata-shell olarak enforce eder.
- Parser header, color mode data, image resources, layer/mask section byte uzunluklarini ve tahmini layer count bilgisini bounded byte-range guard'lariyla cikarir.
- PSB 64-bit length alanlari `readUint64AsSafeNumber` ile safe-integer sinirina baglanir.
- Metadata shell dokumani artik format label'i, layer count estimate, merged alpha flag ve unsupported-feature summary satirlarini gosterir.
- Regression testleri PSD layer-count fixture, PSB header fixture ve yanlis importer guard'ini calistirir.

## Kabul kriterleri

- [x] Referans parser fixture'lari otomatik dogrulamada.
- [x] Parite/coverage su anki scope'u "metadata shell only" olarak acik tutuyor.
- [x] Sessiz kayipli editable PSD import yok; kayipli davranis UI ve shell metadata satirlarinda acik.

## Riskler

- Native PSD pixel/layer/effect decode henuz yok.
- Kapali format nedeniyle ileri layer semantics icin daha genis referans corpus gerekli.

## AI uygulama notlari

- Bilinmeyen bloklari sessizce editable layer'a cevirmek yasak; once raporla, sonra scope genislet.
- Native decode baslamadan once fuzz/property corpus'a gercek PSD/PSB fixture aileleri eklenmeli.

<!-- stable-id: formats-02-psd-psb -->
