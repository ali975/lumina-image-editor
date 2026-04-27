# Implementation Order (Execution Sequence)

## Faz 0 - P0 Sira Plani
1. **P0-01** Import semantigi duzeltmesi (yaniltici algiyi kir).
2. **P0-04** Command registry iskeleti (UI girdilerini normalize et).
3. **P0-03** Render invalidation / interaction render ayrimi.
4. **P0-02** History/state maliyet optimizasyonu.

> Not: Pratikte P0-04, P0-03 ve P0-02 icin altyapi bagimliligini azaltir.

## Her Adim Icin Cikis Kriteri
- Davranis dogrulandi (manuel akış testi).
- Build + lint temiz.
- Ilgili belgede durum notu guncellendi.

## P1 Gecis Kriteri
- Tum P0 maddeleri "Done".
- Ilk 10 dakikalik temel duzenleme akisi (import -> secim -> duzenleme -> undo -> export) tutarli.

## P1 Durum Takibi
- [x] P1-01 Move/selection/transform parity ve edge-case guvenilirligi
  - [x] P1-01a Canvas move-tool selection parity
  - [x] P1-01b Multi-selection resize snapping parity
  - [x] P1-01c Multi-selection move snapping parity
  - [x] P1-01d Flip-aware transform model
  - [x] P1-01e Multi-selection flip parity and UI controls
- [x] P1-02 Retouch araclarinda davranis kalitesi
  - [x] P1-02a Clone/history source gating and relative sampling
  - [x] P1-02b Live retouch source preview
  - [x] P1-02c History Brush in-place restore semantics
  - [x] P1-02d Healing source-anchor activation
- [x] P1-03 Layer panel okunabilirligi ve secim tutarliligi
  - [x] P1-03a Layer selection toggle consistency and panel summary
  - [x] P1-03b Multi-selection grouping and action scope labels
- [x] P1-04 Export semantiklerinin netlestirilmesi
  - [x] P1-04a Honest raster/SVG export semantics

## Durum Takibi
- [x] P0-01 Import semantigi duzeltmesi
- [x] P0-04 Command registry
- [x] P0-03 Render invalidation
- [x] P0-02 History maliyet optimizasyonu

## Son Tamamlanan
- 2026-03-29: P0-01 tamamlandi.
  - PSD/TIFF metadata shell akislari acik semantik etiketlerle guncellendi.
  - Import onayi + import sonrasi bilgilendirme + status bar uyarisi eklendi.
  - Metadata-shell importlarina boyut/piksel guvenlik siniri eklendi.
- 2026-03-29: P0-04 tamamlandi.
  - Merkezi command registry iskeleti eklendi.
  - Menu + keyboard ortak komutlari tek omurgaya baglandi.
- 2026-03-29: P0-03 tamamlandi.
  - Interaction/idle render butceleri ayrildi ve interaction modlari icin preview pixel limitleri netlestirildi.
  - Composite invalidation imzasi interaction odakli, yuvarlanmis hafif anahtara gecirildi.
  - Compositor'da invalidation-key tabanli cache-imza yolu eklenerek interaction path'indeki gereksiz agir imza maliyeti azaltildi.
- 2026-03-29: P0-02 tamamlandi.
  - History commitleri tum editor state clone'u yerine hedef dokuman clone'u uzerinden calisacak sekilde daraltildi.
  - Revision olustururken ayni snapshot icin ikinci clone kaldirildi.
  - Undo/redo/history-index gecisleri hedef dokuman bazli hale getirildi.
  - Belirgin no-op layer/history guncellemeleri history olusturmadan atlanir hale getirildi.
- 2026-03-29: P1-01a tamamlandi.
  - Move tool altinda daha once engine'de tanimli ama baslatilmayan `layerMarquee` ve `moveSelection` interaction'lari etkinlestirildi.
  - Bos canvas drag replace/add/toggle layer marquee secimi uretiyor.
  - Aktif secim icinde drag, selection'i veya raster aktif layer uzerinde secili pikselleri tasimayi baslatiyor.
  - Modifier ile canvas uzerinden hit layer secimi add/toggle modunda panel ile daha tutarli hale getirildi.
- 2026-03-29: P1-01b tamamlandi.
  - Coklu layer resize preview yolu artik group bounds icin snap guide hesapliyor.
  - Resize commit yolu ayni snapped bounds'u kullanarak preview/commit parity sagliyor.
  - Snap referanslari secili layer'lari haric tutarak grubun kendi bounds'una kendi kendine yapismasi engellendi.
- 2026-03-29: P1-01c tamamlandi.
  - Coklu layer move preview yolu artik aktif layer yerine group bounds icin snap guide hesapliyor.
  - Move commit yolu ayni snapped group bounds'tan delta turetip preview/commit parity sagliyor.
  - Snap referanslari secili layer'lari haric tutarak grubun kendi bounds'una kendi kendine yapismasi engellendi.
- 2026-03-29: P1-01d tamamlandi.
  - Layer transform modeli `flipX` / `flipY` bayraklari ile genisletildi.
  - Tek layer handle-over resize preview + commit akislari flip-aware hale getirildi.
  - Compositor, mask render ve hit-test yollarinda flipped bounds dogru yorumlanir hale getirildi.
- 2026-03-29: P1-01e tamamlandi.
  - Coklu-secim resize crossover group flip durumunu child layer transform'larina dagitacak sekilde guncellendi.
  - Properties paneline flip toggle'lari, canvas overlay'ine flip durum etiketi eklendi.
  - Flipped text edit overlay'i bounds ile hizalanarak UI parity iyilestirildi.
- 2026-03-29: P1-02a tamamlandi.
  - Clone ve History Brush, sample source tanimlanmadan retouch stroke baslatmiyor.
  - Healing ve History Brush source sampling'i stroke-relative offset kullanarak clone akisi ile daha tutarli hale getirildi.
  - Options bar'da sample source hazir/missing durumu daha acik gosterilir hale geldi.
- 2026-03-29: P1-02b tamamlandi.
  - Retouch preview modeli aktif source noktasini interaction preview state'ine tasiyor.
  - Canvas overlay clone/history/healing icin canli source halka/crosshair gosterebiliyor.
  - Sample offset'in stroke boyunca nereden geldigi kullaniciya daha okunur hale getirildi.
- 2026-03-29: P1-02c tamamlandi.
  - History Brush, Clone gibi zorunlu sample anchor istemeyecek sekilde ayristirildi.
  - History stroke'lari layer'in committed base goruntusune in-place restore semantigi ile basliyor.
  - Options bar, history brush ile clone sample davranisini ayri dil ile anlatir hale getirildi.
- 2026-03-29: P1-02d tamamlandi.
  - Healing araci Alt-click ile source anchor ayarlayabilir hale getirildi.
  - Mevcut healing source preview yolu artik erisilebilir gercek davranisa donustu.
  - Options bar clone ve healing icin source hazirligi durumunu birlikte gostermeye basladi.
- 2026-03-29: P1-03a tamamlandi.
  - Layers panel Ctrl/Cmd toggle secimi, secimden cikarilan layer'i aktif layer olarak korumayacak sekilde duzeltildi.
  - Panel ustunde secim sayisi, aktif layer/hedef ve gizli-kilitli layer sayilarini gosteren ozet satiri eklendi.
- 2026-03-29: P1-03b tamamlandi.
  - Group komutu ayni parent altindaki coklu top-level secimi birlikte gruplayacak sekilde genisletildi.
  - Layers panel footer ve Layer menusu, delete/group eylemlerinin secim kapsamini daha acik etiketlemeye basladi.
- 2026-03-29: P1-04a tamamlandi.
  - JPEG export transparency'yi tarayici varsayimina birakmak yerine beyaz zemin uzerine bilincli flatten etmeye basladi.
  - SVG export markup'ina raster-wrapper yorumu eklendi ve UI etiketi bunun embedded PNG tasiyan SVG oldugunu acikca belirtir hale geldi.
