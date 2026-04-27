# 04 - Special Mechanics Spec

Bu belge, farklılaşma analizindeki mekanikleri ürün spesifikasyonuna çevirir.

## P0 Mekanikleri

### Trust Inspector

Amaç: Kullanıcıya aktif belgenin gerçek yetenek durumunu göstermek.

| Alan | İlk sürüm davranışı |
|---|---|
| Format | Native/snapshot/metadata-only/unsupported etiketi |
| Renk | sRGB/8-bit varsayımı ve baskı uyarısı |
| Export | PNG/JPEG/WebP/SVG wrapper açıklaması |
| Performans | Büyük canvas, çok layer, full recomposite riski |
| Gizlilik | Network yok/var, AI local/remote durumu |

Çıkış kriteri:

- Her açık belge için panelde en az format, renk, export ve performance riskleri görünür.
- UI copy hiçbir formatı olduğundan güçlü göstermemeli.

### Export Contract Builder

Amaç: Export'u tek dosya kaydetmekten çıkarıp doğrulanan teslim paketine çevirmek.

| İlk preset | Gerekenler |
|---|---|
| Social Square | 1080x1080 PNG/JPEG |
| YouTube Thumbnail | 1280x720 JPEG/PNG |
| Marketplace White Background | Beyaz zemin, JPEG, metadata strip |
| Transparent Asset | PNG/WebP alpha validation |

Çıkış kriteri:

- Export sonrası gerçek boyut, format, alpha ve tahmini dosya boyutu doğrulanır.
- Kullanıcıya "contract passed/failed" sonucu gösterilir.

### Visual Diff

Amaç: Revision'lar arasındaki görsel farkı görünür yapmak.

| Mod | Açıklama |
|---|---|
| Before/after slider | İki revision arasında sürgülü kıyas |
| Difference overlay | Değişen pikseller renkli vurgulanır |
| Layer change list | Değişen layer/operation listesi |

Çıkış kriteri:

- En az aktif revision ile önceki revision kıyaslanabilir.
- Büyük belgede preview LOD kullanılmalı.

## P1 Mekanikleri

### Recipe Workflows

Amaç: Sık işleri tek akışa çevirmek.

İlk reçeteler:

1. Marketplace Packshot
2. Creator Thumbnail
3. Social Resize Set
4. Privacy Redaction

Her reçete şu yapıda tanımlanır:

| Alan | Açıklama |
|---|---|
| Inputs | Kullanıcıdan istenecek kararlar |
| Steps | Çalışacak command listesi |
| Preview | Önizleme üretimi |
| Export | Hedef dosyalar |
| Rollback | Hata halinde geri alma |

### Guided Mask Lab

Amaç: Selection/mask akışını daha anlaşılır ve düzeltilebilir yapmak.

İlk kontroller:

- Mask density
- Feather
- Edge preview
- Add/subtract/intersect source list
- Quick cleanup actions

### Performance Honesty HUD

Amaç: Kullanıcıya neden yavaşladığını anlatmak.

İlk göstergeler:

- Last frame ms
- Preview LOD tier
- Composite path
- Estimated memory
- Slow operation warning

## P2 Mekanikleri

### Action Timeline

Delta history ve parametric operations geldikten sonra uygulanmalı.

İlk operasyon tipleri:

- Crop
- Resize
- Adjustment
- Mask edit
- Export contract

### Safe Experiment Branches

Revision branching altyapısı olgunlaşınca uygulanmalı.

İlk davranış:

- Branch from current revision
- Compare branch
- Promote branch
- Discard branch

## P3 Mekanikleri

### Local-First AI Slots

AI yalnız açık kullanıcı tercihiyle ve görünür runtime etiketiyle çalışır.

İlk slotlar:

- Background remove
- Smart crop
- Local inpaint adapter
- Denoise/upscale adapter

Kural: Remote AI entegrasyonu varsa varsayılan kapalı ve UI'da açıkça işaretli olmalı.
