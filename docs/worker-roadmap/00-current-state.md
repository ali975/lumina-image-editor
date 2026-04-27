# 00 Current State

Amac:
Mevcut durumda neyin zaten yapildigini netlestirmek. Isci ayni isi tekrar yapmasin.

Su an var olan buyuk bloklar:
- Belge modeli
- Layer tree
- Group / ungroup / expand / collapse
- Layer drag reorder / drag reparent
- Multi-select temel yapisi
- Move / resize / crop
- Smart guides / snapping
- Brush / eraser
- Layer mask painting
- Text create / inline edit
- Adjustment layer UI ve temel composite etkisi
- Image import
- PNG / SVG export
- Lumina proje save / load

Su an var ama hala gelistirilmesi gerekenler:
- Clipping mask var ama basit sinir clip mantigi ile calisiyor
- Adjustment layer var ama gercek pixel-level isleme degil
- Blend mode var ama gercek compositor kalitesinde degil
- Raster veri modeli var ama gercek buffer mutasyonu sinirli
- Tool UX var ama profesyonel araclardaki derinlik yok

Mevcut ana dosyalar:
- `src/core/engine.ts`
- `src/core/viewModel.ts`
- `src/core/renderer.ts`
- `src/core/export.ts`
- `src/core/project.ts`
- `src/store/editorStore.ts`
- `src/components/workspace/Canvas.tsx`
- `src/components/panels/LayersPanel.tsx`
- `src/components/panels/PropertiesPanel.tsx`

Isciya not:
- Once bu dosyalari oku.
- UI'da var olan akisi bozmadan calis.
- Yeni ozellik eklerken mutlaka history ve undo/redo etkisini dusun.

Kabul kriteri:
- Isci mevcut durumu anladigini kendi gorev dosyasinda acikca belirtmeli.

