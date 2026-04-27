---
status: done
priority: P0
depends_on: []
last_updated: 2026-04-16
---

# Foundation - Genel bakis

Bu klasor, urun ilkeleri, kapsam, tanimi tamamlanmis is (DoD) ve mimari karar kayitlarini (ADR) icerir.

## Dosya agaci

| Dosya | Aciklama |
|-------|----------|
| [01-product-vision-principles.md](./01-product-vision-principles.md) | Vizyon, ilkeler, hedef kullanici |
| [02-scope-parity-and-cuts.md](./02-scope-parity-and-cuts.md) | Parite, kesin olmayanlar, sinirlar |
| [03-definition-of-done.md](./03-definition-of-done.md) | DoD, kalite kapilari |
| [adr/ADR-001-document-model.md](./adr/ADR-001-document-model.md) | Belge modeli |
| [adr/ADR-002-color-pipeline.md](./adr/ADR-002-color-pipeline.md) | Renk yonetimi |
| [adr/ADR-003-plugin-sandbox.md](./adr/ADR-003-plugin-sandbox.md) | Eklenti izolasyonu |
| [adr/ADR-004-file-format-strategy.md](./adr/ADR-004-file-format-strategy.md) | Format stratejisi |
| [adr/ADR-005-performance-budgets.md](./adr/ADR-005-performance-budgets.md) | Performans butceleri |

## Ilgili kok dokumanlar

- `../00-overview.md` - Proje genel ozeti
- `../03-critical-foundations.md` - Kritik temeller
- `../07-implementation-order.md` - Uygulama sirasi

## Gorevler

- [x] Tum ADR'ler icin karar sahibi ve tarih dolduruldu
- [x] `02-scope-parity-and-cuts.md` urun onayi yerine source-policy onayi aldi
- [x] DoD, CI kapilariyla eslendi

## Kabul kriterleri

- [x] Yeni ozellik PR'lari ilgili ADR veya foundation dosyasina referans verebilir
- [x] Kapsam disi maddeler acikca listelenmistir

## Uygulama notu

- 2026-04-16: Foundation policy `src/core/foundationPolicy.ts` icinde kodlandi.
- 2026-04-16: DoD gate'leri `build`, `lint`, `test` scriptleriyle testte dogrulaniyor.
- 2026-04-16: README Product Principles bolumu runtime/doc uyumu icin guncellendi.

## Riskler

- Vizyon ile parity listesi celisirse `SCOPE_POLICY` ve ilgili ADR guncellenmeli.

## AI uygulama notlari

- Ozellik eklerken once `02-scope-parity-and-cuts.md`, `src/core/foundationPolicy.ts` ve ilgili ADR okunur.

<!-- stable-id: foundation-00-overview -->
