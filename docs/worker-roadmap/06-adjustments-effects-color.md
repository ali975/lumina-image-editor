# 06 Adjustments Effects Color

Oncelik: P1

Amac:
Adjustment, effect ve color tarafini gercek urun seviyesine cikarmak.

Yapilacaklar:
- [x] Levels
- [x] Curves
- [x] Hue/Saturation
- [x] Vibrance
- [x] Brightness/Contrast
- [x] Layer effects: shadow, glow, stroke, bevel icin zemin
- [x] Non-destructive application zinciri
- [x] Color sampling ve eyedropper iyilestirmesi
- [x] LUT / filter mantigi icin temel arayuz

Alt gorevler:
- [x] `adj-01`: Adjustment node evaluation
- [ ] `adj-02`: Per-layer vs global composite ayrimi
- [x] `fx-01`: Layer styles veri modeli
- [x] `fx-02`: First effect implementation
- [x] `color-01`: Better color pipeline hooks

Kabul kriteri:
- Adjustment layer sonucu sadece CSS filter olmamali
- Effect'ler export'a da yansimaya baslamali

2026-03-29 notu:
- Sag Color panel statik gorunus yerine foreground/background hedefli gercek etkileşimli renk alani + hue slider + swatch yuzeyi olarak yenilendi.
- Eyedropper sampling preview-scale aware hale getirildi; downscaled composite preview'da renk ornekleme artik yanlis pikselden donmuyor.
- Magic Wand gorunen composite renklerine dayali contiguous secim uretmeye basladi; rectangle marquee fallback'inden ayrildi.
