# Format Compatibility Groundwork

Bu repo icinde native codec stack olmadan ilerletilen format zemini:

## Desteklenen yol

- Raster image import: browser veya Tauri tarafinda decode edilebilen formatlar
- Lumina project save/open
- PSD-lite save/open
- PSD header shell import
- TIFF header shell import
- PNG/JPEG/WebP/AVIF export
- SVG scene export

## Shell import mantigi

PSD ve TIFF icin tam piksel decode yerine metadata tabanli belge olusturulur:

- canvas boyutu
- renk modu etiketi
- bit depth
- kanal / sample bilgisi
- sikistirma tipi
- varsa cozunurluk bilgisi

Bu sayede dosya uyumlulugu icin UI, belge modeli ve pipeline zemini repo icinde kurulmus olur.

## Repo disi kalan seviye

- Gercek PSD layer parse
- TIFF raster decode / encode
- CMYK / Lab tam color pipeline
- TIFF multi-page raster import
- Production codec stack
