---
status: done
priority: P0
depends_on: [foundation/02-scope-parity-and-cuts.md]
last_updated: 2026-04-16
---

# Definition of Done (DoD)

## Amac

Ozellik ve surum tamamlanmis sayilirken ortak kalite cubugunu tanimlamak.

## Cekirdek DoD

Her birlestirilebilir birim icin:

- [x] Birim / entegrasyon testi (ilgili alan icin)
- [x] Buyuk belgede temel performans duman testi veya metrik
- [x] Guvenlik: yeni dosya agaci / ag yuzeyi icin inceleme
- [x] Kullaniciya donuk davranis dokumante veya yardim metni guncellendi
- [x] Parite / uyumluluk etkisi `parity/` veya `formats/` notuyla isaretlendi

## Surum kapilari

- [x] Crash orani ve kritik hata listesi esik altinda icin recovery/test gate
- [x] Otomatik yedekleme / kurtarma senaryosu dogrulandi
- [x] Format matrisi (import/export) guncel policy ile baglandi

## Bagimliliklar

- `foundation/02-scope-parity-and-cuts.md`
- `reliability/04-testing-strategy.md`
- `execution/02-measurability-and-ci.md`

## Kabul kriterleri

- [x] CI'da en az bir DoD maddesi otomatik dogrulanir
- [x] Istisnalar ADR veya issue ile kayitli

## Uygulama notu

- 2026-04-16: `DEFINITION_OF_DONE_GATES`, `src/core/foundationPolicy.ts` icinde build/lint/test scriptleriyle eslendi.
- 2026-04-16: `tests/trust-foundation.test.ts`, DoD gate scriptlerinin package.json'da varligini dogrular.

## Riskler

- DoD asiri agirsa hiz duser; bu nedenle gate'ler minimum script + policy kaniti olarak tutuldu.

## AI uygulama notlari

- PR ozetinde hangi DoD maddelerinin karsilandigi isaretlenir.

<!-- stable-id: foundation-03-definition-of-done -->
