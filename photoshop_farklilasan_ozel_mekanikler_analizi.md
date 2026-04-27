# Lumina Farklılaşma ve Özel Mekanikler Analizi

Kaynak kapsamı: Bu belge, mevcut rakip analizinden çıkan gerçeklere dayanır ve Photoshop'u birebir kopyalamak yerine Lumina'nın hangi özgün, kullanışlı ve savunulabilir mekaniklerle ayrışabileceğini tanımlar.

## 1. Ana Hüküm

Lumina'nın Photoshop'u doğrudan özellik listesiyle yakalaması gerçekçi değil. Daha güçlü strateji şudur: Photoshop, Affinity, GIMP, Krita ve Photopea'nın zayıf kaldığı kullanıcı acılarına saldırmak.

En iyi farklılaşma alanları:

| Alan | Neden güçlü | Rakiplerdeki açık |
|---|---|---|
| Yerel ve mahrem çalışma | Kullanıcı dosyaları buluta gitmeden kalır | Photoshop AI/cloud algısı ve abonelik bağımlılığı |
| Dürüst format ve işlem açıklığı | Kullanıcı neyin gerçek, neyin sınırlı olduğunu bilir | Alternatiflerde bazen format desteği belirsizdir |
| Görsel edit geçmişinin anlaşılır olması | Profesyonel olmayan kullanıcı bile ne yaptığını geri izleyebilir | Photoshop history güçlü ama öğretici/denetlenebilir değil |
| Non-destructive işlemlerin görünür graph yapısı | Kullanıcı işlem zincirini düzenleyebilir | Photoshop güçlü ama karmaşık; GIMP/Krita teknik hissettirebilir |
| Hızlı üretim reçeteleri | Sosyal medya, thumbnail, e-ticaret, batch işlerinde vakit kazandırır | Photoshop genel amaçlıdır, workflow'u kullanıcı kurar |
| Yerel otomasyon ve makrolar | Tekrarlı işleri sadeleştirir | Photoshop scripting güçlü ama geliştirici odaklıdır |
| Güvenli açık kaynak eklenti sistemi | Topluluk büyümesini sağlar | Eklenti güvenliği ve kalite kontrolü çoğu araçta zayıf algılanır |

Lumina'nın savunulabilir pozisyonu: **"Photoshop'u birebir taklit eden ucuz klon" değil; yerel, şeffaf, akış odaklı ve otomasyon dostu modern raster editörü.**

## 2. Rakiplerden Farklı Olabilecek Özel Mekanikler

### 2.1 Action Timeline

Photoshop history paneli güçlüdür ama kullanıcıya işlem zincirinin mantığını görsel olarak anlatmaz. Lumina, her dokümanda düzenlenebilir bir işlem zaman çizgisi sunabilir.

| Özellik | Açıklama | Değer |
|---|---|---|
| İşlem kartları | Crop, adjustment, mask, brush, export gibi adımlar kart olarak görünür | Kullanıcı ne yaptığını anlar |
| Geriye dönük düzenleme | Uygun işlemler sonradan parametrelenebilir | Non-destructive çalışma güçlenir |
| Hata noktası bulma | Bir görselin nerede bozulduğu kolay bulunur | Profesyonel güven artar |
| Reçeteye dönüştürme | Bir timeline başka görsellere uygulanabilir | Batch üretim sağlar |

Risk: Bu mekanik delta history ve parametric operation model olmadan doğru çalışmaz. Önce history/compositor temeli güçlenmeli.

### 2.2 Recipe Workflows

Kullanıcı "YouTube thumbnail hazırla", "ürün fotoğrafını pazar yeri standardına getir", "arka planı kaldır ve beyaz zemin ekle" gibi hazır iş akışları seçer.

| Reçete | Adımlar | Hedef kullanıcı |
|---|---|---|
| Marketplace Packshot | Background remove, shadow, white background, crop, export sizes | E-ticaret satıcısı |
| Creator Thumbnail | Subject pop, outline, text blocks, export templates | İçerik üretici |
| Social Resize Set | 1 görselden çoklu oran ve platform export | Sosyal medya çalışanı |
| Privacy Redaction | Face/text detection placeholder, blur boxes, metadata strip | Gazeteci, hukuk, destek ekipleri |
| Before/After Export | Split view, watermark, version export | Fotoğrafçı, retoucher |

Farklılaşma gücü yüksek; Photoshop bunu yapabilir ama varsayılan ürün deneyimi olarak sunmaz.

### 2.3 Trust Inspector

Her dosya ve export için "bu dosyada ne gerçek, ne sınırlı, ne riskli" paneli.

| Kontrol | Örnek uyarı |
|---|---|
| Format gerçekliği | "PSD yalnız metadata olarak okundu; layer pikselleri import edilmedi." |
| Renk profili | "Bu belge sRGB 8-bit çalışıyor; baskı için uygun değil." |
| Export riski | "SVG export raster wrapper üretir, düzenlenebilir vektör değildir." |
| Büyük belge riski | "Bu işlem full-canvas recomposite tetikleyecek." |
| AI/gizlilik | "Bu işlem yerel çalışıyor / dış servise gönderim yok." |

Bu, Lumina'nın dürüstlük avantajını ürün mekanizmasına dönüştürür.

### 2.4 Local-First AI Slots

Lumina, cloud AI iddiasıyla Photoshop'a saldırmamalı. Daha doğru çizgi: opsiyonel, yerel veya kullanıcı tarafından açıkça seçilen model slotları.

| Slot | İşlev | İlk sürüm gerçekçi mi? |
|---|---|---|
| Background remove | Basit foreground mask üretimi | Evet |
| Smart crop | Kompozisyon önerisi | Evet |
| Batch alt text | Yerel veya opt-in model | Orta |
| Inpaint | Model entegrasyonu gerekir | Zor |
| Denoise/upscale | Yerel model veya harici binary | Zor |

Kural: AI hiçbir zaman sessizce network kullanmamalı. Kullanıcı hangi modelin nerede çalıştığını görmeli.

### 2.5 Visual Diff and Version Compare

Profesyonel düzenlemede "ne değişti?" sorusu önemlidir. Lumina bunu ürünün merkezine alabilir.

| Mekanik | Açıklama |
|---|---|
| Before/after slider | İki revision arasında sürgülü karşılaştırma |
| Difference heatmap | Değişen pikselleri vurgulama |
| Layer diff | Hangi layer/adjustment değiştiğini gösterme |
| Export diff | Export öncesi kalite/renk/fark kontrolü |

Bu özellik Photoshop'ta yapılabilir ama Lumina bunu daha ulaşılabilir hale getirebilir.

### 2.6 Safe Experiment Sandboxes

Kullanıcı ana belgeyi bozmadan deneme dalları açar.

| Özellik | Açıklama |
|---|---|
| Branch from revision | Mevcut dokümandan deneme dalı |
| Compare branches | İki farklı düzenleme yönünü görsel kıyaslama |
| Merge selected layers | Sadece seçilen sonucu ana belgeye alma |
| Discard branch | Risk almadan temizleme |

Bu, profesyonel olmayan kullanıcıya güven verir; profesyonel kullanıcıya da hızlı iterasyon sağlar.

### 2.7 Performance Honesty HUD

Lumina, performans zayıfsa bunu saklamak yerine kullanıcıya açıklayabilir.

| Gösterge | Kullanıcı değeri |
|---|---|
| Composite path | CPU/GPU/preview path görünür |
| Estimated memory | Büyük dosya riski anlaşılır |
| Slow operation warning | Kullanıcı bekleme sebebini bilir |
| Preview vs final quality | Hızlı preview ile final render ayrımı netleşir |

Bu mekanik tek başına rekabet avantajı değildir; ama güveni artırır.

### 2.8 Guided Mask Lab

Selection ve mask Photoshop'ta güçlü ama karmaşıktır. Lumina daha öğretici bir maske laboratuvarı sunabilir.

| Mod | Açıklama |
|---|---|
| Edge preview | Mask edge alpha ve feather gerçek zamanlı görünür |
| Mask sources | Selection, brush, vector, AI mask kaynakları ayrı listelenir |
| Combine model | Add/subtract/intersect kullanıcıya açık gösterilir |
| Repair tools | Pinholes, edge halos, fringe cleanup için hızlı kontroller |

Bu, Lumina'nın gerçek mask kalitesi yükseltilirse güçlü bir niş olabilir.

### 2.9 Export Contract Builder

Export yalnız "PNG kaydet" değil, teslim sözleşmesi olarak ele alınır.

| Sözleşme | Örnek |
|---|---|
| Platform presets | Instagram, YouTube, Etsy, Shopify, print proof |
| Color/metadata rules | Profile embed/strip, EXIF remove |
| Size ladder | Aynı görselden 1x/2x/3x export |
| Naming rules | Dosya adlandırma otomasyonu |
| Validation | Export sonrası boyut/format/alpha kontrolü |

Bu özellik içerik üretici ve küçük işletme segmentinde Photoshop'tan daha kullanışlı olabilir.

## 3. Stratejik Öncelik

| Öncelik | Mekanik | Neden |
|---|---|---|
| P0 | Trust Inspector | Mevcut zayıflığı avantaja çevirir |
| P0 | Export Contract Builder | Hafif kullanıcıya hemen değer verir |
| P0 | Visual Diff | History ve güven algısını güçlendirir |
| P1 | Recipe Workflows | Photoshop'tan farklı ürün hissi verir |
| P1 | Guided Mask Lab | Seçim/mask kalitesini ürünleştirir |
| P1 | Performance Honesty HUD | Büyük mimari geçişe kadar güven sağlar |
| P2 | Action Timeline | Delta history sonrası çok güçlü olur |
| P2 | Safe Experiment Branches | Revision model olgunlaşınca eklenmeli |
| P3 | Local-First AI Slots | Temel motor güvenilir olmadan ana iddia yapılmamalı |

## 4. Bu Mekaniklerin Bağımlılıkları

| Mekanik | Gerekli temel |
|---|---|
| Action Timeline | Delta history, parametric operations, stable command registry |
| Recipe Workflows | Command registry, batch engine, export contracts |
| Trust Inspector | Format capability matrix, color pipeline metadata, performance metrics |
| Visual Diff | Revision snapshots, pixel diff renderer, preview pipeline |
| Safe Branches | Multi-document/revision model, memory budget |
| Guided Mask Lab | Selection/mask alpha engine, edge preview compositor |
| Export Builder | Export policy, format validators, metadata controls |
| Local AI Slots | Privacy policy, plugin sandbox, model runtime boundary |

## 5. Farklılaşma İçin Net Ürün Cümlesi

Lumina'nın farklılaşma cümlesi şu olmalı:

**"Lumina, yaratıcı dosyalarını yerelde tutan, her işlemi açıklayan, düzenleme geçmişini anlaşılır hale getiren ve tekrar eden görsel işlerini reçeteye dönüştüren açık kaynak raster editörüdür."**

Bu cümle Photoshop'u yenmeye değil, Photoshop'un ağır ve karmaşık kaldığı alanlarda daha iyi bir deneyim vermeye odaklanır.
