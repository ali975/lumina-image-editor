# 07 - UX Workflow Roadmap

## UX İlkesi

Lumina'nın UX avantajı "daha çok buton" değil, daha az belirsizlik olmalı. Kullanıcı her aşamada şunu bilmelidir:

- Ne üzerinde çalışıyorum?
- Bu işlem belgeyi nasıl değiştirecek?
- Bu işlem geri alınabilir mi?
- Export sonucu gerçekten istediğim contract'a uyuyor mu?
- Dosyam dışarı çıkıyor mu?

## P0 UX İşleri

| İş | Açıklama | Çıkış kriteri |
|---|---|---|
| Trust Inspector entry point | Status bar veya sağ panelden açılır | Her belge için görünür |
| Capability badges | Format/color/perf/AI durumunu kısa etiketlerle gösterir | Yanıltıcı label yok |
| Export contract result screen | Export sonrası passed/failed sonucu | Kullanıcı doğrulama görür |
| Slow operation prompt | Büyük işlem öncesi uyarı | İptal/preview/final seçenekleri |

## P1 UX İşleri

| İş | Açıklama | Çıkış kriteri |
|---|---|---|
| Recipe launcher | Başlangıç ekranı veya command palette üzerinden | En az 4 reçete |
| Recipe step preview | Her adım önizlenir | Kullanıcı geri dönebilir |
| Guided Mask Lab panel | Mask kaynakları ve edge preview | Mask ayarları anlaşılır |
| Visual diff view | Before/after slider ve heatmap | Revision kıyaslanır |

## P2 UX İşleri

| İş | Açıklama |
|---|---|
| Action Timeline panel | Düzenleme adımları kartlar olarak görünür |
| Branch compare workspace | Deneme dalları yan yana kıyaslanır |
| Command palette | Araçlar, reçeteler, export contract hızlı çağrılır |
| Workspace presets | Creator, commerce, privacy, retouch presetleri |

## UX Copy Kuralları

| Yanlış | Doğru |
|---|---|
| PSD import | PSD metadata inspection |
| SVG export | Raster image wrapped in SVG |
| AI remove | Local/remote background removal, model açıkça belirtilir |
| Professional color | sRGB 8-bit unless profile pipeline exists |
| Smart object | Smart object placeholder unless editable embedded content exists |

## Günlük Kullanım Akışı

Hedef akış:

1. Kullanıcı dosyayı açar.
2. Trust Inspector riskleri gösterir.
3. Kullanıcı reçete veya manuel edit seçer.
4. Her kritik işlem preview/final ayrımıyla çalışır.
5. Visual Diff ile önce/sonra kontrol edilir.
6. Export Contract Builder teslim çıktısını üretir.
7. Export sonrası doğrulama sonucu gösterilir.
