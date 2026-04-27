# Priority Roadmap

## P0 - Kredibilite ve Temel Guven
- P0-01 Yaniltici import semantigini duzelt (PSD/TIFF metadata shell acikligi).
- P0-02 Snapshot history maliyetini dusur.
- P0-03 Render invalidation ve interaction render ayrimi.
- P0-04 Merkezi command registry.

## P1 - Normal Kullanim Blokajlari
- Move/selection/transform parity ve edge-case guvenilirligi.
  - P1-01a **Done (2026-03-29):** Move tool icin daha once ulasilamayan `moveSelection` ve `layerMarquee` akislari aktif edildi; bos canvas drag ile layer marquee secimi, secim icinde drag ile selection/pixel move, modifier ile add/toggle canvas secimi calisir hale geldi.
  - P1-01b **Done (2026-03-29):** Coklu layer resize bounding-box'i artik preview ve commit asamasinda canvas/layer referanslaryna snap oluyor; group resize ile tek-layer resize arasindaki guide parity farki kapatildi.
  - P1-01c **Done (2026-03-29):** Coklu layer move artik aktif layer yerine grup bounding-box'i uzerinden snap karari veriyor; preview/commit delta'si ayni snapped bounds'tan turetiliyor.
  - P1-01d **Done (2026-03-29):** Layer transform modeli `flipX` / `flipY` ile genisletildi; tek layer handle-over resize artik flip durumunu koruyarak engine, snapping, compositor, mask ve hit-test katmanlarindan geciyor.
  - P1-01e **Done (2026-03-29):** Coklu-secim resize crossover artik grup bounds flip durumunu layer'lara dagitiyor; Properties/Canvas UI'da flip toggle ve durum gorunurlugu eklendi.
- Retouch araclarinda davranis kalitesi.
  - P1-02a **Done (2026-03-29):** Clone/History Brush artik sample source olmadan sessizce yanlis boya üretmiyor; healing ve history source sampling stroke-relative offset ile clone davranisina yaklastirildi.
  - P1-02b **Done (2026-03-29):** Retouch interaction preview'i artik aktif sample noktasini canvas ustunde gosterebiliyor; clone/history kaynak offset'i stroke boyunca gorunur hale geldi.
  - P1-02c **Done (2026-03-29):** History Brush artik Clone gibi zorunlu sample anchor istemiyor; stroke icinde layer'in committed base goruntusune in-place restore semantigiyle donuyor ve options bar bu davranisi ayri olarak tarif ediyor.
  - P1-02d **Done (2026-03-29):** Healing araci artik mevcut source-anchor akisini fiilen kullanabiliyor; Alt-click ile healing source ayarlanabiliyor, canli source preview devreye giriyor ve options bar clone/healing sample durumunu birlikte gosterebiliyor.
- Layer panel okunabilirligi ve secim tutarliligi.
  - P1-03a **Done (2026-03-29):** Layers panel Ctrl/Cmd toggle secimi artik secimden cikarilan layer'i aktif layer olarak engine'e geri gondermiyor; panel ustunde secim/aktif hedef/gizli-kilitli katman ozet satiri eklenerek mevcut durum daha okunur hale getirildi.
  - P1-03b **Done (2026-03-29):** Group komutu artik ayni parent altindaki coklu top-level secimi birlikte gruplayabiliyor; panel/menu etiketleri delete/group eylemlerinin secim kapsamiyla uyumlu hale getirildi.
- Export semantiklerinin netlestirilmesi.
  - P1-04a **Done (2026-03-29):** JPEG export artik transparency'yi tarayici varsayimina birakmak yerine beyaz zemin uzerine bilincli flatten ediyor; SVG export UI'si ise bunun gercek bir scene/vector export degil, embedded PNG tasiyan SVG wrapper oldugunu acikca soyluyor.

## P2 - Temel Stabilite Sonrasi Deger Artisi
- Blend mode kapsam genisletme.
- Tipografi/text araci derinligi.
- Color management yol haritasi.

## P3 - Opsiyonel Rekabet Artisi
- Plugin/automation ekosistemi.
- Gelismis AI entegrasyonlari.
- Workspace kişisellestirme derinligi.

## Kural
- P0 bitmeden P1/P2/P3'e gecis yok.
