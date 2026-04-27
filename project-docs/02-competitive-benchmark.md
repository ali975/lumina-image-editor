# Competitive Benchmark

## Referanslar
- Adobe Photoshop: non-destructive editing, adjustment layers, smart objects, move tool davranislari.
- GIMP 3.x: non-destructive filter stack ve yeniden duzenleme.
- Krita 5.x: filter/transform mask, clone layer, tuvale dayali performans pratikleri.
- Affinity Photo 2: live filter layer modeli.
- Photopea: smart filter + adjustment stack semantigi.

## Gap Ozeti
| Alan | Bu Proje | Pazar Standardi | Gap |
|---|---|---|---|
| Non-destructive temel | Kismi | Katman/filtre/mask stack tam geri donuslu | Cok buyuk |
| PSD/TIFF guveni | Header/shell odakli | Layer/pixel dogrulugu ve roundtrip beklentisi | Cok buyuk |
| Render/perf | CPU canvas agirlikli | Incremental/invalidation ve buyuk dosya stabilitesi | Buyuk |
| Move/selection predictability | Degisken | Tutarli mental model + edge-case guven | Buyuk |
| Export semantigi | Bazi alanlarda flatten agirlikli | Format davranisi acik ve dogru | Buyuk |

## Rakiplerin Daha Iyi Yaptigi
- "Ne goruyorsan o calisir" semantigi.
- Non-destructive islemleri sonradan acip duzenleyebilme.
- Uzun session ve buyuk belgede tutarli performans.
