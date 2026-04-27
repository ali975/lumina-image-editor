# Photoshop Alternative Audit -> Execution Pack

## Amaç
- Bu paket, tek parça analiz raporunu uygulamaya dönük, bölünmüş ve izlenebilir çalışma belgelerine çevirir.
- Hedef: urunun "demo hissi"nden cikip "guvenilir alpha/beta" seviyesine ilerlemesi.

## Mevcut Sonuc
- Urun: **promising alpha**.
- Ana blokaj: ozellik sayisi degil; **cekirdek guvenilirlik ve dogru urun semantigi**.

## Kuzey Yildizi
- UI etiketleri ile gercek davranis birebir eslesmeli.
- Cekirdek duzenleme dongusu (secim -> duzenleme -> geri al -> kaydet/export) tahmin edilebilir olmali.
- Non-destructive temeller ve performans mimarisi, yeni ozellikten once stabil olmali.

## Belge Haritasi
- `01-current-state-assessment.md`: bugunku urun gercegi.
- `02-competitive-benchmark.md`: pazar standardi ve gap.
- `03-critical-foundations.md`: olmazsa olmaz temel eksikler.
- `04-ux-workflow-failures.md`: kullanici guvenini bozan akislar.
- `05-technical-architecture-risks.md`: teknik risk kaydi.
- `06-priority-roadmap.md`: P0/P1/P2/P3.
- `07-implementation-order.md`: uygulama sirasi ve durum takibi.

## Yapilandirilmis plan (alt klasorler)

Detayli parca planlar ve ADR taslaklari:

- [foundation/00-overview.md](foundation/00-overview.md) — temel ilkeler, kapsam, DoD, ADR indeksi
- [core-engine/](core-engine/) — belge modeli, firca, secim, renk, filtreler
- [performance/](performance/) — boru hatlari, GPU/CPU, UI jank, tile onbellek
- [reliability/](reliability/) — cokme, otomatik kayit, test, fuzz
- [security/](security/) — parser, eklenti, ag, gizlilik, tedarik zinciri
- [parity/](parity/) — parite matrisi ve araç katalogu
- [formats/](formats/) — PSD, XCF, raster, RAW politikasi
- [ux/](ux/) — etkilesim, workspace, paneller, onboarding
- [product-differentiation/](product-differentiation/) — gizlilik, yerel modeller, kurumsal paketleme
- [execution/](execution/) — kilometre taslari, CI, telemetri
- [legacy/README.md](legacy/README.md) — eski kok dosyalarinin tasinma notu
