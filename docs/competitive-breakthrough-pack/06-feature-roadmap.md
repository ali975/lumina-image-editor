# 06 - Feature Roadmap

## Faz 1 - Güven ve Şeffaflık

| Özellik | Öncelik | Dosya/alan etkisi | Test gereksinimi |
|---|---|---|---|
| Trust Inspector paneli | P0 | UI panel + document capability model | Format/color/perf labels |
| Export Contract Builder MVP | P0 | Export flow + validators | PNG/JPEG/WebP/SVG contract tests |
| Visual Diff MVP | P0 | History + compositor preview | Revision diff fixture |
| Performance HUD genişletme | P0 | Canvas metrics + UI | Slow path detection tests |

## Faz 2 - Kullanışlı Özel Workflow

| Özellik | Öncelik | Değer | Test |
|---|---|---|---|
| Marketplace Packshot recipe | P1 | E-ticaret kullanıcılarına hızlı değer | Recipe step + rollback |
| Creator Thumbnail recipe | P1 | İçerik üretici segmenti | Export size + text/layer checks |
| Social Resize Set | P1 | Çoklu platform export | Multi-export contract |
| Privacy Redaction | P1 | Gizlilik farklılaşması | Metadata strip + blur/redaction tests |
| Guided Mask Lab | P1 | Mask kalitesi ve öğrenilebilirlik | Mask alpha fixtures |

## Faz 3 - Profesyonelleşme

| Özellik | Öncelik | Bağımlılık |
|---|---|---|
| Action Timeline | P2 | Delta history |
| Safe Experiment Branches | P2 | Revision branching |
| Real PSD import subset | P2 | Parser + document model |
| Parametric filter graph | P2 | Adjustment graph |
| Plugin command recipes | P2 | Sandbox + command registry |

## Faz 4 - Uzun Vadeli Rekabet

| Özellik | Öncelik | Bağımlılık |
|---|---|---|
| Local inpaint/upscale slots | P3 | AI adapter runtime |
| ICC/16-bit workflow | P3 | Pixel buffer redesign |
| Native GPU compositor | P3 | WGPU/native engine |
| PSD roundtrip subset | P3 | Format engine |
| Marketplace/community recipe sharing | P3 | Plugin security and signing |

## Özellik Kabul Şablonu

Her yeni özellik için şu tablo doldurulmalı:

| Alan | Cevap |
|---|---|
| Kullanıcı problemi | |
| Rakiplerde durum | |
| Lumina farkı | |
| Teknik bağımlılık | |
| Veri kaybı riski | |
| Performans riski | |
| Format/renk riski | |
| Test planı | |
| Rollback planı | |
