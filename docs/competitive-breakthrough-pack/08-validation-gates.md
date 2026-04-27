# 08 - Validation Gates

## Temel Kural

Bu paketten çıkan her iş, yalnız "çalışıyor gibi görünüyor" kriteriyle tamamlanmaz. Her iş için test, build, lint ve kullanıcı davranışı kanıtı gerekir.

## Zorunlu Komutlar

| Komut | Ne zaman |
|---|---|
| `npm test` | Her kod değişikliğinde |
| `npm run build` | Her kod değişikliğinde |
| `npm run lint` | Her kod değişikliğinde |
| İlgili benchmark | Render/history/export performans işi varsa |

## Özellik Bazlı Gate'ler

| Özellik | Gate |
|---|---|
| Trust Inspector | Her format/capability etiketi testlenir |
| Export Contract Builder | Export sonrası boyut/format/alpha contract doğrulanır |
| Visual Diff | Aynı revision diff sıfır, farklı revision diff pozitif olmalı |
| Recipe Workflow | Her step rollback edilebilir veya açıkça irreversible olmalı |
| Guided Mask Lab | Mask alpha preview fixture ile doğrulanmalı |
| Performance HUD | Slow path uyarısı deterministik koşulda tetiklenmeli |
| Action Timeline | Parametric operation düzenlenince sonuç değişmeli |
| Local AI Slot | Network davranışı testle kilitlenmeli |

## Başarısızlıkta Davranış

| Hata | Davranış |
|---|---|
| Format capability bilinmiyor | "Unknown/unsupported" göster, destek iddia etme |
| Export contract fail | Dosyayı başarılı göstermeden kullanıcıya bildir |
| Recipe step fail | Rollback yap veya belgeyi güvenli state'te bırak |
| Diff render fail | Önceki frame'i koru, hata göster |
| Slow operation | Kullanıcıya iptal veya preview mod seçeneği ver |

## Release Gate

Bir sürüm "rekabet paketi ilerledi" diye işaretlenmeden önce:

- P0 işlerden en az biri tamamlanmış olmalı.
- Yeni test eklenmiş olmalı.
- README veya UI copy yeni davranışı doğru anlatmalı.
- Yanıltıcı Photoshop/PSD/professional iddiası eklenmemiş olmalı.
