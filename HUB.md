# BuckMe Extension Marketplace Hub

The web hub for the BuckMe extension ecosystem: browse the catalog, open an
extension's page, and get its install link or bundle. It is a static site
(no backend) that reads the same `index.json` the app's marketplace uses, so
there is one source of truth.

Live: https://hub.buckme.app (planned)

## What it does

- **Browse**: every extension in `index.json`, grouped by category, with
  search.
- **Extension pages**: name, publisher, version, permission list, and links.
- **Install links**: `buckme://extension?repo=owner/name&id=com.example.x`
  opens the app straight on that extension.
- **Repo links**: the GitHub release and the manifest, for anyone who wants
  to inspect the source first.
- **Developer docs**: how to write, validate and publish an extension.

## Layout

```
index.html          the hub (catalog, detail view, install links)
assets/hub.css      styles
assets/hub.js       loads ../index.json and renders
```

It is served from the root of this repo, so `index.json` sits right next to
it: opening `index.html` from a checkout also works.

## Data

Everything comes from `index.json` in this repo (see the README for its
format). The hub never invents fields: what the app shows is what the hub
shows.

## Local preview

```
python -m http.server
```

then open http://localhost:8000/index.html.

## Deploying

Any static host that serves this repo works (GitHub Pages, Cloudflare
Pages, Netlify). Point it at the repo root; no build step.
