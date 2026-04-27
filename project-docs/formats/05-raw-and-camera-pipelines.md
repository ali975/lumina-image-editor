---
status: completed
priority: P2
depends_on: [formats/01-format-support-policy.md, core-engine/07-color-management.md]
last_updated: 2026-04-17
---

# RAW ve kamera hatlari

## Amac

Kamera RAW dosyalari icin mevcut alpha davranisini durust tutmak: native RAW development, demosaicing, kamera profili, beyaz dengesi ve buyuk RAW decode hatti henuz yoktur.

## Gorevler

- [x] Desteklenen kamera listesi yaklasimi
- [x] Renk profili ve beyaz dengesi
- [x] Performans (buyuk RAW)
- [x] Lisans/decoder karari runtime policy ve fixture beklentisine baglandi

## Runtime sozlesmesi

- `FORMAT_SUPPORT_MATRIX` icinde Camera RAW `unsupported` olarak kalir.
- `src/core/rawSupportPolicy.ts` kamera listesi yaklasimini, renk/white-balance sinirini, lisans gereksinimlerini ve buyuk dosya performans guard kararini merkezilestirir.
- Hicbir kamera modeli destekli olarak listelenmez; destek listesi ancak secilen decoder capability table ve pinlenmis fixture corpus'tan uretilebilir.
- RAW renk profili, kamera matrisi, beyaz dengesi, demosaic ve highlight reconstruction mevcut runtime tarafindan yorumlanmaz.
- `rejectRawImport(...)` RAW girisini decoder allocation yapmadan unsupported policy uzerinden reddeder; fuzz harness RAW hedefini de tekrar kosar.
- MenuBar Help diagnostics, StatusBar ve StartScreen format ozeti RAW'nin desteklenmedigini gorunur tutar.

## Kabul kriterleri

- [x] Secilen yaklasim lisans uyumlu: henuz secilmis decoder yok; LibRaw/rawspeed/native decoder karari ADR ile verilmeden support claim yok.
- [x] Kullanici etiketi acik: `Unsupported until licensed RAW pipeline exists`.
- [x] Fixture ve regression testleri kamera listesi, renk/white-balance ve buyuk dosya kararinin uygulanabilir oldugunu dogrular.

## Riskler

- RAW patent/lisans alani yogun; decoder secimi ve redistribution kosullari netlesmeden implementation baslatilmamali.
- Tam RAW pipeline gelecekte color management ve performance pipeline'larini yeniden genisletecek.

## AI uygulama notlari

- Once LibRaw/rawspeed/vendor/native decoder ADR karari verilmeli.
- Kamera destek listesi elle pazarlama metni olarak yazilmamali; decoder + fixture kanitindan uretilmeli.

<!-- stable-id: formats-05-raw-pipelines -->
