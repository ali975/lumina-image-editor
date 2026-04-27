---
status: completed
priority: P0
depends_on: [ux/01-interaction-model-pointer-keys.md]
last_updated: 2026-04-17
---

# Calisma alani, dock ve paletler

## Amac

Yeniden duzenlenebilir paneller, kayitli workspace, cok monitor.

## Gorevler

- [x] Layout serilestirme baslangici
- [x] Varsayilan workspace preset baslangici (photo / painting / UI)
- [x] Panel minimum boyut ve tasma guard baslangici
- [x] Panel surukle-birak / yeniden siralama UI
- [x] Kucuk ekran ve cok monitor fixture kapsami

## Runtime sozlesmesi

- `src/core/workspaceLayoutPolicy.ts` workspace presetlerini, panel kolon genisligi guardlarini ve localStorage serilestirmesini merkezilestirir.
- Presetler global kullanici tercihi olarak kalicidir; proje dosyasina yazilmaz.
- `EditorEngine.applyPanelLayout(...)` panel open/order state'ini tek seferde uygular.
- `PanelsArea` panel kolon genisligini persisted workspace layout'tan okur; panel chip strip'i drag/drop ile yeniden siralama yapar.
- `resolveWorkspaceLayoutForViewport(...)` compact / standard / wide davranisini viewport ve monitor fixture'lari ile deterministik hale getirir.
- MenuBar Window menusu Photo / Painting / UI workspace presetlerini uygular; StatusBar aktif preset ve persistence durumunu gosterir.

## Kabul kriterleri

- Cozunurluk degisiminde layout bozulmaz: panel kolon genisligi `240..420px` araliginda normalize edilir.
- Workspace reset guvenli: en az bir panel acik kalma validation'i vardir.
- Kucuk ekran ve cok monitor fixture'lari tekrar calistirilabilir sekilde `tests/fixtures/workspace-layout-fixtures.json` icinde tutulur.

## Riskler

- Ayrik native cok monitor pencere/dock modeli henuz yok; mevcut kapsam tek pencere icinde responsive workspace policy ve fixture seviyesi dogrulamadir.

## AI uygulama notlari

- Panel state global kullanici tercihi olarak ele alindi; proje snapshot davranisina karistirilmadi.

<!-- stable-id: ux-02-workspace-docks -->
