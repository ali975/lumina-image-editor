---
status: completed
priority: P0
depends_on: [ux/02-workspace-docks-palettes.md, performance/03-ui-threading-and-jank.md]
last_updated: 2026-04-17
---

# Panel UX: performans ve netlik

## Amac

Histogram, katman listesi ve ozellik panelleri buyuk belgelerde de akici ve okunur kalmali.

## Gorevler

- [x] Sanal kaydirma uzun katman listelerinde
- [x] Agir panel guncellemelerini throttle
- [x] Hata / uyari mesajlarini eyleme donuk yap

## Runtime sozlesmesi

- `src/core/panelPerformancePolicy.ts` katman paneli sanallastirma threshold'unu, satir yuksekligini, overscan'i ve throttle araligini merkezilestirir.
- `LayersPanel` uzun katman listelerinde `resolveVirtualPanelWindow(...)` ile gorunen pencereyi render eder; aktif layer scroll hedefi sanallastirilmis listede korunur.
- `PropertiesPanel` ve `HistoryPanel`, `usePanelThrottledValue(...)` ile hizli belge/panel guncellemelerini `50ms` araliginda birlestirir.
- `src/core/panelAlertPolicy.ts` ve `PanelNotice` workspace/shortcut/unsupported/runtime hata metinlerini eyleme donuk panel uyarilarina cevirir.
- `tests/fixtures/panel-performance-fixtures.json` ve `npm run benchmark:panel` 10k layer scroll davranisini tekrar calistirilabilir seviyede dogrular.

## Kabul kriterleri

- 10k katman senaryosunda UI kullanilabilir (scroll) ve sanallastirilmis render penceresi tam listeyi render etmez.
- Profil ile panel guncelleme maliyeti olculdu: benchmark reduction ratio ve throttle araligi executable policy olarak saklanir.

## Riskler

- Sanallastirma sabit satir yuksekligi varsayar; farkli panel satir tipleri eklenirse policy yeniden kalibre edilmelidir.

## AI uygulama notlari

- Panel performans policy'si davranisi gizli heuristik yerine fixture/benchmark ile bagli executable sozlesme olarak tutar.

<!-- stable-id: ux-03-panel-performance -->
