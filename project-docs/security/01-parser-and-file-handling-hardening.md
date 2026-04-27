---
status: done
priority: P0
depends_on: [formats/01-format-support-policy.md]
last_updated: 2026-04-16
---

# Parser ve dosya isleme sertlestirmesi

## Amac

Kotu niyetli veya bozuk dosyalarda tasma, sonsuz dongu ve RCE riskini azaltmak.

## Gorevler

- [x] Sinirli okuyucular (bounded reads)
- [x] Maksimum boyut / derinlik / oge sayisi
- [x] Guvenli integer aritmetigi

## Kabul kriterleri

- [x] Fuzz/regression kampanyasi temel sistemi
- [x] Guvenlik incelemesi checklist'i

## Uygulama notu

- 2026-04-16: PSD/TIFF metadata parser yollari ortak dosya guard'larina baglandi.
- 2026-04-16: Raster, metadata ve proje snapshot okumalarina maksimum dosya boyutu guard'i eklendi.
- 2026-04-16: TIFF IFD entry, tag value ve page traversal sinirlari eklendi; 64-bit offsetler safe-integer kontrolunden geciyor.
- 2026-04-16: `PARSER_HARDENING_CHECKLIST` ve `PARSER_REGRESSION_CASES` kod icinde tutuluyor; testler checklist'in eksiksiz oldugunu ve PSD/TIFF/project regression kapsamlarini dogruluyor.

## Riskler

- Gecerli bazi dosyalar sinir nedeniyle reddedilir

## AI uygulama notlari

- Kullanici girdisi ile boyut carpmasindan once sifir kontrolu

<!-- stable-id: security-01-parser-hardening -->
