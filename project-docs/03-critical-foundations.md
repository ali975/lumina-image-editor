# Critical Foundations

## P0 - Kredibilite Icin Zorunlu

### P0-01: Yaniltici Import Semantigini Duzelt
- Sorun: PSD/TIFF import akisi, gercek dokuman import gibi algilanabiliyor.
- Etki: Ilk 5 dakikada guven kaybi.
- Degisim:
  - UI metninde "metadata-only shell" acikligi zorunlu.
  - Import sonrasi kullaniciya kisitlar net bildirilmeli.
  - Acilan dokuman adinda metadata shell oldugu gorunmeli.
- Dogrulama:
  - Kullanici bu akisla layer/pixel import beklememeli.
  - Urun ici semantik ile gercek davranis birebir olmali.
- Durum: **Done (2026-03-29)**
- Kapanan is:
  - Menu etiketleri "Inspect ... Metadata (Shell, No Layers)" olarak aciklastirildi.
  - PSD/TIFF metadata shell import onayi eklendi.
  - Import sonrasi acik bilgilendirme mesaji eklendi.
  - Acilan dokuman adlari "metadata shell" suffix'i ile netlestirildi.
  - Status barda metadata-shell uyarisi gosterimi eklendi.
  - PSD/TIFF metadata import icin guvenli boyut siniri (dimension/pixel guard) eklendi.

### P0-02: History/State Maliyetini Dusur
- Sorun: snapshot clone yaklasimi buyuk belgede pahali.
- Etki: gecikme, RAM baskisi, stabilite riski.
- Degisim: diff/patch veya tile-delta temelli yaklasima gecis plani ve ilk adim.
- Dogrulama: buyuk belgede action latency ve bellek izi azalmasi.
- Durum: **Done (2026-03-29)**
- Kapanan is:
  - `EditorEngine.commitDocumentChange(...)` artik tum `EditorCoreState`'i `structuredClone` etmiyor; sadece hedef `CoreDocument` + `view` kopyalanip yeni revision bu dar kapsam uzerinden uretiliyor.
  - Revision commit yolunda ayni snapshot iki kez clone edilmek yerine calisma snapshot'i tek kez clone edilip `createRevisionFromSnapshot(...)` ile yeniden kullaniliyor.
  - `setHistoryIndex(...)`, `undo(...)` ve `redo(...)` artik butun editor state yerine sadece ilgili dokumani kopyalayarak revision pointer degistiriyor.
  - Bariz no-op history commitleri azaltildi: normalize edilmis transform ayniysa `updateLayerTransform(...)`, secili katmanlar zaten hedef durumda ise `setLayerVisibilityMany(...)` / `setLayerLockMany(...)`, gorunum ayniysa `updateLayerAppearance(...)` / `updateLayerAppearanceMany(...)`, maske ayarlari ayniysa `updateLayerMask(...)`, raster replacement zaten ayni flatten-state'teyse `replaceRasterLayerImageData(...)` history olusturmuyor.
  - Undo/redo semantigi korunarak snapshot-tabanli model aynen birakildi; daha ileri diff/tile-delta mimarisi sonraki faza tasindi.

### P0-03: Render Invalidation Temeli
- Sorun: full recomposite agir.
- Etki: paint/move/zoom akislari kırilgan hissedilir.
- Degisim: interaction ve idle render ayrimi + invalidation stratejisi.
- Dogrulama: etkileşim sirasinda tutarli frame suresi.
- Durum: **Done (2026-03-29)**
- Kapanan is:
  - Interaction modlarinda (`paint/retouch/move/resize/pan/gradient/draw`) preview pixel butcesi ayrildi; idle mod full kaliteyi korur.
  - Composite invalidation anahtari `JSON.stringify(interaction)` yerine interactiona-ozel ve piksel-grid'e yuvarlanmis imzaya indirildi; gereksiz churn azaltildi.
  - Compositor icin `invalidationKey` yolu eklendi; interaction render path'i agir layer-tree imzasi yerine hafif invalidation imzasiyla cache kontrolu yapar.
  - Mevcut davranis korunarak render kuyruğu + layer cache yapisi ile birlikte interaction aninda full recomposite baskisi dusuruldu.

### P0-04: Tek Komut Omurgasi
- Sorun: menu/toolbar/shortcut aksiyonlari dağinik.
- Etki: davranis farklari ve bakim maliyeti.
- Degisim: command registry ve merkezi dispatch.
- Dogrulama: ayni komut her giristen ayni sonucu verir.
- Durum: **Done (2026-03-29)**
- Kapanan is:
  - `src/core/commandRegistry.ts` ile merkezi komut yurutme katmani eklendi.
  - MenuBar icindeki ortak aksiyonlar (`undo/redo/save/select/zoom/help/close`) command registry uzerinden calisacak sekilde baglandi.
  - AppShell klavye kisayollari (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+A`, `Ctrl/Cmd+D`, `Ctrl/Cmd+Shift+I`, `Ctrl/Cmd+S`, `Ctrl/Cmd+/-/0`) ayni command registry'ye baglandi.
