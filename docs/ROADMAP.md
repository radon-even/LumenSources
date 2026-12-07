# Roadmap

## Phase 1 — Lampa integration
- [x] Initial plugin entry point
- [x] Register a video-card context-menu action
- [x] Open a dedicated source-selection screen
- [ ] Verify menu action on the target Xiaomi TV
- [ ] Verify TV remote focus and Back behavior

## Phase 2 — Provider framework
- [x] Provider registration contract
- [x] Normalize provider results for display
- [ ] Add provider settings and enable/disable controls
- [ ] Add timeout, cancellation and duplicate-result handling

## Phase 3 — Authorized sources
- [x] Choose MVP architecture: TMDB metadata + user-owned Jellyfin library + optional authorized online sources\n- [ ] Select and document supported legal online catalogues
- [ ] Implement Jellyfin adapter first, one provider at a time
- [ ] Display verified resolution, audio language and subtitles
- [ ] Distinguish unknown metadata from confirmed metadata

## Phase 4 — Playback
- [ ] Validate direct stream compatibility
- [ ] Handle HLS / MP4 variants supported by the target player
- [ ] Test audio-track and subtitle selection
- [ ] Test playback and resume behavior on TV

## Release
- [x] Enable GitHub Pages from main / root
- [x] Verify published plugin URL returns JavaScript
- [ ] Install on Xiaomi TV and run smoke tests
