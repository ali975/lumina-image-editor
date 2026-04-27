---
status: completed
priority: P1
depends_on: [parity/01-parity-matrix-methodology.md, core-engine/06-text-vectors-shapes.md]
last_updated: 2026-04-17
---

# Metin ve efektler paritesi

## Amac

Katman stili, font substitution ve text rasterize davranisini mevcut runtime ile durustce hizalamak.

## Gorevler

- [x] Efekt sirasi Photoshop beklentisine karsi runtime policy olarak net: mevcut siralama `LAYER_EFFECT_RENDER_ORDER` uzerinden uygulanir.
- [x] Font substitution kurallari `textVectorPolicy.resolveTextFontFamily(...)` ile tek kaynaga bagli.
- [x] Rasterize sonrasi farklar acik: pixel appearance korunur, editable/vector text kaybolur.

## Uygulama

- `src/core/textEffectsParity.ts` text/effects parity policy, supported/unsupported effect mesajlari ve rasterize aftermath contract'ini tutar.
- Desteklenen layer effect kapsami mevcut runtime ile sinirlidir: drop shadow ve stroke.
- Bevel henuz desteklenmez; parity fixture ve user message bunu unsupported olarak tutar.
- `tests/fixtures/text-effects-parity-fixtures.json` ve `npm run fixtures:text-effects-parity` font substitution, effect support ve rasterize aftermath beklentilerini tekrar uretilebilir tutar.
- Regression testleri compositor'da drop shadow/stroke path'lerinin varligini ve fixture determinism'ini dogrular.

## Kabul kriterleri

- [x] Tipik effect kombinasyonlari icin current runtime order ve supported subset testlenebilir.
- [x] Eksik effect icin kullanici uyarisi policy seviyesinde hazir: bevel unsupported.
- [x] PSD'den gelen font yoksa substitution `textVectorPolicy` ile ayni kurala gider.

## Riskler

- Farkli font motorlari ve OS fallback siralari pixel-perfect Photoshop parity vermez.
- Bevel, inner/outer glow ve advanced layer styles henuz gercek runtime destegi degildir.
- Rasterize sonrasi editable text kaybi beklenen destructive davranistir.

## AI uygulama notlari

- Yeni text effect eklenirse `TEXT_EFFECTS_PARITY_POLICY`, compositor ve fixture birlikte guncellenmeli.
- Photoshop parity iddiasi yalnizca mevcut supported subset icin yapilmali.

<!-- stable-id: parity-05-text-effects -->
