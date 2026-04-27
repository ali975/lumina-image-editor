# 08 Performance And Native Windows

Oncelik: P1 -> P2

Amac:
Web shell prototipinden gercek Windows uygulamasina gecis planini uygulamak.

Yapilacaklar:
- [x] Render performans profili
- [x] Buyuk belge davranisi
- [x] Tiled cache ve memory baskisi
- [x] GPU bridge icin soyut arayuz
- [x] Native shell secimi: Tauri ya da benzeri
- [x] Dosya sistemi / pencere / menu entegrasyonu
- [x] Windows packaging
- [x] Installer ve guncelleme zemini

Alt gorevler:
- [x] `perf-01`: Frame-time ve memory metricleri
- [x] `perf-02`: Tile invalidation mantigi
- [x] `native-01`: Native shell proof of concept
- [x] `native-02`: File dialogs native yap
- [x] `native-03`: Windows package build pipeline
- [x] `native-04`: Repo-ici environment doctor ve setup akisi

Kabul kriteri:
- Uygulama buyuk belgede da dagilmamali
- Native packaging yolu netlesmeli

2026-03-29 notu:
- Interaction preview yolunda session-state mutation kullanilarak pointer-driven brush/move/lasso akislari icin clone maliyeti dusuruldu.
- Windows tarafinda `npm.cmd` spawn sorunu repo-ici Tauri wrapper scriptlerinde giderildi.
- Release-hardening dogrulamasi sonunda `npm install`, `npm run build`, `npm run lint`, `npm run tauri:check`, `npm exec tauri info` ve `npm run tauri:build` basarili calisti.
- Interaction sirasinda aktif belge disindaki tum view state'i yeniden map etmek yerine hedef belge odakli sync yolu eklendi; wheel pan/zoom ve pointer move sirasinda UI churn azaltildi.
- Secim contour ve quick-mask preview memo'lari aktif belge objesi yerine yalnizca secim bagimliliklarina baglandi; gereksiz yeniden hesaplama maliyeti dusuruldu.
- Hand tool icin viewport drag screen-space delta ile hesaplanmaya baslandi ve stage transform transition'i kaldirildi; native desktop hissinde gorulen gecikmeli cekme etkisi azaltildi.
- Native close request artik web/desktop shell'de ortak unsaved-changes guard'ina baglandi; app close sirasinda save/discard/cancel akisi release davranisinin parcasi oldu.
