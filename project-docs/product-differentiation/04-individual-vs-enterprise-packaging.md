---
status: completed
priority: P2
depends_on: [security/05-supply-chain-and-updates.md]
last_updated: 2026-04-17
---

# Bireysel ve kurumsal paketleme

## Amac

Paketleme, kurumsal lisans ve LTS iddialarini mevcut release gercegine baglamak: bireysel kanal manual-only; enterprise installer, lisans dogrulama ve LTS kanal henuz yoktur.

## Gorevler

- [x] MSI / MSIX / pkg / deb stratejisi
- [x] Kurumsal lisans dogrulama kapsam karari
- [x] Uzun sureli (LTS) dal politikasi
- [x] Kurumsal gereksinim checklist'i ve fixture kapsami

## Runtime / release sozlesmesi

- `src/core/packagingPolicy.ts` MSI/MSIX/pkg/deb/AppImage hedeflerini, manual-only update kanalini, enterprise LTS durumunu ve licensing policy'yi merkezilestirir.
- Hicbir installer artifact su anda implemented olarak isaretlenmez.
- Enterprise license verifier, seat activation, cloud entitlement check ve LTS channel yoktur.
- Silent install flag'leri planlanan hedefler icin policy seviyesinde kayitlidir; release-ready claim'i artifact implemented olmadigi icin false kalir.
- MenuBar Help diagnostics ve StatusBar packaging durumunu gorunur tutar.

## Kabul kriterleri

- [x] Kurumsal musteri gereksinimleri checklist'i executable policy icinde.
- [x] Sessiz kurulum ve update bayraklari dokumante, ancak installer support claim'i yok.
- [x] Regression fixture'lari packaging target ve channel kararlarini tekrar dogrular.

## Riskler

- Gercek installer signing, managed deployment, license verification ve LTS servicing henuz yok.
- Enterprise-only code path eklenirse feature flag ve release gate gerekecek.

## AI uygulama notlari

- Enterprise-only davranislar feature flag ile izole edilmeli.
- Signed installer artifact uretimi olmadan enterprise distribution hazir denmemeli.

<!-- stable-id: product-04-enterprise-packaging -->
