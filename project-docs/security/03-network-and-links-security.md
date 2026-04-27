---
status: completed
priority: P1
depends_on: []
last_updated: 2026-04-17
---

# Network And Links Security

## Goal

Keep Lumina local-first and honest about the limited network surface that exists today.

## Completed In This Slice

- [x] Added executable HTTPS-only external link policy in `src/core/networkLinkPolicy.ts`.
- [x] Blocked downgrade and unsafe link targets:
  - non-HTTPS schemes
  - embedded credentials
  - localhost / loopback hosts
  - private or link-local IP literals
- [x] Added native/browser external open path in `src/native/desktopBridge.ts`.
  - Tauri uses `@tauri-apps/plugin-opener` / `tauri-plugin-opener`
  - browser fallback uses `window.open(..., 'noopener,noreferrer')`
- [x] Kept no-proxy stance explicit and executable.
  - Lumina does not fetch, tunnel, proxy or inspect user-provided URLs
  - certificate validation and custom CA handling are delegated to the system browser / OS trust store
  - app-side TLS pinning remains not applicable until a real embedded HTTP client exists
- [x] Added deterministic fixtures and regression coverage:
  - `tests/fixtures/network-link-fixtures.json`
  - `npm run fixtures:network-links`
  - trust tests for policy, shell wiring and sanitized error behavior
- [x] Surfaced user-visible diagnostics in Help menu and StatusBar.

## Runtime Contract

- External links only open through the system browser path.
- Lumina itself does not perform outbound fetch/XHR/WebSocket work for these links.
- Link validation failure messages stay generic and sanitized; query strings, fragments and embedded credentials are not echoed back in runtime diagnostics.
- Corporate proxies and custom CAs are handled only by the system browser / OS configuration, not by Lumina.

## Acceptance Status

- [x] Mandatory HTTPS with downgrade blocking
- [x] No app-side URL proxying or SSRF-like forwarding surface
- [x] Network errors and blocked-link diagnostics avoid leaking sensitive URL details

## Remaining Risks

- There is still no embedded updater, licensing client or cloud transport stack; this slice intentionally does not claim one.
- Browser fallback can still be affected by popup blocking when Lumina runs outside native shell.
- Public HTTPS hosts with unusual certificate chains depend entirely on the system browser trust store.

## Notes

- This slice does not introduce app-side certificate pinning because Lumina still has no embedded outbound HTTP client. Claiming pinning here would be false.
- Any future updater, licensing or cloud integration must reuse `networkLinkPolicy` or replace it with a stricter transport policy before release.

<!-- stable-id: security-03-network-links -->
