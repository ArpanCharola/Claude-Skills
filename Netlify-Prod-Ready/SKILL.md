---
name: netlify-prod-ready
description: Use when preparing or auditing a frontend project for Netlify deploy, or when a deployed Netlify site 404s on deep links and hard refresh, serves a stale broken page after a deploy, builds locally but fails on Netlify with "not found" module or command errors, has forms that silently never submit, or leaks preview URLs into Google.
---

# Netlify Production Readiness

## Overview

A frontend that runs on `npm run dev` is not a frontend that survives Netlify. The gap is
almost never the app code — it is the handful of things Netlify does differently from a dev
server: it serves static files with no router, it builds on case-sensitive Linux, it caches
aggressively, and it bakes env vars in at build time.

Work the checklist below in order. Every item is a real failure that ships to production
looking fine and breaks for users.

## The Checklist

### 1. SPA deep links (the one that breaks everything)

**Symptom:** `/` works. Clicking to `/about` works. Pasting `/about` in a fresh tab or hitting
refresh gives Netlify's 404 page.

**Cause:** `BrowserRouter` (or Vue Router history mode) is client-side only. Netlify looks for
a file at `/about`, finds none, 404s.

**Fix:** a catch-all rewrite to `index.html` with status **200**.

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

- `200` is a rewrite (URL preserved). `301`/`302` would redirect the user to `/` and lose the route.
- This rule must be **last**. Netlify applies the first matching rule; a catch-all above your
  proxy or alias rules swallows them.
- **Skip this entirely** for multi-page static sites (Astro/Hugo/11ty with real HTML per route)
  and for Next.js — the Next runtime handles routing. A catch-all on those breaks real 404s.

### 2. One config source

`_redirects` / `_headers` files are processed **before** `netlify.toml`. Having both means
rules diverge silently and the file you edited is not the one that won.

Pick `netlify.toml` at the repo root. If you must use `_redirects`, it goes in the **publish
directory** — for Vite that means `public/_redirects` so the build copies it to `dist/`.

### 3. Pin the publish directory and Node version

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "22"
```

| Framework | `publish` |
|---|---|
| Vite (React/Vue/Svelte) | `dist` |
| Create React App | `build` |
| Astro | `dist` |
| Nuxt 3 static | `dist` (or `.output/public`) |
| SvelteKit | set by `adapter-netlify` — leave to the adapter |
| Next.js | set by the Netlify Next runtime — do not hand-set |

Pin `NODE_VERSION` to the LTS major you build with locally. Without it Netlify picks a default
that drifts, and your build starts failing on a day you changed nothing.

**Never set `NODE_ENV = "production"` in `[build.environment]`.** npm then skips
`devDependencies`, and the build dies with `vite: not found` or `next: not found` — the
bundler lives in devDependencies.

### 4. Case-sensitive imports

Windows and macOS have case-insensitive filesystems. Netlify builds on Linux, which does not.

```js
import Button from './components/Button.jsx'   // file is button.jsx
```

Works on your machine. On Netlify: `Could not resolve './components/Button.jsx'`.

Grep your imports against actual filenames before the first deploy. This is the single most
common "but it builds locally!" failure.

### 5. Environment variables

- Anything prefixed `VITE_`, `NEXT_PUBLIC_`, `PUBLIC_`, or `REACT_APP_` is **compiled into the
  JS bundle and readable by anyone**. API keys, DB URLs, and tokens must never use these
  prefixes. If a browser needs to call it, it needs a serverless function in front of it.
- Set values in the Netlify UI (Site configuration → Environment variables), scoped per
  context. Never commit `.env` — confirm it is in `.gitignore`.
- Env vars are read at **build** time. Changing one in the UI does nothing until you trigger a
  new build; "clear cache and deploy" is the reliable way.

### 6. Cache headers

```toml
# Fingerprinted bundles (index-a1b2c3.js) can never change at a given URL.
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

# index.html is NOT fingerprinted. Cached, it points at bundle hashes the next
# deploy deletes — "the site broke for some users after deploy".
[[headers]]
  for = "/index.html"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
```

### 7. Security headers

```toml
[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "SAMEORIGIN"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "geolocation=(), camera=(), microphone=(), payment=(), usb=()"
```

Add a CSP only after listing every external origin the site actually loads — grep the source
for `https://` and check `index.html` for font/analytics/embed tags. Miss one and it fails
silently in production with only a console error. Animation libraries (framer-motion, GSAP)
write inline style attributes, so `style-src` needs `'unsafe-inline'`.

Headers in `netlify.toml` are **global** — they cannot be scoped to a deploy context.

### 8. Keep previews out of Google

Deploy previews and branch deploys are public URLs serving a full copy of the site. Indexed,
they compete with the real domain. Since headers can't be context-scoped, override the build
command per context:

```toml
[context.deploy-preview]
  command = "npm run build && printf 'User-agent: *\\nDisallow: /\\n' > dist/robots.txt"

[context.branch-deploy]
  command = "npm run build && printf 'User-agent: *\\nDisallow: /\\n' > dist/robots.txt"
```

### 9. Netlify Forms in a React app

Netlify's form parser reads the **HTML produced by the build**. A form rendered by React at
runtime does not exist in that HTML, so the form is never registered and every submission
404s or vanishes.

If the project uses Netlify Forms, add a hidden static copy in `index.html` with
`data-netlify="true"` and matching field `name`s, and include a
`<input type="hidden" name="form-name" value="...">` in the React form. If forms are
`mailto:` or a third-party API instead, this item does not apply — but CSP `form-action` and
`connect-src` must then allow the endpoint.

### 10. Static assets and base path

- Files in `public/` are served from the root: reference them as `/logo.png`, never by import.
- Files under `src/assets/` must be `import`ed so the bundler fingerprints them.
- Vite's `base` must stay `/` on Netlify. A `base: '/repo-name/'` left over from GitHub Pages
  produces a blank white page with 404s on every asset.

### 11. Know the 404 trade-off

The catch-all 200 rewrite means every unknown URL returns HTTP 200 with your React "Not Found"
page. Users see the right thing; crawlers see a soft 404. Acceptable for most marketing sites.
If real 404 status codes matter for SEO, pre-render routes or move to a framework with SSR.

## Verify Before Claiming It's Ready

Do not call it production-ready off a passing `npm run build`. Run these:

```bash
npm run build            # must pass clean, no missing-module errors
npx serve dist           # or `npm run preview` — serves the real built output
```

Then in the browser:
1. Load a **deep route directly** (`localhost:3000/about`), and hard-refresh it. `npm run
   preview` and `serve` both fake SPA fallback, so this only proves the app — the redirect
   rule is proven on the deploy preview, below.
2. Open DevTools console. Zero errors, zero CSP violations, zero blocked requests.
3. Check the Network tab for anything over ~500 kB that should be lazy-loaded.

Then deploy a preview (`netlify deploy` without `--prod`, or open a PR) and repeat steps 1–2
against the preview URL. That is the only environment that actually exercises `netlify.toml`.

## Common Mistakes

| Mistake | Result |
|---|---|
| Catch-all redirect placed above other rules | Proxies, aliases, and function routes never fire |
| `status = 301` on the catch-all | Deep links bounce to `/` and lose the route |
| Both `_redirects` and `netlify.toml` | `_redirects` wins; toml edits appear to do nothing |
| `NODE_ENV=production` in build env | `vite: not found` — devDependencies skipped |
| Secret in a `VITE_`/`NEXT_PUBLIC_` var | Key shipped in plain text inside the JS bundle |
| No `NODE_VERSION` pin | Build breaks months later with no code change |
| `index.html` cached with a long max-age | Returning users get a white screen after deploy |
| CSP written without auditing origins | Fonts, maps, or analytics die silently in prod |
| Catch-all added to a Next.js site | Breaks the Next runtime's own routing |
| Declaring done after `npm run build` | The redirect rule was never exercised at all |

## Reference

`netlify.toml.template` in this directory is a commented, copy-paste starting point for a
Vite SPA. Adapt `publish`, and delete the catch-all for multi-page or Next.js sites.
