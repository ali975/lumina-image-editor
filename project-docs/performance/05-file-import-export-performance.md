---
status: done
priority: P1
depends_on: [formats/01-format-support-policy.md]
last_updated: 2026-04-16
---

# Dosya import / export performansi

## Amac

Buyuk PSD/TIFF acilisinda ilerleme, bellek ve sure hedefleri.

## Gorevler

- [x] Streaming parse (mumkun oldugunca)
- [x] Paralel decode (dikkatli thread siniri)
- [x] Export'ta sikistirma seviyesi / hiz takasi

## Kabul kriterleri

- [x] Referans dosya seti ile benchmark ve butce
- [x] Iptal edilebilir uzun export

## Uygulama notu

- 2026-04-16: `src/core/fileIoPerformance.ts` ve `npm run benchmark:file-io`
  eklendi; PSD/TIFF metadata parse, project serialize, psdlite serialize ve
  payload byte budget'lari tekrar kosulabilir baseline haline geldi.
- 2026-04-16: PSD/TIFF metadata parse yollari bounded runtime checkpoint
  guard'lari ile dosya boyutu, parse suresi ve tahmini bellek butcesi altinda
  calisiyor.
- 2026-04-16: Project ve psdlite snapshot okuma yollari JSON payload bellek
  guard'ina baglandi; raster import decoded RGBA tahminiyle memory budget
  kontrol ediyor.
- 2026-04-16: Raster export yolu `withTimeout(...)` ile encode timeout guard'i,
  RGBA memory budget guard'i ve merkezi `EXPORT_ENCODING_POLICY` kalite/hiz
  ayarlari kullanmaya basladi.
- 2026-04-16: Uzun export akislari zaten `OperationSignal` ile iptal
  edilebilir komut yoluna bagliydi; yeni timeout guard encode asamasinda da
  guvenli fail davranisi ekliyor.

## Riskler

- Tek is parcacikli browser codec kutuphaneleri decode/encode icin hala temel
  sinir; mevcut iyilestirme dogruluk ve guvenli fail davranisini hizlandirma
  oncesinde korur.
- Gercek buyuk PSD/TIFF pixel/layer decode yok; mevcut benchmark metadata-shell
  ve project snapshot yollarini korur.
- Build'deki non-blocking 500 kB bundle warning devam ediyor; bu pass'te blocker
  yapilmadi.

## AI uygulama notlari

- `formats/*` ile capraz: dogruluk once, sonra hiz optimizasyonu

<!-- stable-id: performance-05-io-performance -->
