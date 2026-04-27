---
status: done
priority: P0
depends_on: [core-engine/01-doc-model-and-properties.md]
last_updated: 2026-04-16
---

# Veri butunlugu ve dogrulama

## Amac

Yuklenen ve uretilen dosyalarin sema dogrulamasi; bozuk veride guvenli davranis.

## Gorevler

- [x] Proje dosyasi sema surumu + migrasyon guard'i
- [x] Import sonrasi tutarlilik kontrolleri
- [x] Checksum veya imza (istege bagli)

## Kabul kriterleri

- [x] Fuzz/regression girdilerinde cokme yok temel kapsami
- [x] Validation hatalari kullaniciya eyleme donuk

## Uygulama notu

- 2026-04-16: `.lumina` ve `.psdlite` okumalari JSON envelope, schema version ve document index validation'dan geciyor.
- 2026-04-16: Active document/layer, selected layer, revision index, saved revision ve layer graph referanslari acilista dogrulaniyor.
- 2026-04-16: Yeni belge, raster import, PSD shell ve TIFF shell olusturma yollari ortak boyut/pixel guard'ina baglandi.
- 2026-04-16: Project ve psdlite snapshotlari `fnv1a-32` integrity checksum ile kaydediliyor; okuma sirasinda checksum mismatch dosyayi reddediyor. Eski checksum'siz dosyalar legacy uyumluluk icin kabul edilir.

## Riskler

- Asiri kati dogrulama eski dosyalari reddeder

## AI uygulama notlari

- Parse ederken `assert` yerine hata akisi

<!-- stable-id: reliability-03-data-integrity -->
