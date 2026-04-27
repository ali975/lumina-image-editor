# 04 Tools Paint Retouch

Oncelik: P1

Amac:
Boyama ve rothus araclarini ciddi kullanim seviyesine getirmek.

Yapilacaklar:
- [x] Brush engine gelistirme
- [x] Hardness ve spacing etkisini gercek pixel level uygulama
- [x] Eraser'i gercek alpha silme olarak isletme
- [x] Clone stamp altyapisi
- [x] Healing / spot healing temeli
- [x] Gradient tool
- [x] Blur / dodge / burn temelleri
- [x] History brush omurgasi

Alt gorevler:
- [x] `tool-01`: Brush dab / interpolation sistemi
- [x] `tool-02`: Eraser alpha behavior
- [x] `tool-03`: Clone source mantigi
- [x] `tool-04`: Healing icin local sample-pass
- [x] `tool-05`: Gradient fill engine

Kabul kriteri:
- Tool sonucu sadece gorsel taklit degil gercek belge verisini degistirmeli
- Brush / eraser / gradient history ile uyumlu olmali

2026-03-29 notu:
- Live pointer update yolu tam state clone yerine session mutation ile hafifletildi.
- Brush / eraser sampling cursor-true interpolasyon ile degistirildi; stroke artik smoothing kaynakli geriden gelme yerine imleci takip ediyor.
- Yeni bos belgede aktif raster layer tum canvas boyutunda aciliyor; paint/erase hedefleme demo-layer transform'lerine bagli kalmiyor.
- Pointer mapping stage surface `getBoundingClientRect()` uzerinden tek belge koordinat yoluna sabitlendi; zoom/pan altinda brush ve eraser offset sapmasi azaltildi.
- Paint / retouch interaction path'i array copy yerine push-temelli guncellemeye tasindi; uzun stroke sirasinda gecikme ve GC baskisi dusuruldu.
