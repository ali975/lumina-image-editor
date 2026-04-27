---
status: done
priority: P0
depends_on: []
last_updated: 2026-04-16
---

# Otomatik kayit ve yedekler

## Amac

Arka planda guvenli, disk dostu otomatik kayit; cakisma ve kilit yonetimi.

## Gorevler

- [x] Aralik ve idle tetikleyici politikasi
- [x] Gecici dosya konumu ve temizlik icin recovery store tanimi
- [x] Coklu sekme / proje icin izolasyon

## Kabul kriterleri

- [x] Disk/kota dolu senaryosunda anlamli hata veya skipped reason
- [x] Autosave sirasinda UI kilitlenmez

## Uygulama notu

- 2026-04-16: Dirty session icin 30s politika, 4s idle debounce ve interaction-idle guard'i eklendi.
- 2026-04-16: Recovery snapshot IndexedDB `lumina-recovery/snapshots` store'una yaziliyor.
- 2026-04-16: Autosave payload'i 32 MB limitini asarsa kayit atlanir ve StatusBar `skipped` durumunu gosterir.
- 2026-04-16: Her sekme `sessionStorage` tabanli session id alir; autosave key'i `latest-session:<sessionId>` oldugu icin coklu sekmeler birbirinin recovery kaydini ezmez.

## Riskler

- Native temp + rename deseni sonraki platform recovery katmani icin ayrildi; webview recovery IndexedDB uzerinde calisir.

## AI uygulama notlari

- Atomik yazim deseni native recovery icin sonraki adim

<!-- stable-id: reliability-02-autosave -->
