# 09 - Implementation Backlog

Bu backlog, `start.md` üzerinden çalışmaya başlanınca uygulanacak sırayı verir.

## P0 - Hemen

### P0-01 Trust Inspector Temel Paneli

| Alan | Detay |
|---|---|
| Hedef | Kullanıcıya aktif belgenin format, renk, export ve performans sınırlarını göstermek |
| Bağımlılık | Document capability helper |
| Kod alanı | Store/view model, panel UI, status bar |
| Test | Capability labels, unsupported/metadata-only cases |
| Çıkış kriteri | PSD/TIFF metadata-only ve SVG raster-wrapper açık görünür |

### P0-02 Export Contract Builder MVP

| Alan | Detay |
|---|---|
| Hedef | Export sonrası dosyanın beklenen contract'a uyduğunu doğrulamak |
| Bağımlılık | Export validators |
| Kod alanı | Export core, menu/export UI |
| Test | PNG/JPEG/WebP/SVG contract cases |
| Çıkış kriteri | Kullanıcı passed/failed sonucu görür |

### P0-03 Visual Diff MVP

| Alan | Detay |
|---|---|
| Hedef | Aktif revision ile önceki revision arasındaki farkı göstermek |
| Bağımlılık | Composite preview renderer |
| Kod alanı | History panel, compositor helper |
| Test | Same revision zero diff, changed revision nonzero diff |
| Çıkış kriteri | Before/after slider veya diff overlay çalışır |

### P0-04 Performance Risk Classifier

| Alan | Detay |
|---|---|
| Hedef | İşlem öncesi veya sırasında yavaş path'i görünür yapmak |
| Bağımlılık | Existing performance metrics |
| Kod alanı | Canvas metrics, status bar, Trust Inspector |
| Test | Large canvas/layer count warning |
| Çıkış kriteri | Full-canvas operation riski kullanıcıya gösterilir |

## P1 - Ürün Farklılaşması

### P1-01 Recipe Workflow Runner

| Alan | Detay |
|---|---|
| Hedef | Reçete bazlı düzenleme altyapısı |
| İlk reçete | Social Resize Set |
| Test | Step order, rollback, export contract |
| Çıkış kriteri | Bir reçete baştan sona çalışır |

### P1-02 Marketplace Packshot Recipe

| Alan | Detay |
|---|---|
| Hedef | Ürün görselini beyaz zemin + doğru export'a hazırlamak |
| Test | Background/white flatten/export size |
| Çıkış kriteri | E-ticaret preset'i usable |

### P1-03 Guided Mask Lab MVP

| Alan | Detay |
|---|---|
| Hedef | Mask source, feather, density ve edge preview'i anlaşılır yapmak |
| Test | Mask alpha and preview fixtures |
| Çıkış kriteri | Kullanıcı mask edge'i panelden ayarlayabilir |

### P1-04 Privacy Redaction Recipe

| Alan | Detay |
|---|---|
| Hedef | Hassas görsellerde blur/redaction + metadata strip |
| Test | Redaction layer and metadata policy |
| Çıkış kriteri | Export contract gizlilik sonucunu gösterir |

## P2 - Profesyonel Temel

| İş | Bağımlılık |
|---|---|
| Delta history planı ve ilk command delta | P0 metrics |
| Action Timeline skeleton | Delta history |
| Safe Experiment Branches | Revision branching |
| Real PSD read subset design | Format model |
| Parametric adjustment graph | Engine refactor |

## P3 - Uzun Vadeli Rekabet

| İş | Bağımlılık |
|---|---|
| Local AI slot adapter runtime | Plugin/security boundary |
| ICC/16-bit internal model | Pixel buffer redesign |
| Native/GPU compositor prototype | Tile retained compositor |
| Community recipe/package format | Signing and sandbox |

## Durum Alanı

Başlangıç durumu:

- [x] P0-01 Trust Inspector Temel Paneli
- [x] P0-02 Export Contract Builder MVP
- [x] P0-03 Visual Diff MVP
- [x] P0-04 Performance Risk Classifier
- [ ] P1-01 Recipe Workflow Runner
- [ ] P1-02 Marketplace Packshot Recipe
- [ ] P1-03 Guided Mask Lab MVP
- [ ] P1-04 Privacy Redaction Recipe

## Tamamlanan Notları

- 2026-04-18: P0-01 Trust Inspector Temel Paneli tamamlandı.
  - Aktif belge için format, renk, export, performans ve gizlilik risklerini üreten `createTrustInspectorReport` helper'ı eklendi.
  - Sağ panel alanına `Trust` paneli eklendi ve workspace preset/fixture sırası güncellendi.
  - PSD/PSB/TIFF metadata shell, SVG raster wrapper, sRGB/RGBA varsayımı, CPU composite ve yerel/gizlilik durumları görünür hale getirildi.
  - `npm test`, `npm run build`, `npm run lint` başarılı.
- 2026-04-18: P0-02 Export Contract Builder MVP tamamlandı.
  - PNG/JPEG/WebP/AVIF/SVG için `validateExportContract` doğrulama modeli eklendi.
  - Export akışı artık kaydetme sonucu, uzantı, MIME type, payload boyutu, boyut contract'ı, metadata policy ve SVG raster-wrapper davranışını raporluyor.
  - Store son export contract raporunu ve kısa geçmişi saklıyor; StatusBar son contract sonucunu gösteriyor.
  - JPEG transparency flatten ve SVG embedded PNG wrapper davranışı contract testlerine alındı.
  - `npm test`, `npm run build`, `npm run lint` başarılı.
- 2026-04-18: P0-03 Visual Diff MVP tamamlandı.
  - Aktif revision ile önceki revision arasında snapshot tabanlı diff üreten `createVisualDiffReport` helper'ı eklendi.
  - Diff raporu layer ekleme/silme/değiştirme, değişen layer field'ları, canvas/selection değişimi, byte delta ve layer delta bilgilerini döndürüyor.
  - History paneline `Revision Diff` alanı ve `Compare` aksiyonu eklendi; StatusBar son diff durumunu gösteriyor.
  - MVP pixel heatmap üretmiyor; pahalı render yoluna girmeden güvenli revision özeti sağlıyor.
  - `npm test`, `npm run build`, `npm run lint` başarılı.
- 2026-04-18: P0-04 Performance Risk Classifier tamamlandı.
  - Canvas megapikseli, layer count, estimated memory, tile count, frame time, LOD ve CPU composite sinyallerini sınıflandıran `classifyPerformanceRisk` helper'ı eklendi.
  - Risk seviyeleri `ok`, `watch`, `high`, `critical` olarak standardize edildi ve score/reason listesi üretir hale getirildi.
  - Trust Inspector performans bölümüne genel risk özeti eklendi.
  - StatusBar son risk seviyesi ve score bilgisini gösteriyor.
  - Büyük canvas, yoğun layer stack, yüksek memory, quarter LOD ve uzun frame baskısı testlerle doğrulandı.
  - `npm test`, `npm run build`, `npm run lint` başarılı.
