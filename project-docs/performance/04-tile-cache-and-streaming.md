---
status: complete
priority: P0
depends_on: [performance/02-cpu-gpu-hybrid-strategy.md]
last_updated: 2026-04-16
---

# Tile onbellek ve akis

## Amac

Gorunur bolgeye gore piksel getirme; bellek basincinda eviction.

## Gorevler

- [x] Tile boyutu ve LOD stratejisi
- [x] Disk destekli tile cache (istege bagli)
- [x] Onizleme vs tam cozunurluk ayrimi

## Kabul kriterleri

- [x] Hizli zoom/pan'da preview/full-resolution secimi merkezi bir policy ile belirlenir
- [x] Onbellek boyutu kullanici ayari veya otomatik

## Uygulama notu

- 2026-04-16: `src/core/tileLod.ts` eklendi; 256 px tile boyutu, interaction-odakli preview pixel budget'lari ve LOD tier secimi tek yerde tanimlandi.
- 2026-04-16: Canvas composite preview yolu hardcoded low/medium pixel budget yerine `resolvePreviewLod(...)` kullanmaya basladi.
- 2026-04-16: StatusBar artik aktif preview LOD tier'ini gosterebiliyor; boylece render yolu ve preview/full-resolution ayrimi runtime'da gorunur hale geldi.
- 2026-04-16: `src/core/tileCanvasCache.ts` runtime tile cache olarak genislendi; LRU-benzeri memory eviction, IndexedDB tabanli optional disk persistence, persisted tile restore ve otomatik byte/entry budget enforcement ayni yol uzerinden calisiyor.
- 2026-04-16: `src/core/compositor.ts` artik preview composite sonucunu tile cache'e yaziyor ve sonraki preview isteklerinde tum canvas yerine tiled restore yolunu kullanabiliyor.
- 2026-04-16: Regression testleri memory eviction, persisted restore ve disk budget eviction akisini sahte canvas backend ile tekrar calistirilabilir hale getirdi.

## Riskler

- Tutarsiz tile sinir artefaktlari halen gorsel fixture setiyle genisletilmeli.
- IndexedDB davranisi tarayiciya gore degisebilir; mevcut uygulama hata durumunda sessizce memory-only yola geri doner.

## AI uygulama notlari

- Tile anahtari: katman surumu + transform hash

<!-- stable-id: performance-04-tile-cache -->
