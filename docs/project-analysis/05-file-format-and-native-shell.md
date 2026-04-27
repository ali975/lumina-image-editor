# File Format And Native Shell

## Runtime Boundary

Lumina is designed to run in both browser and Tauri-native environments through `src/native/desktopBridge.ts`.

The bridge exposes four behaviors:

- `saveBlob`
- `pickFiles`
- `requestWindowClose`
- `listenForCloseRequest`

The native implementation uses:

- `@tauri-apps/plugin-dialog`
- `@tauri-apps/plugin-fs`
- `@tauri-apps/api/window`

The Rust side in `src-tauri/src/main.rs` only initializes those plugins and runs the app. There are no custom Tauri commands.

## What The Native Shell Actually Provides

Today the native shell gives the project:

- native open/save dialogs,
- native file reads,
- native file writes,
- app-window close interception.

It does not yet provide:

- persistent document file handles,
- save-to-current-path behavior,
- recent files,
- reopen last session,
- autosave,
- crash recovery,
- file watching,
- drag-and-drop integration,
- system clipboard image flows,
- or shell-side image decoding.

This is a deliberately thin shell.

## Tauri Configuration State

`src-tauri/tauri.conf.json` defines a single desktop window and standard bundle metadata.

`src-tauri/capabilities/default.json` grants:

- `core:default`
- `dialog:default`
- `fs:default`

That is enough for current file picker/save flows and little else.

## Project File Formats

### `.lumina`

`src/core/project.ts` serializes the full `EditorCoreState` into JSON with:

- version
- savedAt
- state

This is the real project format.

### `.psdlite`

Despite the name, `.psdlite` is also just Lumina JSON state with:

- version
- savedAt
- type: `psd-lite`
- state

It is not a partial real PSD encoder. It is an internal interchange envelope.

## Save/Open Semantics

Saving always behaves like Save As:

- serialize to blob,
- open native or browser save flow,
- write bytes,
- mark all documents saved if the write succeeds.

Opening also behaves as detached import:

- native dialog returns bytes,
- bytes are wrapped in a browser `File`,
- parsing happens in frontend code,
- no persistent path is retained for future save.

This means the app never truly owns an open working file. Once loaded, it only owns an in-memory document graph.

## Image Import

`src/core/import.ts` reads images into data URLs using `FileReader`, then probes size using browser image decode.

Observations:

- standard browser-decodable image formats work as document imports,
- SVG dimensions are heuristically parsed from text when needed,
- TIFF raster decode is explicitly unsupported through this path and instructs the user to use TIFF shell import instead.

This is a pragmatic browser-first implementation, not a robust import subsystem.

## PSD And TIFF Support State

### PSD

`src/core/psd.ts` only parses header and resource metadata:

- signature
- version
- channels
- dimensions
- depth
- color mode
- resource resolution
- whether layer/mask data exists

The engine then creates an `Imported PSD Shell` document containing metadata text, not actual image content.

### TIFF

`src/core/tiff.ts` parses header and IFD metadata:

- dimensions
- bit depth
- samples per pixel
- compression label
- color mode guess
- resolution
- page count
- BigTIFF flag

The engine then creates an `Imported TIFF Shell` document containing metadata text, not decoded pixel content.

These are useful inspection imports, not production file compatibility.

## Export State

Raster export works by rendering the current composite canvas and encoding it through `canvas.toBlob`.

Supported exports:

- PNG
- JPEG
- WebP
- AVIF
- SVG

SVG export is not vector-preserving. It wraps the rendered raster composite inside an SVG `<image>` tag over a white rectangle.

So the current export story is:

- raster export: real but flattened,
- SVG export: raster-in-SVG wrapper,
- PSD export: not implemented,
- TIFF export: not implemented.

## Shell Build Tooling

The scripts in `scripts/` are environment helpers for Tauri:

- check Rust/Tauri prerequisites,
- run Tauri dev/build only if environment checks pass.

This setup is clean for packaging, but it does not extend editor capability.

## Strengths

- Browser and native runtimes share one simple contract.
- Project save/open is versioned and normalized.
- PSD/TIFF parsing work is honest about being metadata-only.
- Packaging/tooling setup is straightforward.

## Weaknesses

- No persistent working-file concept.
- No true PSD/TIFF decode or encode.
- `.psdlite` naming can mislead contributors into assuming Photoshop interoperability.
- Exported SVG is flattened raster output.

## Risks

- Users can assume format support is deeper than it is.
- Save prompts feel desktop-like, but the document lifecycle is still browser-like.
- Future native features will be harder to add cleanly if file ownership semantics remain absent.

## Recommended Next Steps

1. Add per-document file session metadata: current path, last save path, source format, read-only flags.
2. Implement true Save and Save As semantics.
3. Rename or clearly document `.psdlite` as an internal format unless it becomes genuinely PSD-adjacent.
4. Decide whether PSD/TIFF support is inspection-only or a serious compatibility goal.
5. Keep the Tauri shell thin, but move document lifecycle semantics out of the browser-only mindset.
