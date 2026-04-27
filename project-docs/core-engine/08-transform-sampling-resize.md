---
status: completed
priority: P0
depends_on: [core-engine/07-color-management.md]
last_updated: 2026-04-17
---

# Donusum, ornekleme ve yeniden boyutlandirma

## Amac

Olcekleme, dondurme, perspektif (kapsam dahilinde) icin kaliteli ve acik interpolasyon davranisi.

## Gorevler

- [x] Interpolasyon modlari icin runtime policy: canvas draw path'leri nearest/bilinear; deterministic CPU RGBA path nearest/bilinear/bicubic/Lanczos3 destekli.
- [x] Composite/downscale canvas draw paths merkezi sampling policy kullanir.
- [x] Smart object benzeri non-destructive olcekleme kapsami: mevcut layer transform modeli pikselleri resize aninda bake etmez.
- [x] Deterministic nearest/bilinear/bicubic/Lanczos3 fixture validation ve tekrar kosulabilir fixture generation.
- [x] Large-image transform resize memory/performance guard ve tekrar kosulabilir benchmark.
- [x] Bicubic/Lanczos veya daha iyi resampling implementasyonu: deterministic CPU RGBA bicubic ve Lanczos3 resampler.
- [x] Icerik duyarli olcekleme kapsam karari: runtime policy'de not-supported-yet olarak kalir; sahte destek yoktur.

## Uygulama

- `src/core/transformSampling.ts` sampling capability policy ve `configureCanvasTransformSampling(...)` yardimcisini tutar.
- `configureCanvasTransformResize(...)` runtime draw path'lerinde source/destination boyutlarini guard eder ve ayni merkezi sampling policy'yi uygular.
- Compositor raster layer draw, scaled preview draw ve export JPEG flatten yolu merkezi sampling/resize guard policy kullanir.
- `resampleRgbaPixels(...)` CPU RGBA yuzeyinde nearest, bilinear, bicubic ve Lanczos3 icin deterministic resampling saglar.
- Canvas 2D yuzeyi bicubic/Lanczos3 desteklemez; bu modlar canvas draw path'lerinde bilinear'a cozulur, CPU RGBA yolunda gercek karsiliklari vardir.
- `tests/fixtures/transform-sampling-fixtures.json` ve `npm run fixtures:transform-sampling` nearest/bilinear/bicubic/Lanczos3 fixture goldens'i tekrar uretilebilir tutar.
- `src/core/transformSamplingBenchmark.ts` ve `npm run benchmark:transform-sampling` 8192x8192 -> 1024x1024 downscale planinda memory/perf guard'larini ve kucuk Lanczos3 CPU resample butcesini olcer.
- Regression testleri desteklenen/unsupported interpolation scope'unu, compositor/export wiring'ini, fixture determinism'ini ve large resize guard'larini dogrular.

## Kabul kriterleri

- [x] Runtime interpolation policy kaynak kontrolunde ve testlenebilir.
- [x] Mevcut canvas sampling davranisi merkezi yardimciya bagli.
- [x] Referans fixture'larla keskinlik / halka artefakt kontrolu: nearest/bilinear/bicubic/Lanczos3 deterministic sample goldens ve no-ringing channel range guard.
- [x] Buyuk goruntude resampling bellek kullanimi sinirli benchmark.

## Riskler

- Renk alani ile interpolasyon sirasi hatalari; mevcut policy `core-engine/07` sRGB/browser-managed varsayimina baglidir.
- Browser canvas smoothing bicubic/Lanczos gibi deterministik profesyonel resampler garantisi vermez; bu nedenle bicubic/Lanczos3 sadece CPU RGBA resampler olarak desteklidir.
- Memory benchmark source canvas'in zaten var oldugu browser durumunu planlar; gercek browser drawImage runtime timing'i daha sonra Playwright/golden corpus ile genisletilmeli.
- Content-aware scale gercek runtime destegi degildir ve kullaniciya destekleniyor gibi gosterilmemelidir.

## AI uygulama notlari

- GPU shader yolunda float hassasiyeti ve clamp.
- Yeni interpolation modu eklenirse fixture/golden ve memory benchmark eklenmeli.
- Canvas draw path'leri bicubic/Lanczos3 istegini bilinear'a dusurur; CPU RGBA path gercek bicubic/Lanczos3 uygular.

<!-- stable-id: core-engine-08-transform-sampling -->
