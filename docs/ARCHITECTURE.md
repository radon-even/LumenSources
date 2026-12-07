# LUMEN SOURCES — Architecture Decision Record

**Status:** Proposed MVP architecture  
**Target:** Lampa on Xiaomi Android TV  
**External player:** Just Player (optional playback target)  
**Principle:** Only show playable sources when the provider can verify the media URL and report its metadata.

## Product goal

From a movie or series card in Lampa, open LUMEN SOURCES and show a list of independently discovered playback options. Each option may report provider, resolution, audio languages, subtitles, container/stream type, and availability. Unknown metadata must be shown as unknown, never guessed.

## Important separation of responsibilities

1. **Lampa / TMDB metadata** identifies the title (TMDB ID, IMDb ID where available, title, original title, year, media type, season and episode).
2. **Provider adapters** search only services the user is allowed to access. Each adapter normalizes results into the common source schema.
3. **Source ranking** sorts only on known facts: preferred audio language, resolution, availability and provider preference.
4. **Playback adapter** hands a selected authorized stream to a compatible player. Just Player is an optional Android external-player target; it does not discover or supply films.
5. **Settings** store provider URLs/tokens locally using Lampa storage. Secrets must not be committed to GitHub or embedded in the public plugin.

## MVP provider strategy

### First: legal availability discovery

Use TMDB to identify the title and query regional watch-availability data where supported. This is a discovery/link-out feature: provider availability is not a direct video stream, does not guarantee the user's subscription, and does not expose the provider's protected media URL. The UI should show service name, offer type (subscription / free with ads / rent / buy when supplied), region, and an official provider link. TMDB search and external-ID matching are documented at https://developer.themoviedb.org/docs/finding-data. Discover/TV endpoints expose watch-region and watch-provider filters: https://developer.themoviedb.org/reference/discover-movie and https://developer.themoviedb.org/reference/discover-tv.

### Second: optional personal media server

Add Jellyfin as the first full playback adapter for users who have their own server. The user supplies their own server URL and API credentials in LUMEN SOURCES settings. The plugin must never contain shared credentials. Emby/Plex can follow as separate adapters after Jellyfin is validated.

### Third: public-domain / openly licensed catalogue

A later optional adapter may search Internet Archive for items with explicit public-domain or compatible Creative Commons licence metadata and direct playable files. Treat uploader-provided rights metadata as a signal, not a legal guarantee; display the licence and item page and do not silently classify unknown rights as free. Internet Archive itself describes licenseurl as metadata and cannot guarantee every uploader's rights. See https://internetarchive.readthedocs.io/en/stable/metadata.html and https://archivesupport.zendesk.com/hc/en-us/articles/360018359991-Search-A-Basic-Guide.

Commercial streaming services should be integrated only through their official supported playback/deep-link mechanisms. Do not scrape protected catalogues, extract protected streams, bypass DRM, paywalls, account restrictions, or regional controls.

## Normalized provider result

Each adapter should return objects in this shape:

```js
{
  id: 'provider-specific-stable-id',
  providerId: 'jellyfin',
  title: 'Display label',
  url: 'https://…',              // authorized playable URL, if available
  protocol: 'hls|dash|mp4|mkv|unknown',
  resolution: '2160p|1080p|720p|unknown',
  audioTracks: [{ language: 'ru', label: 'Русский', codec: '…' }],
  subtitleTracks: [{ language: 'ru', label: 'Русские субтитры' }],
  requiresExternalPlayer: false,
  rights: { status: 'user-library|public-domain-marked|licensed|unknown', url: '…' }
}
```

Never infer 4K, Russian audio, subtitles, or licence status from a title or provider name. Metadata is optional and should be marked unknown when not supplied.

## Playback design

- Default to Lampa's built-in playback when it supports the stream and its track-selection UI.
- Offer Just Player as an external target only after confirming the Android external-intent integration on the target TV.
- Pass only a provider-authorized playable URL. Include required headers only where the player integration safely supports them.
- If a stream requires DRM or a provider-specific app, open that provider's official app/page instead of attempting to extract the stream.

## Lampa plugin engineering

- Keep the Lampa entry point small; isolate providers and playback adapters in separate modules during development, then bundle for the public plugin URL.
- Use Lampa's documented component lifecycle and network wrapper; cancel outstanding requests in destroy().
- Register card actions through the documented manifest contract. Avoid replacing global manifest objects owned by other plugins; merge/append only using the supported API.
- Add settings via Lampa.SettingsApi and store user configuration via Lampa.Storage.
- Test remote navigation, focus, back navigation, network failures, missing metadata, and TV performance.

## Release gates

A provider is not considered integrated until:
1. Search returns a real title match.
2. Rights/access conditions are explicit.
3. The result's stream URL is reachable by the TV.
4. Actual resolution and audio/subtitle tracks are verified.
5. Playback succeeds on the Xiaomi TV, including Just Player if selected.
6. Errors and empty states are understandable.
