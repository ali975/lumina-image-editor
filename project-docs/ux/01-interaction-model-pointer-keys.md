---
status: completed
priority: P0
depends_on: [parity/02-tools-baseline-catalog.md]
last_updated: 2026-04-17
---

# Etkilesim modeli: imlec ve klavye

## Amac

Space+drag, modifier tuslar, arac degistirme ve pointer davranisi Photoshop benzeri kas hafizasi saglarken mevcut runtime destek sinirlarini durust tutar.

## Gorevler

- [x] Modifier tutarlilik tablosu
- [x] Tablet ve fare farklari icin runtime policy baslangici
- [x] Erisilebilirlik: alternatif giris policy baslangici
- [x] Kullanici tarafindan ozellestirilebilir shortcut kaliciligi
- [x] Shortcut conflict validation
- [x] `toolBaselineCatalog` ile tutarli runtime shortcut resolution
- [x] Yuksek DPI hit-test fixture/regression kapsami
- [x] Pointer / modifier / pressure akisinin yuksek DPI ve farkli input kosullarinda dogrulanmasi

## Runtime sozlesmesi

- `src/core/interactionInputPolicy.ts` modifier davranisini merkezilestirir.
- Secim modifier sirasi: Ctrl/Cmd toggle icin Shift add'den onceliklidir; Shift add; modifiersiz replace.
- Pointer pressure normalize edilir: gecersiz veya sifir pressure degeri `1` kabul edilir, browser tarafindan gelen `0..1` araligi korunur.
- Canvas pointer down ve pointer move akislari bu policy helper'larini kullanir; engine'e giden `appendSelection`, `toggleSelection`, `altKey` ve `pressure` ayni kaynaktan uretilir.
- `src/core/shortcutPolicy.ts` default tool shortcutlarini `toolBaselineCatalog` kaynagindan turetir, localStorage uzerinden kalici override okur/yazar, duplicate tool shortcutlarini ve global/editor reserved shortcut cakismalarini reddeder.
- Shortcut overlay icinde tool shortcut edit modu vardir; gecersiz veya cakisan shortcut sessiz kabul edilmez, store `lastError`, StatusBar ve MenuBar diagnostics ile gorunur kalir.
- `src/core/highDpiHitTest.ts` ve `tests/fixtures/high-dpi-hit-test-fixtures.json` Canvas'in stage-rect tabanli coordinate mapping, pointer kind, modifier ve pressure sonucunu tekrar calistirilabilir fixture olarak dogrular.

## Kabul kriterleri

- Kisa yol cakismasi katalog tabanli olarak cozuldu; kalici kullanici ozellestirmesi localStorage ile oturumlar arasinda geri gelir.
- Global/editor reserved shortcut cakismalari ve tool-tool duplicate shortcutlari testte enforce edilir.
- Yuksek DPI hit-test icin dedicated fixture/regression kapsami eklendi.
- StatusBar secim combine mode'u, toolbar butonlari, shortcut overlay, MenuBar diagnostics ve store guard ayni shortcut map durumunu kullanir.

## Riskler

- Platform OS tarafindan yakalanan shortcutlar webview'e ulasmayabilir; bu nedenle validator yalnizca uygulama ici cakismalari garanti eder.
- Touch gesture parity henuz claim edilmiyor; touch pointer coordinate/pressure akisi fixture kapsaminda ama gesture modeli yok.

## AI uygulama notlari

- Gizli modlar icin gorsel ipucu (cursor / status bar) artirilmali.
- Yeni tool eklendiginde once `toolBaselineCatalog`, sonra `shortcutPolicy` validation ve fixture/test kaniti guncellenmelidir.

<!-- stable-id: ux-01-interaction-pointer-keys -->
