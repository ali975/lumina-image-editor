# 01 Alpha Track

Oncelik: P0

Amac:
Mevcut projeyi "etkileyici demo" seviyesinden "gercek alpha urun" seviyesine cikarmak.

Bu pakette yapilacaklar:
- Multi-select icin toplu transform
- Marquee ile layer secimi
- Layer panel toplu secimde daha net gorsel durum
- Toplu opacity / visibility / lock / delete akislarini polish et
- Canvas'ta secili coklu katman bounding box gostermek
- Daha iyi crop UX
- Daha iyi text placement UX
- Toolbar kisayol ipuclari
- Bos / hata durumlari icin daha temiz mesajlar

Alt gorevler:
- `alpha-01`: Multi-select transform handles
- `alpha-02`: Canvas marquee ile layer secimi
- `alpha-03`: Better crop overlay + commit / cancel akisi
- `alpha-04`: Better text edit enter / escape / commit davranisi
- `alpha-05`: Selection ve layer panel UX polish

Bagimlilik:
- Mevcut engine ve canvas interaction sistemi

Kabul kriteri:
- Birden fazla layer secilip birlikte tasinabilmeli
- Canvas'tan layer secimi yapilabilmeli
- Crop akisi kullanici icin daha anlasilir olmali
- Build ve lint temiz olmali

