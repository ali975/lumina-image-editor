---
status: completed
priority: P1
depends_on: [core-engine/03-layer-system-and-compositing.md, core-engine/08-transform-sampling-resize.md]
last_updated: 2026-04-17
---

# Filtreler ve efektler

## Amac

Yikici ve mumkunse duzenlenebilir filtre grafigi; katman efektleri ile entegrasyon.

## Gorevler

- [x] Ayar katmanlari vs raster filtre ayrimi.
- [x] Deterministic adjustment/filter golden fixtures.
- [x] Numeric tolerance policy.
- [x] GPU hizlandirmali filtre alt kumesi policy: henuz desteklenen GPU filtre yoktur.
- [x] PSD smart filter uyumluluk seviyesi: metadata-only expectation, editable/native destek yoktur.

## Uygulama

- `src/core/filterEffectsPolicy.ts` mevcut ayar katmanlarini editable CPU-canvas yolu olarak, destructive raster filter ve smart filter kapsamlarini `not-supported-yet` olarak tanimlar.
- Compositor ayar katmani pikselleri `applyAdjustmentFilterToPixel(...)` uzerinden uygular; fixture uretimi de ayni fonksiyonu kullanir.
- Compositor ayar katmani uygulamadan once `resolveAdjustmentFilterPolicy(...)` ve `assertFilterGraphWithinPolicy(...)` ile runtime policy ve bellek guard'ini kullanir.
- Raster export `assertFilterExportPolicySafe(...)` ile GPU/smart-filter preservation claim'i acilmadan guard edilir.
- `tests/fixtures/filter-effects-fixtures.json` ve `npm run fixtures:filter-effects` levels, hue-saturation ve vibrance icin deterministic golden dogrulama saglar.
- `FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden` current CPU-canvas integer RGBA yolunu `maxChannelDelta: 0` ve `maxMeanChannelDelta: 0` ile enforce eder.
- PSD metadata import `smartFilterMetadataExpectation` ile smart filter stack'lerinin editable/native decode edilmedigini bildirir.

## Kabul kriterleri

- [x] Parity matrisinde her filtre ailesi icin durum: current adjustment partial, destructive/GPU/smart filters none.
- [x] Deterministik cikti ayni parametreyle fixture/golden testinde enforce edilir.
- [x] Mevcut adjustment layer filter graph bellek zinciri sinirli ve testlenebilir.
- [x] Unsupported destructive/GPU/smart-filter alanlari runtime diagnostics ve export guard ile net kalir.

## Riskler

- Sonsuz filtre zinciri bellek; current guard filter count ve estimated RGBA bytes ile sinir koyar.
- GPU filtre destegi henuz claim edilmez; shader parity fixture'lari eklenmeden GPU yolu acilmamali.
- PSD smart filters ve PSD adjustment layers metadata-only beklentide kalir; native decode/import yoktur.

## AI uygulama notlari

- `parity/03-adjustments-and-filters-parity.md` guncellemesi zorunlu.
- Algoritma degisirse `tests/fixtures/filter-effects-fixtures.json`, `FILTER_NUMERIC_TOLERANCE_POLICY` ve fixture generator birlikte guncellenmeli.
- PSD smart filter destegi metadata-only kalir; native import/export claim'i yapma.

<!-- stable-id: core-engine-09-filters-effects -->
