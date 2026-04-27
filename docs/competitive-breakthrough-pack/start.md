# Start Here - Lumina Competitive Breakthrough Pack

Bu klasör, iki ana kaynaktan türetilmiş uygulama paketidir:

1. `../../photoshop_rakip_analiz_raporu.md`
2. `../../photoshop_farklilasan_ozel_mekanikler_analizi.md`

Eski proje `.md` belgeleri bu paketin kaynağı değildir. Bu klasördeki her belge bu iki dosyanın sonuçlarını uygulanabilir işlere böler.

## Bu Dosyadan Başla Komutu

Kullanıcı "bu md'den başla" dediğinde yapılacak iş:

1. Önce bu `start.md` dosyasını oku.
2. Sonra aşağıdaki sırayla tüm `.md` dosyalarını oku.
3. Her belgedeki P0/P1/P2 ayrımını koru.
4. Kod yazmadan önce uygulanacak adımı `implementation-backlog.md` içinden seç.
5. Her uygulama adımında önce mevcut kaynak kodu incele.
6. Değişiklik yaptıktan sonra en az `npm test`, `npm run build`, `npm run lint` çalıştır.
7. Tamamlanan işi ilgili `.md` dosyasındaki durum alanına işle.
8. Yeni özellik eklerken önce güven, format doğruluğu, performans ve veri kaybı riskini kontrol et.

## Okuma Sırası

| Sıra | Dosya | Amaç |
|---:|---|---|
| 1 | `01-product-position.md` | Ürünün yeni hedef pozisyonu |
| 2 | `02-problem-map.md` | Mevcut sorunların karar haritası |
| 3 | `03-differentiation-strategy.md` | Photoshop ve alternatiflerinden ayrışma stratejisi |
| 4 | `04-special-mechanics-spec.md` | Özel mekaniklerin ürün spesifikasyonu |
| 5 | `05-core-engine-rebuild-roadmap.md` | Rakip olmayı engelleyen motor eksikleri |
| 6 | `06-feature-roadmap.md` | Yeni özelliklerin önceliklendirilmiş yolu |
| 7 | `07-ux-workflow-roadmap.md` | Kullanıcı deneyimi ve profesyonel akış |
| 8 | `08-validation-gates.md` | Test, benchmark ve kabul kriterleri |
| 9 | `09-implementation-backlog.md` | Uygulanacak iş listesi |

## Ana Kural

Photoshop'u birebir kopyalama. Önce Lumina'yı güvenilir yap, sonra farklılaştır. Yeni özellik, temel güveni bozuyorsa ertelenir.

## Çalışma Modu

Her iş parçası şu formatla ele alınır:

| Alan | Zorunlu cevap |
|---|---|
| Hedef | Kullanıcıya ne değer verecek? |
| Bağımlılık | Hangi altyapıya ihtiyaç var? |
| Risk | Veri kaybı, performans, yanlış format iddiası var mı? |
| Kod alanı | Hangi dosyalar etkilenir? |
| Test | Hangi test/benchmark gerekir? |
| Çıkış kriteri | Ne olunca tamam sayılır? |

## İlk Uygulanacak İş

Başlangıç için önerilen ilk iş: `09-implementation-backlog.md` içindeki **P0-01 Trust Inspector temel paneli**.

Neden: Mevcut ürünün en büyük zayıflığı olan "format ve yetenek sınırı" sorununu avantaja çevirir, motoru yıkmadan kullanıcı güvenini artırır.
