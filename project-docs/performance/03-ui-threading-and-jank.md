---
status: done
priority: P0
depends_on: [performance/01-document-size-and-pipelines.md]
last_updated: 2026-04-16
---

# UI is parcacigi ve takilma (jank)

## Amac

60/120 Hz hedefi; agir islerin ana thread'i kilitlememesi.

## Gorevler

- [x] Frame butcesi olcumu (instrumentation)
- [x] Pan/zoom sirasinda oncelik kuyrugu
- [x] Modal islemlerde UI responsiveness icin idle autosave zamanlamasi

## Kabul kriterleri

- [x] Profil: ana thread'de uzun frame sayaci tespit edilir
- [x] Kaydirma sirasinda duzenli frame suresi icin pan/zoom update coalescing

## Uygulama notu

- 2026-04-16: AppShell requestAnimationFrame tabanli frame-budget tracker ile last/average frame, jank ve long-frame sayaclarini StatusBar'a aktarir.
- 2026-04-16: Autosave, dirty session icin interaction idle olduktan sonra calisir ve IndexedDB yazimini idle callback ile baslatir.
- 2026-04-16: `ViewportPriorityQueue`, ayni dokuman icin pan/zoom guncellemelerini frame basina tek update'e birlestirir ve onceki pending viewport token'ini iptal eder.

## Riskler

- Framework kisitlari (webview / native UI)

## AI uygulama notlari

- Senkron dosya I/O'yu UI thread'den cikar

<!-- stable-id: performance-03-ui-threading -->
