# 02 - Problem Map

Bu belge, rakip analizindeki sorunları uygulanabilir karar haritasına çevirir.

## Ana Sorunlar

| Sorun | Etki | Kök neden | Çözüm yönü |
|---|---|---|---|
| Photoshop rakibi iddiası gerçekçi değil | Güven kaybı | Format, renk, perf, non-destructive eksik | Pozisyonu değiştir |
| PSD/TIFF metadata-only | Profesyonel workflow blokajı | Parser sadece metadata okuyor | Trust Inspector + uzun vadeli gerçek parser |
| CPU/main-thread compositor | Büyük dosyada jank | Canvas 2D ve full-canvas render | Tile/worker/native engine |
| Snapshot history | RAM ve undo yavaşlığı | Full snapshot clone | Delta history |
| Renk yönetimi zayıf | Fotoğraf/print için blokaj | sRGB/8-bit varsayımı | ICC/16-bit roadmap |
| Non-destructive sınırlı | Modern editor algısı zayıf | Parametric graph yok | Adjustment/filter graph |
| UI güveni sınırlı | Kullanıcı neyin gerçek olduğunu bilemez | Özellik copy'si ile runtime farkı | Trust Inspector |

## Sorun Öncelikleri

| Öncelik | Sorun | Neden şimdi |
|---|---|---|
| P0 | Format ve yetenek sınırlarının görünür olması | Mevcut ürün iddiasını dürüst yapar |
| P0 | History/compositor maliyetinin azaltılması | Yeni özellikler eklenince patlamayı önler |
| P0 | Export contract | Kullanıcıya hemen değer verir |
| P1 | Guided mask ve visual diff | Ürün farklılaşması sağlar |
| P1 | Recipe workflows | Kullanıcı segmentini netleştirir |
| P2 | Delta action timeline | Gerçek non-destructive değer üretir |
| P2 | Real PSD subset | Profesyonel güven için zorunlu |
| P3 | Local AI slots | Temel sağlamlaşınca rekabet etkisi yaratır |

## Karar Kuralı

Yeni özellik şu üç sorudan geçmeden uygulanmaz:

1. Kullanıcıya bugün net değer veriyor mu?
2. Ürünün mevcut teknik sınırlarını saklıyor mu, yoksa açıklıyor mu?
3. History/render/format borcunu büyütüyor mu?

Üçüncü sorunun cevabı "evet" ise özellik P0/P1'e alınmaz.
