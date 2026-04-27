---
status: completed
priority: P0
depends_on: [parity/01-parity-matrix-methodology.md]
last_updated: 2026-04-17
---

# Araclar temel katalogu

## Amac

Move, crop, heal, clone, gradient vb. icin taban cizgisi, kisa yol kapsami ve kullaniciya gosterilen destek durumu tek runtime kaynagindan yonetilir.

## Gorevler

- [x] Arac listesi ve Photoshop karsiligi
- [x] Varsayilan kisayol haritasi, runtime destek kapsamina bagli
- [x] Eksik arac icin UI mesaji
- [x] Mevcut araclarin gercek runtime davranisi ile parity/baseline katalog eslesmesi

## Runtime sozlesmesi

- `src/core/toolBaselineCatalog.ts` her `ToolId` icin label, Photoshop karsiligi, default shortcut, runtime support status, parity status, kullanici mesaji ve engine kanitlarini tutar.
- Toolbar, shortcut overlay, keyboard handler, StatusBar, MenuBar ve store-level tool selection guard ayni katalogu kullanir.
- Katalog `validateToolBaselineCatalog()` ile tekrar calistirilabilir sekilde dogrulanir: her `ToolId` kapsanir, desteklenmeyen araclar shortcut alamaz, duplicate shortcut reddedilir, unsupported mesaj zorunludur.

## Mevcut kapsam

- Runtime'a bagli araclar: move, marquee, lasso, wand, crop, eyedropper, healing, brush, pencil, clone, historyBrush, eraser, gradient, blur, dodge, pen, text, rectangle, hand, zoom.
- Eyedropper mevcut preview-canvas sampling yoluyla foreground rengi, Alt ile background rengi gunceller; Photoshop renk sampling parity'si tam degil, ancak runtime destegi vardir.
- Eksik Photoshop-benzeri arac mesajlari ayri katalogda tutulur: smudge, burn ve sponge icin desteklenmedigi acikca belirtilir.
- Kisa yollar katalogdan uretilir. `B` brush, `Shift+B` pencil, `G` gradient, `I` eyedropper, `V/M/L/W/C/J/S/Y/E/R/O/P/T/U/H/Z` mevcut runtime araclarini secer.

## Kabul kriterleri

- Her arac icin parity durumu isaretlendi.
- Dokumantasyon ve uygulama ici yardim senkron.
- Unsupported araclar yanlis Photoshop parity algisi yaratmadan tooltip/status/error/menu bilgisi ile aciklandi.
- Regression testi UI/store/runtime baglantilarini ve shortcut kapsamlarini enforce eder.

## Riskler

- Eyedropper preview composite uzerinden ornekler; renk yonetimli kaynak pixel sampling ve coklu ornekleme halen gelecek is olarak kalir.
- Tool parity status'lari Photoshop esdegerligi degil, mevcut runtime davranisinin durust envanteridir.

## AI uygulama notlari

- Davranisi kopyala; marka / ikon kopyalama degil.
- Yeni arac destegi eklendiginde once `TOOL_BASELINE_CATALOG`, sonra runtime ve test kaniti guncellenmelidir.

<!-- stable-id: parity-02-tools-catalog -->
