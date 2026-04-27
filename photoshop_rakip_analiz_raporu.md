# Lumina Photoshop Rakip Analizi

Tarih: 2026-04-18  
İncelenen proje: `C:\Users\Ali\Documents\photoshop alternative`  
Kısa hüküm: **Tam Photoshop rakibi değil. Bu haliyle yarı profesyonel aday bile değil; iyi belgelenmiş, dürüst sınırları olan bir alpha/prototip. Dar kapsamda yerel, hafif raster düzenleme aracı olabilir. Photoshop'a gerçek rakip olması için motor, dosya uyumluluğu, renk yönetimi, non-destructive workflow ve performans mimarisi yeniden tasarlanmalı.**

## 1. Yönetici Özeti

Lumina'nın en değerli tarafı Photoshop'a rakip olduğunu iddia etmesi değil, kendi sınırlarını saklamaması. README açık: yazılım alpha; gerçek canvas, layers, history, selections, masks, text ve export akışları var, fakat tam Photoshop sınıfı bir alternatif değil. PSD import metadata-only, TIFF import metadata-only, SVG export ise gerçek vektör export değil, raster composite'in SVG içine sarılması. Bu, ürün güveni açısından doğru ama rekabet iddiası açısından ağır bir eksik.

Teknik olarak proje React + Zustand + Tauri üstünde çalışıyor. Native taraf şimdilik esasen shell, dialog/fs/opener pluginleri ve panic log hook'undan ibaret. Görüntü motoru büyük ölçüde browser canvas 2D, main-thread compositing, snapshot history ve JSON/structuredClone merkezli. WebGL tarafı daha çok brush preview/parity seviyesinde; tam belge compositor GPU pipeline'ı yok. Bu mimari küçük/orta belgede çalışabilir, fakat büyük canvas, çok katman, profesyonel retouch, 16/32-bit renk, CMYK/LAB, RAW, PSD roundtrip, smart object/filter parity gibi Photoshop beklentilerini taşımaz.

Doğrulama sonucu olumlu ama kapsam sınırlı: `npm test` 70/70 geçti, `npm run build` geçti, `npm run lint` geçti. Build çıktısı 587.88 kB ana JS chunk uyarısı verdi. Bu sonuçlar projenin derlenebilir ve bazı politikalarının test edilebilir olduğunu kanıtlar; profesyonel editör kalitesini kanıtlamaz.

## 2. Ürün Seviyesi Değerlendirmesi

| Kriter | Değerlendirme |
|---|---|
| Bugünkü seviye | **Alpha / ciddi prototip**. Heves projesinden daha organize, fakat profesyonel araçtan uzak. |
| En uygun kullanıcı | Hobi kullanıcısı, küçük sosyal medya görselleri, yerel-first hafif düzenleme isteyen teknik kullanıcı. |
| Uygun olmayan kullanıcı | Fotoğrafçı, prepress, ajans/stüdyo, PSD teslim alan ekip, concept/matte painter, UI/UX üretim pipeline'ı. |
| Ana güç | Dürüst sınır beyanı, test/policy altyapısı, temel UI ve layer kavramlarının varlığı. |
| Ana zayıflık | Runtime engine Photoshop standardından çok geride: format, renk, non-destructive derinlik, performans ve profesyonel güven eksik. |
| "Neden var?" netliği | Kısmen net: local-first, dürüst açık kaynak raster editor. "Photoshop rakibi" pozisyonu ise stratejik olarak fazla geniş. |

Ürün "Photoshop alternatifi" demek istiyorsa bugünkü gerçek hedef Photoshop değil; Photopea/GIMP/Krita/Affinity karşısındaki belirli nişlerde bile çok seçici olmalı. En mantıklı konum: **offline, açık kaynak, güvenilir küçük/orta raster düzenleme ve eğitim/öğrenme aracı**.

## 3. Photoshop Özellik Karşılaştırması

### Temel Düzenleme

| Özellik | Photoshop seviyesi | Lumina durumu | Eksik/zayıf yön | Etki | Öncelik | Rakip etkisi |
|---|---|---|---|---|---|---|
| Katman sistemi | Çok olgun, grouping, effects, masks, smart workflows | Var | Semantik derinlik sınırlı; layer kind az | Yüksek | P0 | Çok yüksek |
| Maske sistemi | Raster/vector/quick mask, refinement | Var/kısmi | Edge fidelity, refinement, channel integration sınırlı | Yüksek | P0 | Yüksek |
| Adjustment layers | Çok geniş; 2026'da Clarity/Dehaze/Grain layer olarak geldi | Kısıtlı: levels/curves/hue-saturation/vibrance | Ayar sayısı ve kalite düşük | Yüksek | P0 | Çok yüksek |
| Blend modes | Çok geniş | 5 mod: normal/multiply/screen/overlay/soft-light | Profesyonel compositing için yetersiz | Orta-yüksek | P1 | Yüksek |
| Selection araçları | Object/subject/select-mask, refine edge | Marquee/lasso/wand vb. kısmi | AI subject, hair/refine, channel masks yok | Yüksek | P0 | Çok yüksek |
| Transform | Free transform, warp, perspective, smart transform | Temel transform var | Warp/perspective/liquify yok veya çok zayıf | Yüksek | P1 | Yüksek |
| Crop/resize | Olgun, preset/print workflows | Var | Profesyonel resampling/metadata/print workflow eksik | Orta | P1 | Orta |
| Text engine | OpenType, path text, warp/dynamic text beta | Temel text | Tipografi, path text, advanced layout yok | Yüksek | P1 | Yüksek |
| Shapes/vector | Vektör ve path altyapısı | Kısmi | Gerçek vector editing/export sınırlı | Orta-yüksek | P1 | Orta |
| History/undo | Olgun history, snapshots, state workflows | Snapshot history var | JSON/structuredClone maliyetli | Yüksek | P0 | Çok yüksek |

### Gelişmiş Düzenleme

| Özellik | Photoshop seviyesi | Lumina durumu | Eksik/zayıf yön | Etki | Öncelik | Rakip etkisi |
|---|---|---|---|---|---|---|
| Smart objects | Profesyonel nested/linked, smart filters | Layer kind var | Gerçek içerik/roundtrip/smart filter yok | Çok yüksek | P0 | Kritik |
| Non-destructive editing | Core workflow | Kısmi | Adjustment ve pseudo smartObject dışında sistemik değil | Çok yüksek | P0 | Kritik |
| Layer comps | Production workflow | Yok | Tasarım varyantları yok | Orta | P2 | Orta |
| Clipping masks | Var | Var/kısmi | Alpha fidelity ve edge cases riskli | Orta-yüksek | P1 | Yüksek |
| Channels/alpha | Çok güçlü | Yok/kısıtlı | Channel editing yok | Çok yüksek | P0 | Kritik |
| Liquify/warp/perspective | Profesyonel retouch ve compositing standardı | Yok/kısıtlı | Retouch workflow zayıf | Yüksek | P1 | Yüksek |
| Frequency separation altyapısı | Manuel workflow desteklenir | Zayıf | High-bit, layers, filters, blend derinliği yok | Yüksek | P1 | Yüksek |
| Retouching | Healing/clone/content-aware çok olgun | Clone/healing/blur/dodge var | Kalite, sampling, large image latency belirsiz | Yüksek | P1 | Yüksek |

### Fotoğraf, AI, Renk ve Çıktı

| Kategori | Photoshop seviyesi | Lumina durumu | Profesyonel sonuç |
|---|---|---|---|
| RAW workflow | Camera Raw, lens profiles, GPU accelerated adjustments | RAW unsupported policy | Fotoğrafçı için blokaj |
| 16/32-bit | PSD/PSB/TIFF/OpenEXR/HDR gibi formatlarla 16/32-bit destek | Ana model 8-bit canvas/RGBA varsayımı | HDR/print/retouch için yetersiz |
| CMYK/LAB | Photoshop dosya/renk pipeline'ının parçası | Metadata düzeyi dışında gerçek workflow yok | Prepress için kullanılamaz |
| ICC color management | Profesyonel renk yönetimi | sRGB varsayımı ve guardrail | Baskı/renk kritik işlerde blokaj |
| PSD/PSB | Native production format | Metadata-only inspection | Photoshop rakibi iddiasını tek başına düşürür |
| TIFF | 8/16/32-bit ve çok iş akışında kritik | Metadata-only inspection | Fotoğraf ve print için blokaj |
| AI generative fill/remove | Firefly, generative layer, Remove Tool, subject workflows | Arka plan kaldırma basit/policy düzeyi | Modern Photoshop algısının çok gerisinde |
| Export | Çok formatlı, workflow-aware | PNG/JPEG/WebP/SVG wrapper vb. | Hafif kullanım için yeterli, production için değil |

## 4. Performans ve Mimari Analizi

| Alan | Kanıt | Değerlendirme |
|---|---|---|
| Render pipeline | `src/core/compositor.ts` içinde `renderDocumentComposite`, `createCanvas(document.width, document.height)`, layer/group canvas üretimleri | Tam belge canvas'ları sık üretiliyor; küçük belgede makul, büyük belgede pahalı. |
| CPU/GPU dağılımı | Canvas UI metrics `compositePath: 'cpu'`; Photoshop ise GPU compositing kullanıyor | GPU gerçek compositor değil. Brush preview WebGL ayrı; belge compositing CPU ağırlıklı. |
| Adjustment layers | `getImageData(0,0,width,height)` + pixel loop + `putImageData` | Her adjustment full-canvas pixel pass. Çok katmanda latency büyür. |
| History | `structuredClone`, `JSON.stringify(snapshot)` byte tahmini, 80 revision/24 MB limit | Dürüst guard var ama model delta-based değil. Büyük dokümanda history ya kırpılır ya yavaşlar. |
| Caching | Layer/document canvas cache + tile cache var | İyi niyetli; fakat signature JSON ve cloneCanvas maliyeti var, gerçek dirty-region compositor değil. |
| Tiling | `tileCanvasCache`, LOD policy var | Preview/cache düzeyi. Render engine'in temel piksel saklama modeli değil. |
| UI thread | Render çağrısı `requestAnimationFrame` içinde başlatılıyor, work async promise fakat canvas işlemleri main-thread | Jank riski yüksek. Worker/OffscreenCanvas ana yol değil. |
| File I/O | PSD/TIFF metadata parser guarded | Güvenlik iyi, uyumluluk zayıf. |
| Native backend | Rust main shell/plugin init | Gerçek native pixel engine yok. Tauri sadece container. |

Muhtemel temel performans problemleri:

| Problem | Kanıt/işaret | Kısa vadeli çözüm | Orta/uzun vadeli çözüm |
|---|---|---|---|
| Full-canvas recomposite | `renderDocumentComposite` tüm stack'i geziyor | Daha agresif dirty bounds | Tile-based retained compositor |
| Full-canvas adjustment pass | `applyAdjustmentLayer` tüm pikselleri okuyor/yazıyor | Dirty rect + preview LOD | GPU/worker pixel graph |
| Snapshot history şişmesi | `structuredClone`, JSON byte estimate | Merge ve daha düşük limit | Delta/command log + external pixel buffers |
| Canvas clone/cache maliyeti | `cloneCanvas` cache dönüşlerinde kullanılıyor | Cache invalidation daraltma | Immutable tile buffers |
| Main-thread jank | Browser canvas 2D ağırlığı | Interaction preview azaltma | OffscreenCanvas worker/native Rust/WGPU engine |
| DataURL/Blob maliyeti | export/import path'lerinde canvas encoding | Blob/ImageBitmap kullanımı | Typed array/texture backed document model |

Performans hükmü: Lumina'nın bugünkü performans mimarisi **profesyonel büyük belge editörü değil, dikkatli sınırlandırılmış canvas uygulaması** seviyesinde. Photoshop sınıfı rekabet için incremental redraw, gerçek dirty tile graph, worker/native compositor, GPU path ve büyük dosya memory model şart.

## 5. Kod Kalitesi ve Sürdürülebilirlik

| Alan | Durum | Risk |
|---|---|---|
| Mimari düzen | Core/UI ayrımı var ama `engine.ts` 111 KB, `editorStore.ts` 58 KB, `Canvas.tsx` 53 KB | Komut yüzeyi büyüdükçe regression riski artar. |
| Test altyapısı | 70 test geçti; policy/fixture yaklaşımı güçlü | Testler daha çok guard/policy ve deterministic fixture; interaktif gerçek dünya workload sınırlı. |
| Dokümantasyon | Çok kapsamlı project-docs var | Belgeler ürünün eksiklerini itiraf ediyor; iyi ama delivery ile gap büyük. |
| Native strateji | Tauri shell var | Photoshop-class pixel engine için yetersiz. |
| Dosya formatı | Güvenli metadata parser var | Native PSD/TIFF/RAW yok. |
| Plugin architecture | `pluginApi.ts` ve security policy var | Gerçek üretim plugin ekosistemi yok. |
| Katkı yapılabilirlik | JS/TS stack erişilebilir | Monolit dosyalar ve canvas state karmaşıklığı katkı bariyeri yaratır. |

Kod tabanı "hacky oyuncak" değil. Daha doğru etiket: **ürünleşme hedefi olan alpha prototip, fakat core engine yeniden mimari gerektiriyor**. Özellikle history, compositor, format ve renk pipeline'ı mevcut yapı üstüne küçük PR'larla Photoshop seviyesine çıkmaz.

## 6. UX/UI ve Profesyonel Kullanım

| Başlık | Değerlendirme |
|---|---|
| Arayüz düzeni | Photoshop benzeri toolbar/panel/status/options bar iskeleti var. |
| Profesyonel güven | Dürüst uyarılar iyi; fakat PSD/TIFF metadata-only, sınırlı renk ve sınırlı non-destructive yapı güveni kırar. |
| 8 saat kullanım | Bugünkü performans ve shortcut/workspace derinliğiyle yorucu olur. |
| Keşfedilebilirlik | Panel ve copy çalışılmış; fakat özellikler "var gibi" görünüp derin davranmayabilir. |
| Kısayol sistemi | Shortcut policy var; profesyonel kişiselleştirme derinliği sınırlı. |
| Figma/Photoshop/Krita/GIMP geçişi | Kavramlar tanıdık ama muscle memory ve edge-case parity yetersiz. |

Arayüz amatör bir demo gibi değil; ama profesyonel araca özgü "bunu teslim işinde kullanırım" hissini vermez. Sorun görsel düzen değil, **semantik güven**: tıkladığım şey Photoshop'taki kadar doğru, tahmin edilebilir ve dosya uyumlu çalışacak mı? Bugünkü cevap hayır.

## 7. Rakip Analizi

| Rakip | Lumina nerede geride? | Lumina nerede avantajlı olabilir? | Gerçekçi niş |
|---|---|---|---|
| Photoshop | PSD/PSB, AI, RAW, CMYK/LAB, 16/32-bit, ecosystem, GPU compositor, plugin/script | Açık kaynak/local-first | Photoshop alternatifi değil; sadece hafif yerel editor |
| Photopea | PSD pratik uyumluluğu, browser erişimi, smart filter geçmişi | Desktop/local-first ve açık kaynak olabilir | Offline küçük işler |
| Affinity Photo | Live filters, RAW/HDR/32-bit, panorama, stacking, brush/tablet, profesyonel fiyat/kalite | Açık kaynak | Affinity rakibi olması için de yıllar var |
| GIMP 3.x | Olgun community, GEGL, non-destructive filters, PSD export iyileşmeleri | Daha modern UI hedefi | GIMP'e göre sade/Photoshop benzeri UX |
| Krita | Brush engine, tablet, painting, masks, animation/art workflow | Fotoğraf/raster düzenleme odaklı sade araç olabilir | Çizim değil, hafif edit |
| Pixelmator Pro | Native macOS UX, ML tools, performans | Cross-platform açık kaynak | Windows/Linux local-first niş |

Açık kaynak olmak tek başına avantaj değil. Eğer motor zayıfsa "açık kaynak" romantik etiket olarak kalır. Gerçek avantaja dönüşmesi için test edilebilir plugin API, yerel AI entegrasyonu, güvenli format parser'ları ve açık benchmark kültürü gerekir.

## 8. Stratejik ve Ticari Değerlendirme

"Photoshop rakibi" demek bugünkü ürün için stratejik olarak yanlış savaş. Photoshop sadece özellik listesi değil: dosya standardı, ajans alışkanlığı, eklenti/script ekosistemi, Camera Raw, Creative Cloud, AI, eğitim materyali, baskı/renk güveni ve yıllarca test edilmiş edge-case davranışlarıdır.

En mantıklı strateji:

| Dönem | Odak | Ertelenmeli | Ciddiye alınma şartı |
|---|---|---|---|
| İlk 3 ay | Format truth, crash recovery, history/memory, core commands | Generative AI, marketplace, büyük plugin sistemi | Veri kaybetmemek, doğru uyarılar |
| 3-12 ay | Tile compositor, delta history, editable adjustment graph, real PSD read subset | Tam Photoshop parity söylemi | Orta belgede stabil performans |
| 12-24 ay | RAW/ICC/16-bit, plugin/scripting, real smart object subset | Enterprise vaatleri | Production beta kullanıcıları |
| 24+ ay | GPU/native engine, PSD roundtrip, local AI, advanced retouch | Her şeyi taklit etmek | Belirli nişte sektör güveni |

Gelir modeli kurulabilir mi? Evet, ama Photoshop klonu olarak değil. Daha gerçekçi model: ücretsiz açık kaynak core, ücretli packaged builds/support, eğitim kurumları, privacy-first local AI modülleri, stüdyo içi özelleştirme. Bunun için önce güvenilir engine gerekir.

## 9. Yol Haritası

### A) Kritik Eksikler

| İş kalemi | Neden önemli | Zorluk | Etki | Süre | Öncelik |
|---|---|---:|---:|---:|---|
| Delta-based history | Snapshot RAM/latency riskini çözer | Yüksek | Çok yüksek | 2-4 ay | P0 |
| Dirty tile compositor | Büyük belge ve çok katman için şart | Çok yüksek | Çok yüksek | 4-8 ay | P0 |
| Worker/Offscreen/native render path | UI jank'ı azaltır | Yüksek | Çok yüksek | 3-6 ay | P0 |
| Gerçek PSD read subset | Photoshop iddiasının minimumu | Çok yüksek | Çok yüksek | 6-12 ay | P0 |
| ICC/16-bit roadmap implementation | Fotoğraf/print güveni | Çok yüksek | Çok yüksek | 6-12 ay | P0 |
| Non-destructive adjustment graph | Modern editor standardı | Yüksek | Çok yüksek | 3-6 ay | P0 |

### B) Orta Vadeli Ürünleşme

| İş kalemi | Neden önemli | Zorluk | Etki | Süre | Öncelik |
|---|---|---:|---:|---:|---|
| Brush/tablet pressure doğruluğu | Günlük kullanım kalitesi | Orta-yüksek | Yüksek | 2-4 ay | P1 |
| Selection refine/mask edge | Retouch ve compositing | Yüksek | Yüksek | 3-6 ay | P1 |
| Transform/warp/perspective | Profesyonel edit akışı | Yüksek | Yüksek | 3-6 ay | P1 |
| Text engine derinliği | Sosyal/tasarım işleri | Orta | Orta-yüksek | 2-4 ay | P1 |
| Autosave/recovery UX | Güven | Orta | Yüksek | 1-2 ay | P1 |
| Benchmark suite gerçek workloads | Performans iddiaları | Orta | Yüksek | 1-3 ay | P1 |

### C) Uzun Vadeli Rekabet Gücü

| İş kalemi | Neden önemli | Zorluk | Etki | Süre | Öncelik |
|---|---|---:|---:|---:|---|
| GPU/native pixel engine | Photoshop/Affinity ölçeği | Çok yüksek | Çok yüksek | 12-24 ay | P2 |
| Smart object/filter compatibility | PSD ve non-destructive standardı | Çok yüksek | Çok yüksek | 12-24 ay | P2 |
| RAW pipeline | Fotoğrafçı segmenti | Çok yüksek | Yüksek | 9-18 ay | P2 |
| Plugin/scripting SDK | Ekosistem | Yüksek | Yüksek | 9-18 ay | P2 |
| Local AI tools | Modern rekabet | Çok yüksek | Yüksek | 12-24 ay | P3 |

## 10. Son Hüküm

| Başlık | Karar |
|---|---|
| Bugünkü durum | Alpha/prototip; dürüst, testli, iyi belgelenmiş ama profesyonel değil. |
| En güçlü 5 yön | Dürüst format copy; test/policy altyapısı; temel Photoshop benzeri UI; local-first vizyon; güvenlik/guardrail düşüncesi. |
| En büyük 5 problem | PSD/TIFF metadata-only; CPU/main-thread canvas compositor; snapshot history; gerçek renk/bit-depth yok; non-destructive ve smart workflow zayıf. |
| Photoshop'a rakip olma skoru | **2/10** |
| Profesyonel kullanım uygunluğu | **2.5/10** |
| Performans/mimari sağlamlığı | **3/10** |
| Açık kaynak büyüme potansiyeli | **5/10** |
| Kısa cevap | **Hayır, bu mimari ve ürün yapısıyla gerçek Photoshop rakibi olamaz.** |
| Uzun cevap | Kısmen ve ancak yıllar sürecek engine/format/renk/perf yeniden mimarisiyle belirli nişlerde güçlü olabilir. Tam Photoshop rakipliği için yalnızca yeni araç eklemek yetmez; document model, pixel storage, compositor, color pipeline, PSD/PSB compatibility, plugin/script ecosystem ve professional QA kültürü gerekir. |

Son cümle: **Bu haliyle Lumina, Photoshop rakibi değil; Photoshop'tan ilham alan, dürüst alpha seviyesinde bir yerel raster editör prototipi. Gerçek rakip olmak istiyorsa önce Photoshop'u taklit etmeyi değil, güvenilir bir profesyonel görüntü motoru olmayı çözmek zorunda.**

## Kaynaklar

Yerel kanıtlar:

- `README.md:7`: alpha durum beyanı.
- `README.md:22-24`: PSD/TIFF metadata-only ve SVG raster-wrapper beyanı.
- `src/core/types.ts:23-24`: sınırlı blend mode ve layer kind seti.
- `src/core/types.ts:250`: adjustment layer kapsamı levels/curves/hue-saturation/vibrance ile sınırlı.
- `src/core/history.ts:3-22`: `structuredClone` snapshot history.
- `src/core/historyPolicy.ts:3-19`: 80 revision / 24 MB JSON estimate.
- `src/core/compositor.ts:759-802`: full-canvas adjustment pixel pass.
- `src/core/compositor.ts:967-1000`: full document composite ve preview cache.
- `src/components/workspace/Canvas.tsx:154-190`: CPU composite path ve render metrics.
- `src/core/psd.ts:201-204`: PSD pixel/layer decode unsupported diagnostics.

Dış kaynaklar:

- Adobe Generative Fill: https://www.adobe.com/products/photoshop/generative-fill.html
- Adobe Photoshop file formats overview: https://helpx.adobe.com/si/photoshop/desktop/save-and-export/export-files-to-different-formats/photoshop-file-formats-overview.html
- Adobe Photoshop performance/GPU compositing: https://helpx.adobe.com/ph_fil/photoshop/kb/optimize-photoshop-cc-performance.html
- Adobe Photoshop 2026 innovations: https://blog.adobe.com/en/publish/2026/01/27/new-photoshop-innovations-provide-creative-pros-more-control-realism-precision
- GIMP 3.0 release notes: https://www.gimp.org/news/2025/03/16/gimp-3-0-released/
- Affinity Photo 2 features: https://affinity.help/photo2/en-US.lproj/pages/Introduction/keyFeatures.html
- Krita transform masks: https://docs.krita.org/en/reference_manual/layers_and_masks/transformation_masks.html
- Photopea Smart Filters note: https://blog.photopea.com/photopea-2-1.html

## Çalıştırılan Doğrulamalar

| Komut | Sonuç |
|---|---|
| `npm test` | 70 test geçti |
| `npm run build` | Başarılı; ana chunk 587.88 kB uyarısı |
| `npm run lint` | Başarılı |
