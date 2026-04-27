---
status: done
priority: P0
depends_on: [foundation/03-definition-of-done.md]
last_updated: 2026-04-16
---

# Test stratejisi

## Amac

Birim, entegrasyon, golden goruntu ve manuel exploratory dengesi.

## Gorevler

- [x] Kritik yol test listesi (smoke)
- [x] Gorsel regresyon altyapisi
- [x] Performans benchmark suite iskeleti

## Kabul kriterleri

- [x] CI'da PR'lari bloklayan minimum test seti
- [x] Flaky test politikasi (karantina / duzeltme suresi)

## Uygulama notu

- 2026-04-16: `tests/trust-foundation.test.ts` temel P0 smoke/regression setini genisletti: operation cancel, snapshot checksum, parser checklist, recovery UI plumbing, privacy no-network ve trust copy kontrolleri.
- 2026-04-16: `tests/fixtures/brush-parity-fixtures.json` ve `scripts/generate-brush-parity-fixtures.ts` eklendi; CPU/GPU brush parity artan fixture seti repo icinde tekrar uretilebiliyor.
- 2026-04-16: `src/core/brushBenchmark.ts` ve `scripts/run-brush-benchmark.ts` eklendi; deterministic stroke synthesis throughput metriği repo icinde tekrar kosulabilir hale geldi.
- 2026-04-16: Tile cache runtime'i icin persisted restore ve eviction regression testleri eklendi; cache yolu artik yalnizca source regex degil davranis testiyle de korunuyor.

 - 2026-04-16: `tests/fixtures/selection-parity-fixtures.json` ve `tests/fixtures/compositing-parity-fixtures.json` secim anti-aliasing ve blend-mode parity icin fixture tabanli regression kapsamini genisletti.
 - 2026-04-16: `benchmark:selection`, `fixtures:selection`, `fixtures:compositing-parity` ve `test:property` komutlari eklendi; buyuk secim preview/stress ve blend-selection property kontrolleri tekrar kosulabilir hale geldi.
- 2026-04-16: `src/core/testPolicy.ts` ile flaky test quarantine owner,
  maksimum 7 gun deadline ve release-safe guard executable policy olarak
  eklendi.

## Riskler

- Gorsel test bakim maliyeti
- Mevcut visual regression ilk asamada alpha/parity fixture'lariyla sinirli; tam-frame browser image diff seti sonraki katman.

## AI uygulama notlari

- Yeni cekirdek ozellik -> en az bir golden veya property test

<!-- stable-id: reliability-04-testing-strategy -->
