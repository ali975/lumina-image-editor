---
status: done
priority: P0
depends_on: [product-differentiation/01-privacy-offline-model.md]
last_updated: 2026-04-17
---

# Gizlilik ve hassas icerik

## Amac

Yerel islem, telemetri minimumu, thumbnail / onbellekte hassas veri.

## Gorevler

- [x] Telemetry opt-in ve veri siniflandirmasi
- [x] Onbellek ve gecici dosyalarda sifreleme (istege bagli)
- [x] Ekran goruntusu / son dosyalar listesi politikasi

## Kabul kriterleri

- [x] Gizlilik politikasi ile urun davranisi uyumlu
- [x] "Sensitive mode" gizli mod esdegeri olarak runtime'da tanimli

## Uygulama notu

- 2026-04-17: `SENSITIVE_CONTENT_POLICY` runtime veri siniflandirmasini
  tanimliyor: document pixels ve layer names hassas kullanici icerigi,
  recovery snapshots ve tile cache hassas local cache olarak isaretlendi.
- 2026-04-17: Status bar'a `Sensitive: On/Off` toggle eklendi. Sensitive mode
  acildiginda recovery snapshot yazimi persistent storage'a gitmeden skip edilir
  ve mevcut autosave recovery kayitlari temizlenir.
- 2026-04-17: Disk-backed tile cache `isSensitiveContentModeEnabled()` guard'i ile
  sensitive mode'da IndexedDB persistence kullanmaz; memory-only render cache
  davranisi korunur.
- 2026-04-17: Crash/error diagnostics document/layer adlarini ve stack bilgisini
  sensitive mode'da redakte eder; testler autosave skip, tile persistence guard
  ve redaction davranisini dogrular.

## Riskler

- Native OS seviyesinde ekran goruntusu engelleme yok; urun tarafinda screenshot
  alinmaz ve recent files tutulmaz.
- Sensitive mode recovery snapshotlari kapattigi icin crash sonrasi otomatik
  kurtarma beklentisi kullaniciya status bar uzerinden acik gosterilir.

## AI uygulama notlari

- Varsayilan: icerik buluta gonderilmez

<!-- stable-id: security-04-privacy -->
