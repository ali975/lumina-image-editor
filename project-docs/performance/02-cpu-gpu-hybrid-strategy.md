---
status: complete
priority: P0
depends_on: [performance/01-document-size-and-pipelines.md]
last_updated: 2026-04-16
---

# CPU / GPU hibrit stratejisi

## Amac

Hangi islemler GPU'da, hangileri CPU'da; geri donus ve ozellik sinirlari.

## Gorevler

- [x] Yetenek algilama (dusuk seviye GPU blacklist)
- [x] Shader onbellek ve derleme maliyeti
- [x] Numerik fark (CPU vs GPU) kabul esigi

## Kabul kriterleri

- [x] GPU kapali modda temel is akisi calisir
- [x] Regresyon testi: golden image karsilastirmasi (toleransli)

## Uygulama notu

- 2026-04-16: `src/core/hybridRenderer.ts` ile WebGL2 yetenek algilama, dusuk seviye GPU/software renderer blacklist'i ve CPU/GPU yol secimi eklendi.
- 2026-04-16: Brush preview GPU yolu icin `ShaderProgramCache` eklendi; shader derleme maliyeti runtime'da olculup StatusBar'a aktariliyor.
- 2026-04-16: GPU preview yolu acilisinda CPU referans alpha ornegiyle self-test calisiyor; toleransi asan numerik farkta sistem CPU preview yoluna graceful degrade ediyor.
- 2026-04-16: Build ve test scriptleri spawn sorunlarina girmeyen yollarla guncellendi; build `vite build --configLoader native`, test ise dogrudan `tests/trust-foundation.test.ts` uzerinden kosuyor.
- 2026-04-16: `tests/fixtures/brush-parity-fixtures.json` ile repo-ici golden parity fixture seti eklendi; `scripts/generate-brush-parity-fixtures.ts` ve trust regression testi CPU/GPU alpha orneklerini toleranssiz fixture olarak kilitliyor.

## Riskler

- Surucu hatalari; TDR Windows
- Mevcut golden fixture seti stroke alpha sampling tabanlidir; tam-frame image diff corpus'u genisletilirse parity kapsami artar.

## AI uygulama notlari

- GPU yolunda assert yerine kullaniciya graceful degrade

<!-- stable-id: performance-02-cpu-gpu -->
