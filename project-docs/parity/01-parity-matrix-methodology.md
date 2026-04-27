---
status: completed
priority: P0
depends_on: [foundation/02-scope-parity-and-cuts.md]
last_updated: 2026-04-17
---

# Parite matrisi metodolojisi

## Amac

Ozellik durumlarini tutarli sekilde: tam / kismi / yok / planli.

## Gorevler

- [x] Sutunlar: PSD import, export, duzenleme, performans notu.
- [x] Surum etiketi (hangi release'te degisti).
- [x] Kullaniciya gorunur uyari kurallari.

## Uygulama

- `src/core/parityMatrixPolicy.ts` matrix schema kolonlarini, `PARITY_MATRIX_VERSION` etiketini ve current runtime evidence satirlarini tutar.
- Current rows PSD/PSB metadata shell, flattened raster export, CPU adjustment layers ve unsupported destructive/GPU/smart filters kapsamlarini aciklar.
- `validateParityMatrixRows(...)` her satirda unique id, version label, evidence ve warning copy kuralini enforce eder.
- `resolveParityUserWarnings(...)` kullaniciya gorunur warning/info/blocked copy kaynagini uretir.

## Kabul kriterleri

- [x] Matris tek kaynak (SSOT) olarak kabul edilir.
- [x] PR'lar ilgili satiri gunceller; test evidence olmadan parity row gecmez.

## Riskler

- Matris guncellenmezse guven kaybi.
- Matrix su an runtime policy satirlariyla baslar; UI yuzeyine daha genis tablo olarak baglanmasi sonraki UX dilimidir.

## AI uygulama notlari

- Parite iddiasi = matris satiri + test kaniti.
- Yeni destek claim'i eklendiginde `PARITY_MATRIX_ROWS` ve ilgili fixture/property testi birlikte guncellenmeli.

<!-- stable-id: parity-01-matrix-methodology -->
