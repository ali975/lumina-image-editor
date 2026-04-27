---
status: complete
priority: P0
depends_on: [core-engine/03-layer-system-and-compositing.md]
last_updated: 2026-04-16
---

# Secim, maske ve alfa

## Amac

Marquee, lasso, magic wand benzeri secimler; katman maskesi ve alfa kanali tutarliligi.

## Gorevler

- [x] Secim feather / refine sinirlari
- [x] Hizli maske modu
- [x] Raster mask ile vektor mask birlikte (kapsam)

## Kabul kriterleri

- [x] Kenar anti-aliasing referanslari
- [x] Buyuk secimlerde bellek sizintisi yok

## Uygulama notu

- 2026-04-16: `src/core/engine.ts` secim feather degerini clamp ediyor, quick mask modunu session state'te tasiyor ve aktif layer maskesinden secim uretebiliyor.
- 2026-04-16: `src/core/selection.ts` secim region/polygon mantigini raster maskeye ceviriyor; `renderSelectionMaskToCanvas(...)` quick mask overlay'in feather bilgisini runtime'da gercekten gorsellestiriyor.
- 2026-04-16: `src/core/compositor.ts` raster layer mask ve vector mask'i ayni pipeline icinde ard arda uyguluyor; boylece iki maske birlikte aktif oldugunda render sonucu tek yolda belirleniyor.
- 2026-04-16: `src/core/selectionPolicy.ts` ile quick mask preview pixel budget'i, contour sample-step politikasi ve selection memory profili merkezilestirildi; buyuk secimlerde preview canvas tam belge boyutunda allocate edilmez.
- 2026-04-16: `tests/fixtures/selection-parity-fixtures.json` anti-aliased polygon edge ve large-preview downscale fixture'lariyla secim alpha davranisini kilitliyor.
- 2026-04-16: `src/core/selectionStress.ts` ve `npm run benchmark:selection` buyuk secim preview byte butcesini ve contour sampling adaptasyonunu tekrar calistirilabilir sekilde dogruluyor.

## Riskler

- Kismi PSD import'ta mask uyumsuzlugu
- Secim alpha fixture seti su an bounds/polygon agirlikli; featherli ve import kaynakli daha fazla ornek eklenebilir.

## AI uygulama notlari

- Alpha oncesi/sonrasi renk alani donusumlerini dokumante et

<!-- stable-id: core-engine-05-selection-mask -->
