# 03 Selection And Mask Pipeline

Oncelik: P0 -> P1

Amac:
Selection ve mask sistemini Photoshop benzeri derinlige tasimak.

Yapilacaklar:
- [ ] Layer seciminden bagimsiz pixel selection modeli
- [x] Marquee, lasso, wand secim mantigini gelistir
- [x] Add / subtract / intersect selection modlari
- [x] Quick mask modu
- [x] Select inverse / expand / contract / feather
- [ ] Select and mask benzeri refine altyapisi
- [x] Layer mask ile selection gecisi
- [x] Selection'dan yeni mask olusturma

Alt gorevler:
- [x] `sel-01`: Selection mode enum ve command set
- [x] `sel-02`: Selection preview overlay iyilestirmesi
- [x] `sel-03`: Quick mask document/view state
- [x] `sel-04`: Mask from selection / selection from mask
- [ ] `sel-05`: Refine pipeline iskeleti

Kabul kriteri:
- Selection sadece dikdortgen kutu olarak kalmamali
- Mask ile selection arasinda gecis yapilabilmeli
- Undo/redo selection state'i duzgun takip etmeli
