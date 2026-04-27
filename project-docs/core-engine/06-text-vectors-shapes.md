---
status: completed
priority: P1
depends_on: [core-engine/01-doc-model-and-properties.md]
last_updated: 2026-04-17
---

# Metin, vektor ve sekiller

## Amac

Duzenlenebilir tipografi ve temel vektor sekiller; rasterizasyon noktalari net.

## Gorevler

- [x] Font yukleme ve lisans uyumu icin runtime policy baslangici: system/local font varsayimi, network font fetch yok, unsafe font-family substitution.
- [x] Metin katmani rasterize / duzenleme akisi: text editable kalir; kullanici explicit rasterize komutuyla raster layer'a donusturur.
- [x] Pen tool ve path akisi tamamlayici fixture/parity kapsami.

## Uygulama

- `src/core/textVectorPolicy.ts` font family sanitize/substitution, font size/tracking/leading guard, font license expectation ve PSD editable text import beklentisini merkezi policy olarak tutar.
- `planTextRasterization(...)` high-DPI rasterize pixel planini ve pixel budget guard'ini uretir.
- `createRasterizedTextLayerNode(...)` destructive text-to-raster layer donusumunu tek yerde tutar.
- `src/core/textRasterization.ts` browser canvas uzerinde explicit rasterize komutu icin high-DPI text image data uretir.
- `EditorEngine.updateTextLayer(...)` font family ve numeric text ayarlarini bu policy uzerinden normalize eder.
- `EditorEngine.rasterizeTextLayer(...)` text layer id'sini koruyarak raster layer'a donusturur ve history'ye `Rasterize Text Layer` olarak girer.
- Compositor text draw path'i canvas font string'ini `resolveCanvasTextFont(...)` ile olusturur; network/bundled font yukleme iddiasi yoktur.
- `tests/fixtures/text-vector-fixtures.json` ve `npm run fixtures:text-vector` font substitution, editable text contract, high-DPI rasterization plan ve pen/path fixture contract'ini tekrar uretilebilir tutar.

## Kabul kriterleri

- [x] Font policy runtime ve fixture testleriyle dogrulanir.
- [x] DPI olceginde metin netligi: rasterize plani CSS boyut ile device pixel boyutunu ayirir ve pixel budget'i test eder.
- [x] PSD metin katmani import beklentisi dokumante: metadata-only, native editable PSD text import yok.

## Riskler

- Harfleme motoru bagimliligi; platform farklari.
- Text rasterize destructive komuttur; editable text kaybi menu komutuyla explicit olur, otomatik bake yoktur.
- Harf sekillendirme ve font fallback gercek OS/browser motoruna baglidir.

## AI uygulama notlari

- `parity/05-text-and-effects-parity.md` ile senkron tutulmali.
- Rasterize destegi eklenirse editable text kaybi kullaniciya gorunur confirmation ve regression coverage gerektirir.

<!-- stable-id: core-engine-06-text-vectors -->
