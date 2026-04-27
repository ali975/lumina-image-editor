---
status: completed
priority: P2
depends_on: [product-differentiation/01-privacy-offline-model.md]
last_updated: 2026-04-17
---

# Yerel modeller ve otomasyon

## Amac

On-device AI ve otomasyon iddialarini mevcut runtime davranisina baglamak: model paketi yoksa AI kapali kalir; otomasyon action recorder ve batch export kapsamiyla sinirlidir.

## Gorevler

- [x] Model paketleme ve guncelleme
- [x] GPU / NPU gereksinimleri
- [x] Kullaniciya model davranisi aciklamasi
- [x] Graceful degrade ve fixture kapsami

## Runtime sozlesmesi

- `src/core/localAutomationPolicy.ts` model pack durumunu, opt-in gereksinimini, GPU/NPU claim sinirini ve automation kapsamlarini merkezilestirir.
- Runtime'da bundled model yoktur (`0` bytes) ve model update channel yoktur.
- Background removal ve generative fill hook'lari model yokken belgeyi degistirmez; sonuc manual fallback / unconfigured provider olarak kalir.
- Generated content gelecekte `suggestion` olarak isaretlenmelidir; bu alpha surumde model uretimi yoktur.
- Action recorder ve batch export desteklidir; ucuncu taraf scripting plugin security policy tarafindan kapali kalir.
- MenuBar Help diagnostics ve StatusBar local AI durumunu gorunur tutar.

## Kabul kriterleri

- [x] Opt-in gereklidir; model indirme boyutu `0` ve model pack yoklugu seffaf.
- [x] Basarisizlikta graceful degrade: model yokken manuel duzenleme akisi bozulmaz.
- [x] Fixture/regression testleri local model ve automation kapsamlarini dogrular.

## Riskler

- Gercek on-device model paketleme, kalibrasyon, model kalitesi ve GPU/NPU hizlandirma henuz yok.
- Gelecek model davranislari privacy, supply-chain ve plugin-security policy ile birlikte tekrar gozden gecirilmeli.

## AI uygulama notlari

- Uretilen icerik gelecekte kullaniciya "suggestion" olarak isaretlenmeli.
- Model pack eklenmeden AI ozellikleri enabled gibi gosterilmemeli.

<!-- stable-id: product-02-local-models -->
