---
status: done
priority: P1
depends_on: [reliability/04-testing-strategy.md, security/01-parser-and-file-handling-hardening.md]
last_updated: 2026-04-16
---

# Fuzz ve ozellik tabanli test

## Amac

Parser ve goruntu isleme sinirlarinda rastgele ve ozellik tabanli kesif.

## Gorevler

- [x] Dosya formati fuzz hedefleri (libFuzzer / benzeri)
- [x] QuickCheck tarzi goruntu ozellikleri (roundtrip)
- [x] Zaman asimi ve bellek sinirlari

## Kabul kriterleri

- [x] Haftalik veya CI gecesi fuzz job icin tekrar kosulabilir `npm run test:fuzz` hedefi
- [x] Bulunan crash'lar executable harness tarafindan fail olarak yuzeye cikiyor

## Uygulama notu

- 2026-04-16: `src/core/propertyRegression.ts` ve `npm run test:property`
  eklendi; deterministic property suite secim coverage ve compositing opacity
  invariants'larini tekrar kosulabilir hale getirdi.
- 2026-04-16: `src/core/parserFuzz.ts` ve `npm run test:fuzz` eklendi;
  PSD, TIFF, project ve psdlite parse girisleri deterministic fuzz corpus ile
  calistirilabilir hale geldi.
- 2026-04-16: `runFormatRoundtripPropertySuite(...)` project, psdlite, PSD
  metadata ve TIFF metadata roundtrip/property kontrollerini mevcut property
  harness'ine bagladi.
- 2026-04-16: `src/core/runtimeGuards.ts` ile parse/import/export yollarinda
  bounded timeout ve memory checkpoint guard'lari runtime seviyesine indi.

## Riskler

- Fuzz corpus deterministic ve kucuk; native libFuzzer/AFL tarama katmani henuz
  yok.
- Raster browser decode fuzz'u runtime API gerektirdigi icin ana deterministic
  `test:fuzz` hedefinde metadata/project girisleri onceliklendirildi.

## AI uygulama notlari

- Her yeni binary parse giris noktasi icin fuzz harness ekle

<!-- stable-id: reliability-05-fuzz-property -->
