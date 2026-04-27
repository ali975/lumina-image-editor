# Lumina

Lumina is an early-stage, open-source desktop image editor built with React, Zustand, TypeScript, and Tauri. The long-term goal is to become a free and accessible alternative to expensive professional creative tools.

## Why This Exists

Professional-grade creative software is financially out of reach for many students, hobbyists, independent creators, and people from low-income backgrounds. As a mathematics education student, I have personally felt that barrier. I believe access to powerful creative software should be treated as part of equal access to education, not as a privilege reserved for people who can afford expensive subscriptions.

Lumina is my attempt to put a Photoshop-level toolkit into the hands of students and creators who need it most.

## Current Status

Lumina is alpha software and should be treated as experimental.

I have been building this project mostly solo with AI-assisted development for the last few months. Because of financial limitations, I had to pause active development for now. The project has real foundations, but it also has many missing features, unfinished workflows, rough edges, and bugs.

Please do not treat the current version as a production-ready Photoshop replacement. The repository is being published openly so the idea, architecture, progress, and problems can be seen honestly.

## Product Vision

Lumina combines a traditional layer-based image editor with AI-driven agent workflows.

The intended editing flow is:

1. A user describes an editing intent in natural language, such as "remove the background and enhance lighting".
2. A planning agent decomposes the request into smaller editing steps.
3. Specialized tool agents handle tasks such as segmentation, inpainting, color correction, upscaling, background removal, style transfer, object removal, and batch processing.
4. A vision-based verification stage checks whether the result matches the user's original intent.
5. If needed, the system refines the result through additional agent passes.

The current codebase does not fully deliver that complete agent workflow yet. It is the direction of the project.

## What Exists Today

- A desktop app foundation using Tauri.
- A React-based editor interface.
- Canvas, document, layer, selection, history, mask, text, import, export, and recovery-related foundations.
- Local-first design principles.
- Early policy and validation work around file formats, reliability, privacy, supply chain safety, and release gates.
- Project documentation and roadmaps for future editor, AI, performance, and compatibility work.

## Known Limitations

- This is not production-ready software.
- Many editing tools are incomplete or need significant refinement.
- AI-agent workflows are planned but not fully implemented.
- PSD and TIFF support are currently limited and should not be expected to behave like Adobe Photoshop.
- Some UI claims, parity goals, and roadmap documents describe intended direction rather than finished behavior.
- Bugs and broken workflows are expected.

## File Format Notes

- `.lumina` is a Lumina session snapshot format.
- `.psdlite` is a Lumina JSON snapshot format. It is not a real PSD file.
- PSD import is currently metadata-oriented and does not provide full Photoshop document compatibility.
- TIFF import is currently metadata-oriented and does not provide full image/layer compatibility.
- SVG export may represent a flattened raster composite wrapped in SVG markup.

## Principles

- Free access to creative tools matters.
- Local-first ownership: user files should stay local by default.
- User data should stay private unless a future feature asks for explicit opt-in.
- Claims about compatibility and AI capability should be honest.
- Transparent limits: partial or unsupported behavior should be visible in the app and documentation.
- Reliability, recovery, and validation are more important than pretending the app is finished.

## Development

Requirements:

- Node.js 24 or newer
- npm
- Rust toolchain
- Tauri system prerequisites for your operating system

Install dependencies:

```bash
npm install
```

Run the web development server:

```bash
npm run dev
```

Run the Tauri app:

```bash
npm run tauri:dev
```

Run checks:

```bash
npm run lint
npm run build
npm test
npm run tauri:check
```

## Contributing

Contributions, issue reports, testing notes, and architectural feedback are welcome. Because the project is early and unfinished, the most useful contributions are:

- bug reports with reproducible steps
- honest testing notes
- small, focused fixes
- documentation corrections
- architecture review for editor, rendering, file I/O, and AI-agent workflows

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
