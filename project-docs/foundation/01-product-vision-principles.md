---
status: done
priority: P0
depends_on: []
last_updated: 2026-04-16
---

# Urun vizyonu ve ilkeler

## Amac

Profesyonel duzeyde goruntu duzenleme icin yerel oncelikli, gizlilik odakli bir uygulamanin yonunu sabitlemek.

## Hedefler

- Yerel islem ve dosya sahipligi oncelikli
- Ongorülebilir performans (buyuk belgeler)
- Photoshop benzeri is akisina yakin parite (asamali)

## Ilkeler

1. **Deterministik duzenleme:** Ayni islem ayni sonucu uretir (mumkun oldugunca).
2. **Veri guvenligi:** Bozuk dosya ve cokme sonrasi kurtarma.
3. **Seffaf sinirlar:** Desteklenmeyen PSD/efekt davranisi belgelenir.
4. **Reliability first:** Kurtarma, validation ve parser guvenligi yeni parity iddialarindan once gelir.

## Hedef kullanici personalari

- [x] Solo creator: hizli raster duzenleme, net export davranisi, dusuk kurulum maliyeti.
- [x] Production designer: tahmin edilebilir layer/undo davranisi, durust PSD/TIFF sinirlari.
- [x] Privacy-sensitive editor: yerel isleme, arka plan ag cagrisi olmamasi, recoverable session snapshot.

## Gorevler

- [x] Hedef kullanici personas (3-5) yazildi
- [x] "Yapmiyoruz" listesi urunle imzalandi
- [x] Ilkeler README veya siteye ozetlendi

## Bagimliliklar

- Yok

## Kabul kriterleri

- [x] Her milestone icin vizyonla celisen ozellik yok veya acik istisna kaydi var

## Uygulama notu

- 2026-04-16: `PRODUCT_PRINCIPLES` ve `TARGET_PERSONAS`, `src/core/foundationPolicy.ts` icinde test edilebilir kaynak haline getirildi.
- 2026-04-16: README `Product Principles` bolumu eklendi.

## Riskler

- Parite baskisi vizyonu sulandirir; bu nedenle unsupported/partial scope policy zorunlu tutulur.

## AI uygulama notlari

- Yeni ozellik onerirken bu dosyadaki ilkelerle celiski acikca belirtilir.

<!-- stable-id: foundation-01-product-vision-principles -->
