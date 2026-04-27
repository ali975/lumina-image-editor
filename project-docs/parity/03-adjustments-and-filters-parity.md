---
status: completed
priority: P1
depends_on: [parity/01-parity-matrix-methodology.md, core-engine/09-filters-effects.md]
last_updated: 2026-04-17
---

# Ayarlar ve filtreler paritesi

## Amac

Levels, curves, hue/sat vb. icin parametre ve gorsel eslesme seviyesi.

## Gorevler

- [x] Ayar katmani vs yikici ayrimi.
- [x] PSD adjustment layer import beklentisi: metadata-only, native editable mapping yok.
- [x] PSD smart-filter metadata expectations: metadata-only, native editable stack yok.
- [x] Bilinen sapma listesi / numeric tolerance.

## Uygulama

- Current runtime policy: levels, curves, hue-saturation ve vibrance editable adjustment layer olarak CPU-canvas yolunda calisir.
- `FILTER_NUMERIC_TOLERANCE_POLICY.adjustmentGolden` current fixture corpus icin `maxChannelDelta: 0`, `maxMeanChannelDelta: 0`, `colorSpace: composited-srgb-rgba` tanimlar.
- `tests/fixtures/filter-effects-fixtures.json` ve `npm run fixtures:filter-effects` CPU-canvas adjustment davranisini deterministic golden olarak kilitler.
- Destructive raster filter ve PSD smart filter destegi henuz yoktur; `FILTER_EFFECTS_POLICY` bunlari `not-supported-yet` / metadata-only olarak tutar.
- GPU accelerated filter claim'i yoktur; shader parity fixture'lari eklenmeden destek acilmayacak.

## Kabul kriterleri

- [x] Golden goruntu/pixel seti ile karsilastirma.
- [x] Kullaniciya "partial/metadata-only/unsupported" bildirimi parity warning policy ile bagli.
- [x] Runtime policy her filter ailesinin editable/destructive/unsupported durumunu testlenebilir sekilde aciklar.

## Riskler

- Farkli renk alaninda sapma; current fixture policy `core-engine/07` sRGB/browser-managed varsayimina baglidir.
- Current adjustment parity approximate; Photoshop numeric tolerance corpus henuz tamamlanmadi.
- PSD adjustment layers ve smart filters native decode edilmez.

## AI uygulama notlari

- Algoritma degisince tolerans ve golden guncelle.
- Smart filter import/export icin metadata-only scope disinda claim yapma.

<!-- stable-id: parity-03-adjustments-filters -->
