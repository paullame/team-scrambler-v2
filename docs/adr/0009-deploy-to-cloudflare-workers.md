# 0009: Deploy to Cloudflare Workers

- **Status**: Accepted
- **Date**: 2026-12-18

## Context

With Deno Deploy shutting down, the project needed a new hosting provider. Requirements:

- Static SPA hosting with client-side routing fallback
- Custom domain support (`team-scrambler.paularoid.me`, already on Cloudflare DNS)
- Global CDN for low-latency access
- Automatic HTTPS / SSL certificate provisioning
- CI/CD integration with GitHub Actions
- Generous free tier for a non-commercial tool

The domain `paularoid.me` was already managed on Cloudflare, making Cloudflare the natural choice.

## Decision

Deploy to **Cloudflare Workers with Static Assets** using the `cf` CLI (Cloudflare CLI 1.x) and the `@cloudflare/vite-plugin`.

Key configuration:

- `cloudflare.config.ts` defines the Worker with `assets.notFoundHandling: "single-page-application"` for SPA fallback
- `domains: ["team-scrambler.paularoid.me"]` for the custom domain
- `public/_headers` for security headers (CSP, X-Frame-Options, etc.) previously set by the Deno server
- `@cloudflare/vite-plugin` integrates with the existing Vite build, producing Build Output v1
- GitHub Actions workflow deploys automatically on push to `main` via `cf deploy`

## Consequences

### Positive

- **Global CDN**: Assets served from Cloudflare's global edge network
- **Automatic HTTPS**: SSL certificates provisioned and renewed automatically
- **SPA fallback**: Native `notFoundHandling: "single-page-application"` — no workarounds needed
- **Security headers**: `_headers` file provides declarative header configuration
- **Integrated tooling**: `cf` CLI manages both deployment and Cloudflare resources (DNS, domains)
- **Free tier**: Generous free tier sufficient for this application's traffic
- **Preview URLs**: Branch/preview deployments available for testing

### Negative

- **Platform lock-in**: Configuration is Cloudflare-specific (`cloudflare.config.ts`, `_headers`)
- **New tooling**: `cf` CLI and `@cloudflare/vite-plugin` add dependencies
- **Build output format**: Build Output v1 (`.cloudflare/output/`) differs from standard Vite `dist/`
- **Local DNS cache**: Custom domain may not resolve immediately on all machines after initial setup

## Alternatives Considered

1. **Cloudflare Pages**: Cloudflare's dedicated static hosting product. Rejected because Cloudflare recommends Workers Static Assets for all new projects — Workers can do everything Pages can do, plus server-side logic if needed later.

2. **Netlify / Vercel**: Popular static hosting with git-based deployments. Rejected because the domain was already on Cloudflare, and migrating DNS added unnecessary complexity.

3. **GitHub Pages**: Free static hosting integrated with the repository. Rejected due to limited custom domain HTTPS options and no edge computing capabilities for future needs.

4. **AWS S3 + CloudFront**: Highly configurable static hosting. Rejected due to significantly higher operational complexity for a simple SPA.
