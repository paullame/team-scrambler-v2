# 0008: Migrate from Deno to Node.js

- **Status**: Accepted
- **Date**: 2026-12-18
- **Supersedes**: [0002: Use Deno as Runtime](0002-use-deno-as-runtime.md)

## Context

Deno Deploy announced its shutdown, forcing a migration away from the platform. Additionally, the project had accumulated friction with Deno:

- The `@deno/vite-plugin` added complexity to the Vite configuration
- Two separate test runners (Deno Test for core logic, Vitest for components) created inconsistency
- `@std/` library imports required Deno-specific import map resolution
- CI/CD required Deno-specific setup actions
- The broader ecosystem and tooling (Cloudflare, GitHub Actions, etc.) primarily targets Node.js

The application itself is a client-side SPA with no server-side runtime requirements — the only Deno-specific code was the static file server (`server.ts`), which becomes unnecessary when deploying to a platform with built-in static asset serving.

## Decision

Migrate the project from Deno to **Node.js 24** with npm as the package manager.

Key changes:

- Replace `deno.json`/`deno.lock` with `package.json`/`package-lock.json` and `tsconfig.json`
- Replace `@std/csv` with `papaparse` (preserving ragged-row validation behavior)
- Replace `@std/crypto` with the global Web Crypto API
- Replace `@std/assert` + `Deno.test` with Vitest for all tests (unified test runner)
- Delete `src/server.ts` (static file serving handled by the hosting platform)
- Replace `@deno/vite-plugin` with standard Vite configuration
- Update CI from `denoland/setup-deno` to `actions/setup-node`

## Consequences

### Positive

- **Unified test runner**: All tests (core + components) run under Vitest — one command, one configuration
- **Standard tooling**: npm, tsconfig, and Node.js are universally supported by CI providers, hosting platforms, and developer tools
- **Simpler Vite config**: No Deno-specific plugin required
- **Broader compatibility**: All npm packages work natively without Deno compatibility concerns
- **TypeScript 7**: Access to the latest TypeScript native compiler
- **Easier onboarding**: Node.js is the default runtime for most JavaScript developers

### Negative

- **Explicit tsconfig**: TypeScript configuration is now explicit rather than implicit
- **Node.js version management**: Requires Node.js version management (nvm, etc.) unlike Deno's single binary
- **Loss of Deno permissions model**: Node.js does not have Deno's secure-by-default permission system (mitigated by the client-side-only architecture)

## Alternatives Considered

1. **Stay on Deno, deploy elsewhere**: Deno apps can be deployed as static sites anywhere. Rejected because the Deno-specific tooling friction (dual test runners, import maps, plugin) remained.

2. **Bun**: Fast runtime with npm compatibility. Rejected because Cloudflare's tooling (`cf` CLI, Vite plugin) targets Node.js, and Bun support is explicitly not available for the Cloudflare configuration loader.

3. **Keep Deno for local dev, Node.js for CI**: Rejected due to the complexity of maintaining two runtime configurations.
