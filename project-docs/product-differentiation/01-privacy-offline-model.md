---
status: done
priority: P0
depends_on: [foundation/01-product-vision-principles.md]
last_updated: 2026-04-17
---

# Gizlilik ve cevrimdisi model

## Amac

Yerel islem onceligi, istege bagli bulut, veri minimizasyonu.

## Gorevler

- [x] Cevrimdisi garanti kapsami (hangi ozellikler)
- [x] Istege bagli bulut ozellikleri icin acik onay politikasi
- [x] Reklam / analitik yoklugu veya siniri

## Kabul kriterleri

- [x] Gizlilik politikasi teknik uygulamayla uyumlu
- [x] "Telefon evi" testi: hangi veri nereye gider semasi

## Uygulama notu

- 2026-04-16: Runtime privacy status copy eklendi: telemetry off, no background network.
- 2026-04-16: Kaynak agacinda default outbound network API kullanimini yakalayan test eklendi (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`).
- 2026-04-16: Cloud/analytics davranisi `explicit-opt-in-only` ve `none-by-default` policy nesnesiyle kodda sabitlendi.
- 2026-04-17: Sensitive content mode ile local-only model genisletildi; recovery
  snapshots ve disk tile cache hassas calismalarda persistent storage'a yazilmaz.

## Riskler

- Ozellik seti kisiti (bulut ML yoksa)

## AI uygulama notlari

- Varsayilan: dis ag cagrisi yok

<!-- stable-id: product-01-privacy-offline -->
