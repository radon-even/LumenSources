# LUMEN SOURCES

A modular Lampa extension for discovering playback options from user-configured media libraries and authorized online sources.

## Current status

**0.1.2 — foundation / prototype**

- Registers a "LUMEN SOURCES — Источники" action in the Lampa video-card context menu.
- Opens a dedicated source-selection screen.
- Includes a provider registration interface for future adapters.
- Displays quality, audio and language metadata returned by providers.
- Hands a selected direct HTTP(S) media URL to the Lampa player.

No media providers are bundled yet. The screen intentionally reports this instead of showing fabricated streams. The project roadmap prioritizes a user-configured Jellyfin adapter, then optional licensed/public-domain sources. TMDB is metadata only, not a video source. See [Architecture](docs/ARCHITECTURE.md).

## Install for testing

After GitHub Pages is enabled for this repository (Settings → Pages → Deploy from a branch → `main` → `/ (root)`), use:

```
https://radon-even.github.io/LumenSources/plugin.js
```

Alternatively, the raw file URL can be used for development:

```
https://raw.githubusercontent.com/radon-even/LumenSources/main/plugin.js
```

In Lampa: Settings → Extensions → Add plugin → paste the URL. Confirm the external-plugin warning.

## Provider interface

A provider is registered with:

```js
LumenSources.registerProvider({
    name: 'My authorized provider',
    search: function (movie) {
        // Return a Promise of source objects.
        return Promise.resolve([{
            title: 'HD stream',
            quality: '1080p',
            audio: 'Russian',
            language: 'ru',
            url: 'https://media.example/authorized-stream.m3u8'
        }]);
    }
});
```

Only integrate services and media libraries you are authorized to access. This project does not implement DRM circumvention, paywall bypass, or unauthorized access to copyrighted streams.

## Development notes

- Main entry point: `plugin.js` (single file loaded by Lampa).
- The public extension URL is intended to be served from GitHub Pages.
- Test on the target Xiaomi Android TV device; desktop browser testing is not a substitute for TV remote/focus testing.
- Lampa APIs can vary by app build. Verify the context-menu hook and player behavior on the installed version before relying on them.

## Product decisions\n\n- TMDB: title metadata and matching only; never a video host.\n- Jellyfin: first full provider adapter, using the user's own server and credentials.\n- Just Player: optional external playback target, not a content source.\n- Online sources: integrate only through authorized APIs/playback paths; no DRM, paywall, or access-control circumvention.\n\nSee [Architecture](docs/ARCHITECTURE.md) for the technical decision record.\n\n## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md).
