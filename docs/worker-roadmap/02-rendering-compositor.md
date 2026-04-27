# 02 Rendering And Compositor

Oncelik: P0 -> P1

Amac:
Mock gorunumden cikip gercek compositor motoruna gecmek.

Bu paket en kritik teknik islerden biri.
Photoshop benzeri urunun cekirdegi burada.

Yapilacaklar:
- Gercek raster buffer yapisi
- Layer basina pixel buffer mutasyonu
- Gercek blend mode uygulamasi
- Group compositing
- Clip chain compositing
- Mask compositing
- Adjustment application sirasi
- Export'in scene mock yerine gercek composite sonucuna dayanmasi

Teknik parcala:
- `render-01`: Layer buffer modelini netlestir
- `render-02`: Composite sirasi ve pass mantigi kur
- `render-03`: Normal / Multiply / Screen / Overlay / Soft Light gercek uygula
- `render-04`: Group ve clipping chain pass'leri
- `render-05`: Renderer bridge arayuzu
- `render-06`: Export pipeline'i compositor sonucuna bagla

Bagimlilik:
- Mevcut `src/core/buffer.ts`
- Mevcut `src/core/renderer.ts`
- Mevcut scene modeli

Kabul kriteri:
- Blend mode sadece CSS taklidi olmamali
- Mask ve clipping compositor icinde islenmeli
- Export goruntusu canvas preview ile mantiken ayni olmali

