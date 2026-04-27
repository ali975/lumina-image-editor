# 05 - Core Engine Rebuild Roadmap

## Neden Gerekli?

Rakip analizinin ana sonucu: mevcut engine Photoshop sınıfı iş yükünü taşımaz. Yeni özel mekanikler bile history, render ve format temelini güçlendirmeden kalıcı değer üretemez.

## P0 Engine İşleri

| İş | Neden | Çıkış kriteri |
|---|---|---|
| Document capability model | Trust Inspector ve export doğruluğu için | Her document format/color/perf capability taşır |
| Render risk classifier | Performance HUD için | İşlem öncesi full-canvas/slow-path tahmini yapılır |
| History cost telemetry | Visual diff ve timeline için | Revision memory ve clone maliyeti ölçülür |
| Command result metadata | Recipes ve Action Timeline için | Her command etkilediği layer/bounds/capability bilgisini döner |
| Export validation layer | Export Contract Builder için | Export sonrası dosya contract doğrulanır |

## P1 Engine İşleri

| İş | Neden | Çıkış kriteri |
|---|---|---|
| Dirty bounds propagation | Render maliyetini azaltır | Her edit affected bounds üretir |
| Preview/final render ayrımı | Büyük belgede UI akıcılığı | Interaction preview kalitesi açıkça ayrılır |
| Pixel diff renderer | Visual Diff için | İki revision preview farkı üretilebilir |
| Recipe command runner | Workflow reçeteleri için | Step bazlı rollback ve progress vardır |
| Mask source model | Guided Mask Lab için | Mask kaynakları ayrı ayrı görünür ve düzenlenir |

## P2 Engine İşleri

| İş | Neden | Çıkış kriteri |
|---|---|---|
| Delta history | Action Timeline ve large docs | Full snapshot yerine command/delta saklanır |
| Tile-retained compositor | Büyük belgeler | Sadece dirty tile recompute edilir |
| Worker/OffscreenCanvas path | UI jank azaltma | Composite ana thread dışına taşınır |
| Parametric adjustment graph | Non-destructive temel | Adjustment'lar düzenlenebilir node olarak çalışır |
| Real PSD read subset | Profesyonel giriş kapısı | RGB 8-bit flattened + basit layer subset gerçek import edilir |

## P3 Engine İşleri

| İş | Neden | Çıkış kriteri |
|---|---|---|
| ICC/16-bit pipeline | Fotoğraf/print | En az 16-bit internal buffer ve ICC awareness |
| Native/WGPU compositor | Photoshop/Affinity sınıfına yaklaşma | GPU compositing stable path |
| Plugin sandbox runtime | Ekosistem | Capabilities ve izin modeliyle plugin çalışır |
| Local AI adapter runtime | Farklılaşma | AI slotları güvenli ve izole çalışır |

## Kabul Edilmeyecek Kısayollar

- PSD/TIFF için metadata-only davranışı "destek" diye pazarlamak.
- AI özelliği ekleyip network davranışını gizlemek.
- Yeni recipe ekleyip rollback/history desteğini düşünmemek.
- Büyük canvas uyarısı göstermeden full-canvas işlem başlatmak.
- Export sonucunu doğrulamadan başarılı göstermek.
