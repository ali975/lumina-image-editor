# 05 Text Vector Shape

Oncelik: P1

Amac:
Text, shape ve vector tarafini profesyonel seviyeye yaklastirmak.

Yapilacaklar:
- [x] Text kutusu ve point text ayrimi
- [ ] Daha iyi text selection / caret / editing
- [x] Character ve paragraph ozellikleri
- [x] Alignment / tracking / leading
- [x] Shape layer gercek vector primitive mantigi
- [x] Rectangle / ellipse / line / pen path temeli
- [x] Vector mask
- [x] Shape boolean operasyonlari icin zemin

Alt gorevler:
- [x] `text-01`: Text tool mode ayrimi
- [ ] `text-02`: Inline editor yerine daha dogru text object editing
- [x] `text-03`: Paragraph attributes
- [x] `vec-01`: Shape primitive veri modeli
- [x] `vec-02`: Pen/path iskeleti
- [x] `vec-03`: Vector mask modeli

Kabul kriteri:
- Text sadece tek satir kutu gibi davranmamali
- Shape layer'lar sadece renkli div gibi kalmamali

2026-03-29 notu:
- Text insertion anchor'i click noktasina cekildi; render ve editor padding offset'leri kaldirilarak on-canvas placement daha dogru hale getirildi.
- Mevcut text layer icin direct double-click on-canvas edit akisi release davranisi olarak korundu.
- Shape options icindeki duplicate `Path` secenegi kaldirildi; path/vector workflow Pen tool etrafinda tekillestirildi.
- Tuval pointer mapping'i stage-rect tabanli ortak utility'ye cekildigi icin text placement zoom/pan altinda da tiklanan belge koordinatina daha yakin davranacak sekilde sertlestirildi.
