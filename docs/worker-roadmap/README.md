# Worker Roadmap

Bu klasor, Photoshop sinifi bir urune giden kalan isi parca parca islemek icin hazirlandi.
Her dosya tek bir buyuk is paketi gibi dusunulmeli.

Calisma sirasi:
1. [00-current-state.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\00-current-state.md)
2. [01-alpha-track.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\01-alpha-track.md)
3. [02-rendering-compositor.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\02-rendering-compositor.md)
4. [03-selection-mask-pipeline.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\03-selection-mask-pipeline.md)
5. [04-tools-paint-retouch.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\04-tools-paint-retouch.md)
6. [05-text-vector-shape.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\05-text-vector-shape.md)
7. [06-adjustments-effects-color.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\06-adjustments-effects-color.md)
8. [07-file-io-format-compat.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\07-file-io-format-compat.md)
9. [08-performance-native-windows.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\08-performance-native-windows.md)
10. [09-ecosystem-automation-ai.md](C:\Users\Ali\Documents\photoshop alternative\docs\worker-roadmap\09-ecosystem-automation-ai.md)

Oncelik mantigi:
- `P0`: Alpha urun icin gerekli.
- `P1`: Ciddi profesyonel kullanim icin gerekli.
- `P2`: Photoshop parity ve ekosistem icin gerekli.

Genel kurallar:
- Mevcut calisan ozellikleri bozma.
- Her is paketi sonunda `npm run build` ve `npm run lint` calistir.
- UI shell ile core engine ayrimini koru.
- Mock davranisi gercek motora cevirmeden once mevcut UX akisini koru.
- Ilk hedef: guclu bir alpha.
- Ikinci hedef: gercek compositor ve profesyonel belge motoru.

Bu dosyalarin amaci:
- Isi bir kisiye veya birden fazla isciye bolmek
- Bagimliliklari netlestirmek
- Ne yapilacagini soyut degil, uygulanabilir sekilde tanimlamak

