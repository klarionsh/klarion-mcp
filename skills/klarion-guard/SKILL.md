---
name: klarion-guard
description: Integrates Klarion Guard Anti-AI-Agent API defense, polymorphic honeypots and signed edge middleware into web applications (Next.js, Cloudflare Workers, Express, FastAPI, Go, Laravel and Rust Axum). Use whenever a user asks to protect their app with Klarion Guard, add Klarion middleware or configure sites, routes and honeypots via Klarion MCP.
---

# Klarion Guard Integration Skill

Follow these exact rules whenever wiring **Klarion Guard** (`https://klarion.sh`) into a codebase.

## 1. Detect the Stack & Pick the Official v1.0.1 SDK

| Stack | Official Package | Install |
| :--- | :--- | :--- |
| **Node.js / Express / Next.js / Cloudflare Workers** | `@klarion/guard` | `npm install @klarion/guard` |
| **Python / FastAPI / Starlette / ASGI / WSGI** | `klarion-guard` | `pip install klarion-guard` |
| **Go (`net/http`, Chi, Gin, Echo)** | `github.com/klarionsh/klarion-guard-go` | `go get github.com/klarionsh/klarion-guard-go@v1.0.1` |
| **PHP 8.1+ / Laravel 10/11/12** | `klarion/guard-laravel` | `composer require klarion/guard-laravel` |
| **Rust / Axum 0.8** | `klarion-axum` | `cargo add klarion-axum` |

## 2. Provision the Site (When Klarion MCP Is Connected)

1. Call `klarion_list_sites` to check whether the site already exists.
2. If not, call `klarion_create_site` with `name`, bare `origin` (e.g. `https://api.example.com`), `stack` and `integrationMode: "middleware"`.
3. Store the returned one-time `edgeSecret` strictly in environment variables (`.env` or your platform secret manager). Never hardcode it in source files or commit it to git.
4. Scan the repository's real routes first so honeypots **never collide** with real endpoints (e.g. skip `/openapi.json` or `/graphql` as decoys if the app serves them publicly).
5. Allowlist inbound third-party webhooks (Stripe, GitHub, Slack, Twilio) and uptime health paths (`/healthz`, `/up`) so server-to-server traffic bypasses AI scoring.

## 3. Safe Production Defaults

Always configure the middleware with:
- `endpoint`: `https://klarion.sh` (overridable via `KLARION_ENDPOINT` for self-hosted enterprise gateways)
- `timeoutMs` / `timeout`: `150` ms
- `requireResponseMac`: `true` (mandatory `v1` constant-time HMAC response verification)
- `failClosed`: `false` initially (fail-open during rollout; flip to `true` only on sensitive endpoints once verified)
- `trustProxyHeaders`: `true` only when the app sits behind a trusted reverse proxy or CDN (Cloudflare, ALB, NGINX or Caddy)
- `excludePaths`: `['/healthz', '/up']` plus any verified webhook paths

## 4. Rollout Verification Checklist

1. Start the site in `observe` mode and verify normal requests return `action: "allow"` with zero regressions.
2. If Klarion MCP is connected, run `klarion_simulate_attack` and check `klarion_list_warnings` to confirm trap routes and canary replay detections fire cleanly.
3. Switch from `observe` → `decoy` → `enforce` once baseline traffic is clean.
