# BuckMe Extension Registry

The curated catalog the BuckMe app's marketplace fetches by default. One
JSON file, `index.json`, listing every official extension: what it is,
where its release lives, its category and its rating.

This is **not** where extension code lives — the code lives in
[extension repos](https://github.com/bytarchlabs/buckme-extensions) as
GitHub Releases. This repo only indexes them, so users don't have to type
a repo link to find the official extensions.

## The index format

```json
{
  "format": 1,
  "updated": "2026-12-23T05:10:00Z",
  "categories": ["weather", "finance", "tools", "social", "fun"],
  "extensions": [
    {
      "id": "com.example.weather",
      "name": "Weather",
      "version": "1.1.1",
      "description": "...",
      "publisher": "BytArch Officials",
      "category": "weather",
      "official": true,
      "rating": 5,
      "installs": 1,
      "repo": "bytarchlabs/buckme-extensions",
      "tag": "com.example.weather@1.1.1",
      "manifestUrl": "https://github.com/.../manifest.json",
      "permissions": ["network"]
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Reverse-domain extension id. One entry per id; the entry always points at the **latest** release. |
| `version` | Must equal the version in the manifest at `manifestUrl`, and the tag must be `<id>@<version>`. The app verifies both before showing it. |
| `category` | One of the `categories` in this file. The marketplace groups by it. |
| `official` | `true` for extensions published by the BuckMe team. Only these get the official badge. |
| `rating` | 1-5, the official editorial rating (not user reviews). |
| `repo` | `owner/name` of the repo the release is published in. The app adds it to the user's repo list on install, so updates keep flowing. |
| `manifestUrl` | Direct download URL of the release's `manifest.json`. The app fetches this first; the rest of the bundle is discovered from the release's assets. |
| `installByDefault` | Optional, default `false`. `true` installs the extension automatically on first run, before the user opens the marketplace. The user's explicit uninstall opts it out for good, so only use it for core tools the app should ship with. |

## Rules for future agents

- **One entry per extension id**, always pointing at the latest release.
  Do not list old versions: the app hides superseded releases anyway, and
  the index would grow without bound.
- **The index must agree with the release.** Before adding or updating an
  entry, download the release's `manifest.json` and check id and version
  match. A mismatch makes the entry invisible in the marketplace.
- **Bump `updated`** whenever the index changes.
- **`rating` is editorial**, 1-5, not a user-vote aggregate. There is no
  review backend; do not invent one.
- **`installs` is a soft counter**, informational only.
- **`installByDefault` is a promise.** An entry marked `true` installs itself
  on every phone on first run. Only mark core tools (the ones the app is
  expected to ship with), never something optional, and never remove the
  field from an entry that is already a default without deciding what
  happens to the users who never uninstalled it.

## Publishing an extension here

1. Publish the extension release in its repo (see the
   [publishing docs](https://github.com/bytarchlabs/buckme-extension-docs/blob/main/docs/publishing.md)).
2. Add or update its entry in `index.json`, pointing at the new tag.
3. Open a PR. The app re-fetches `index.json` on marketplace refresh, so
   the change is live as soon as it merges.

## Side-loading

Anything not in this index still installs: users can add any public GitHub
repo that publishes extensions as releases, or open a
`buckme://extension?repo=owner/name` link. The curated index is the
default view, not a gate.
