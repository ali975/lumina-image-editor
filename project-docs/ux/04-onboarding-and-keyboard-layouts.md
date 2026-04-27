---
status: completed
priority: P1
depends_on: [ux/01-interaction-model-pointer-keys.md]
last_updated: 2026-04-17
---

# Onboarding ve klavye duzenleri

## Amac

Ilk calistirmada keyboard layout secimi, acik onboarding akisi ve sonradan geri cagrilabilen yardim katmani sunmak.

## Gorevler

- [x] Ilk kurulum sihirbazi (istege bagli)
- [x] Ice aktarilan kisayol on ayarlari
- [x] Baglamsal ipuclari (tooltips / coach marks)

## Runtime sozlesmesi

- `src/core/onboardingPolicy.ts` onboarding persistence, keyboard layout presetleri, coach mark secimi ve fixture materialization davranisini merkezilestirir.
- Ilk acilista `AppShell` onboarding modalini gosterir; `Skip` ve `Don't show again` davranislari localStorage uzerinden kalicidir.
- Keyboard layout presetleri `shortcutPolicy` validator'inin ustunden gecer; gecersiz bir layout sessizce uygulanmaz ve conflict bilgisi gorunur kalir.
- Shortcuts overlay ve Help menusu ayni preset secim hattini kullanir; runtime shortcut resolution mevcut `toolBaselineCatalog` ve aktif preset ile tutarlidir.
- Coach mark'lar onboarding tamamlandiktan sonra baglama gore (toolbar, workspace, color panel) gorunur ve kullanici tarafindan tek tek ya da topluca kapatilabilir.

## Kabul kriterleri

- Yeni kullanici, keyboard layout preset secmeden de `Skip` ile guvenli sekilde editor'e girebilir.
- Klavye duzeni degisince conflict sayisi ve validator sonucu UI'da gorunur.
- Onboarding state'i oturumlar arasinda geri gelir ve `Open Onboarding` ile tekrar acilabilir.

## Riskler

- Coach mark hedefleri sabit ekran bolgelerine baglidir; gelecekte buyuk layout degisikliklerinde yeniden konumlandirma gerekebilir.
- GIMP-like layout curated bir imported preset'tir; birebir GIMP parity claim'i degildir.

## AI uygulama notlari

- `Skip` ve `don't show again` her zaman vardir.
- Keyboard layout presetleri, unsupported/global shortcut alanlarini golgelemeyecek sekilde validator tarafindan sinirlanir.

<!-- stable-id: ux-04-onboarding-keyboard -->
