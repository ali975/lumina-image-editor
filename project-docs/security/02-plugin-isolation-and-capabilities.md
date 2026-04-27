---
status: completed
priority: P1
depends_on: [foundation/adr/ADR-003-plugin-sandbox.md]
last_updated: 2026-04-17
---

# Eklenti izolasyonu ve yetenekler

## Amac

Ucuncu taraf plugin kodunun erisebilecegi API'leri capability manifest ile sinirlamak ve sandbox yokken plugin calistirmayi acikca kapali tutmak.

## Gorevler

- [x] Capability modeli (file, network, clipboard, document, UI)
- [x] Izolasyon teknolojisi secimi ve tehdit modeli
- [x] Imza / guvenilen kaynak politikasi
- [x] Yetkisiz capability istegi runtime policy tarafindan reddedilir ve audit event olarak materialize edilir

## Runtime sozlesmesi

- `src/core/pluginSecurityPolicy.ts` plugin execution durumunu `disabled` olarak tutar.
- Bilinen capability listesi vardir, ancak alpha runtime'da grant edilebilir capability yoktur.
- Manifest validator plugin id/version schema'sini, bilinmeyen capability'leri, denied capability'leri ve imza guvenini degerlendirir.
- `assertPluginExecutionAllowed(...)` ucuncu taraf plugin setup'ini calistirmadan once reddeder.
- `src/plugins/pluginApi.ts` plugin setup oncesi policy validator'a baglidir ve runtime diagnostics'i ayni kaynaktan alir.
- MenuBar Help diagnostics ve StatusBar `Plugins: disabled` durumunu gorunur tutar.

## Kabul kriterleri

- [x] Yetkisiz capability istegi reddedilir ve `plugin.deny` audit event'i uretilir.
- [x] Sandbox kacisi icin temel tehdit modeli policy icinde executable fixture/test kapsaminda tutulur.
- [x] Unsigned veya guvenilmeyen kaynaklardan plugin calistirma desteklenmez.

## Riskler

- Gercek izole runtime, marketplace, imza zinciri ve permission prompt UI henuz yok.
- Gelecekte plugin sistemi acildiginda capability grants varsayilan-deny kalmali ve yeni grant'ler test/fixture ile eklenmeli.

## AI uygulama notlari

- Varsayilan: en az ayricalik.
- Same-process plugin calistirma kapali kalmali; sandbox ve capability broker olmadan enable edilmemeli.

<!-- stable-id: security-02-plugin-isolation -->
