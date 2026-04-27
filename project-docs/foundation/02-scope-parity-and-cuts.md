---
status: done
priority: P0
depends_on: [foundation/01-product-vision-principles.md]
last_updated: 2026-04-16
---

# Kapsam, parite ve kesimler

## Amac

Photoshop / endustri standardi ile parite hedeflerini ve bilincli olarak desteklenmeyecek veya ertelenecek alanlari netlestirmek.

## Parite seviyeleri

| Seviye | Anlami |
|--------|--------|
| P0 | Cekirdek duzenleme, katmanlar, secim, temel ayarlar |
| P1 | Gelismis maskeleme, tipografi, yaygin filtreler |
| P2 | Nis araclar, 3D, bazi akilli nesne ozellikleri |

## Kesimler

- [x] Native PSD roundtrip: unsupported in alpha; metadata inspection only.
- [x] Cloud AI processing: unsupported by default; future use requires explicit opt-in.
- [x] SVG scene/vector export: partial; current behavior is flattened raster wrapper.

## Gorevler

- [x] `parity/01-parity-matrix-methodology.md` ile hizala
- [x] PSD uyarilari icin kullaniciya gorunur strateji
- [x] Versiyon notlarinda parite degisiklikleri takip edilir

## Bagimliliklar

- `foundation/01-product-vision-principles.md`

## Kabul kriterleri

- [x] "Desteklenmiyor" ile "kismi" ayrimi dokumante
- [x] Oncelik catismasi cozum mekanizmasi yazili: `SCOPE_POLICY` + ilgili ADR guncellenmeden yeni parity iddiasi yok

## Uygulama notu

- 2026-04-16: `SCOPE_POLICY`, supported / partial / unsupported ayrimini test edilen kod policy'si haline getirdi.
- 2026-04-16: PSD/TIFF/SVG kismi destek mesajlari runtime trust copy ve README ile hizali.

## Riskler

- Parite listesi surekli buyur; teslimat gecikir. Yeni scope iddiasi icin policy ve docs birlikte guncellenmeli.

## AI uygulama notlari

- Parite iddiasi eklerken bu dosya ve `parity/*` ile capraz kontrol edilir.

<!-- stable-id: foundation-02-scope-parity-and-cuts -->
