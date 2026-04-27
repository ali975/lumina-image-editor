---
status: done
priority: P0
depends_on: [foundation/adr/ADR-005-performance-budgets.md]
last_updated: 2026-04-16
---

# Belge boyutu ve isleme hatlari

## Amac

Cok buyuk piksel sayilarinda bellek ve is hatti parcalama stratejisi.

## Gorevler

- [x] Ust boyut siniri ve kullaniciya anlamli hata
- [x] Is parcacigi / kuyruk modeli
- [x] Ilerleme ve iptal (cancellation)

## Kabul kriterleri

- [x] Tanimli dev belge senaryosunda OOM yok veya kontrollu dusus
- [x] Iptal sonrasi tutarli state

## Uygulama notu

- 2026-04-16: Ortak belge guard'i 32768 px kenar ve 120M pixel limitini yeni belge, image import ve metadata shell yollari icin uyguluyor.
- 2026-04-16: Raster import, metadata import ve proje snapshot dosya boyutu limitleri merkezi olarak tanimlandi.
- 2026-04-16: Uzun import/open/save akislari `OperationSignal` ile progress ve cancellation token kontrolu aldi; StatusBar aktif operasyonu ve Cancel eylemini gosterir.

## Riskler

- 32-bit vs 64-bit adres alani; platform farki

## AI uygulama notlari

- Tum uzun islemlerde ilerleme ve iptal token'i

<!-- stable-id: performance-01-document-pipelines -->
